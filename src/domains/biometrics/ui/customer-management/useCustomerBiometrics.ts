"use client";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    type FormEvent,
} from "react";
import { useTranslations } from "next-intl";
import { useAppSelector } from "@/context/hooks";
import {
    useCreateCustomerMutation,
    useDeleteCustomerMutation,
    useListCustomersQuery,
    useScanCustomerMutation,
    useUpdateCustomerMutation,
    type CustomerBiometricProfile,
    type CustomerVipTier,
} from "@/context/services/biometricsApi";
import { useListBranchesQuery } from "@/context/services/branchesApi";
import { asApiError } from "@/lib/apiError";
import {
    getVipPerks,
    playRecognitionChime,
    type BiometricScanResult,
} from "./biometricsHelpers";

export function useCustomerBiometrics(isOwnerView: boolean) {
    const tBio = useTranslations("biometrics");
    const session = useAppSelector(state => state.identity.session);
    const currentBranchId = session?.branchId;
    const currentTenantId = session?.tenantId;

    // View mode: Cards vs DataTable
    const [viewMode, setViewMode] = useState<"cards" | "table">("cards");

    const [search, setSearch] = useState("");
    const [tierFilter, setTierFilter] = useState<string>("ALL");
    const [selectedBranchFilter, setSelectedBranchFilter] = useState<string>(
        isOwnerView ? "ALL" : currentBranchId || "ALL",
    );
    const [page, setPage] = useState(1);

    // Live Camera Scanner State
    const [isLiveCameraActive, setIsLiveCameraActive] = useState(false);
    const [autoScanEnabled, setAutoScanEnabled] = useState(true);
    const [cameraError, setCameraError] = useState<string | null>(null);
    const [liveScanResult, setLiveScanResult] =
        useState<BiometricScanResult | null>(null);
    const [scanPulse, setScanPulse] = useState(false);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [isTheaterMode, setIsTheaterMode] = useState(false);
    const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
    const [selectedDeviceId, setSelectedDeviceId] = useState<string>("");
    const [lastActivityTime, setLastActivityTime] = useState<string | null>(
        null,
    );

    const [liveStream, setLiveStream] = useState<MediaStream | null>(null);
    const [createStream, setCreateStream] = useState<MediaStream | null>(null);

    // Modals state
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [isTestScanOpen, setIsTestScanOpen] = useState(false);
    const [selectedCustomer, setSelectedCustomer] =
        useState<CustomerBiometricProfile | null>(null);

    // Edit form state
    const [editName, setEditName] = useState("");
    const [editPhone, setEditPhone] = useState("");
    const [editEmail, setEditEmail] = useState("");
    const [editNotes, setEditNotes] = useState("");
    const [editTier, setEditTier] = useState<CustomerVipTier>("REGULAR");

    // Create form state
    const [createName, setCreateName] = useState("");
    const [createPhone, setCreatePhone] = useState("");
    const [createNotes, setCreateNotes] = useState("");
    const [createTier, setCreateTier] = useState<CustomerVipTier>("REGULAR");
    const [createPhoto, setCreatePhoto] = useState<File | null>(null);
    const [createPhotoPreview, setCreatePhotoPreview] = useState<string | null>(
        null,
    );
    const [isCreateCameraActive, setIsCreateCameraActive] = useState(false);

    // Test scan state
    const [testPhoto, setTestPhoto] = useState<File | null>(null);
    const [testPhotoPreview, setTestPhotoPreview] = useState<string | null>(
        null,
    );
    const [testScanResult, setTestScanResult] =
        useState<BiometricScanResult | null>(null);

    useEffect(() => {
        return () => {
            if (createPhotoPreview?.startsWith("blob:")) {
                URL.revokeObjectURL(createPhotoPreview);
            }
        };
    }, [createPhotoPreview]);

    useEffect(() => {
        return () => {
            if (testPhotoPreview?.startsWith("blob:")) {
                URL.revokeObjectURL(testPhotoPreview);
            }
        };
    }, [testPhotoPreview]);

    // Video and Canvas Refs
    const liveVideoRef = useRef<HTMLVideoElement>(null);
    const liveCanvasRef = useRef<HTMLCanvasElement>(null);
    const createVideoRef = useRef<HTMLVideoElement>(null);
    const createCanvasRef = useRef<HTMLCanvasElement>(null);

    const fileInputRef = useRef<HTMLInputElement>(null);
    const testFileInputRef = useRef<HTMLInputElement>(null);

    const liveStreamRef = useRef<MediaStream | null>(null);
    const createStreamRef = useRef<MediaStream | null>(null);

    // Branches list for Owner dropdown
    const { data: branchesData } = useListBranchesQuery();
    const branches = branchesData?.data || [];

    // Queries & Mutations
    const { data, isLoading, refetch, isFetching } = useListCustomersQuery({
        search: search.trim() || undefined,
        vipTier:
            tierFilter !== "ALL" ? (tierFilter as CustomerVipTier) : undefined,
        branchId:
            selectedBranchFilter !== "ALL" ? selectedBranchFilter : undefined,
        page,
        limit: 50,
    });

    const [updateCustomer, { isLoading: isUpdating }] =
        useUpdateCustomerMutation();
    const [createCustomer, { isLoading: isCreating }] =
        useCreateCustomerMutation();
    const [deleteCustomer] = useDeleteCustomerMutation();
    const [scanCustomer, { isLoading: isScanning }] = useScanCustomerMutation();

    // Attach live camera stream once video is mounted
    useEffect(() => {
        if (liveVideoRef.current && liveStream) {
            liveVideoRef.current.srcObject = liveStream;
            liveVideoRef.current.play().catch(err => {
                console.warn("Live video auto-play:", err);
            });
        }
    }, [liveStream, isLiveCameraActive]);

    useEffect(() => {
        if (createVideoRef.current && createStream) {
            createVideoRef.current.srcObject = createStream;
            createVideoRef.current.play().catch(err => {
                console.warn("Create video auto-play:", err);
            });
        }
    }, [createStream, isCreateCameraActive]);

    // Enumerate attached cameras
    const enumerateCameras = useCallback(async () => {
        try {
            if (!navigator.mediaDevices?.enumerateDevices) return;
            const devices = await navigator.mediaDevices.enumerateDevices();
            const videoInputs = devices.filter(d => d.kind === "videoinput");
            setVideoDevices(videoInputs);
            if (videoInputs.length > 0 && !selectedDeviceId) {
                setSelectedDeviceId(videoInputs[0].deviceId);
            }
        } catch {
            // ignore
        }
    }, [selectedDeviceId]);

    // Start live camera stream
    const startLiveCamera = async (deviceId?: string) => {
        try {
            setCameraError(null);
            if (liveStream) {
                liveStream.getTracks().forEach(track => track.stop());
            }
            if (liveStreamRef.current) {
                liveStreamRef.current
                    .getTracks()
                    .forEach(track => track.stop());
            }

            const targetId = deviceId || selectedDeviceId;
            const constraints: MediaStreamConstraints = {
                video: targetId
                    ? {
                          deviceId: { exact: targetId },
                          width: { ideal: 1920, min: 1280 },
                          height: { ideal: 1080, min: 720 },
                      }
                    : {
                          facingMode: "user",
                          width: { ideal: 1920, min: 1280 },
                          height: { ideal: 1080, min: 720 },
                      },
                audio: false,
            };

            const stream =
                await navigator.mediaDevices.getUserMedia(constraints);
            liveStreamRef.current = stream;
            setLiveStream(stream);
            setIsLiveCameraActive(true);
            await enumerateCameras();
        } catch (err: unknown) {
            setCameraError(
                asApiError(err).name === "NotAllowedError"
                    ? tBio("cameraPermissionDenied")
                    : tBio("cameraAccessError", {
                          message: asApiError(err).message ?? "",
                      }),
            );
        }
    };

    const stopLiveCamera = useCallback(() => {
        if (liveStream) {
            liveStream.getTracks().forEach(track => track.stop());
        }
        if (liveStreamRef.current) {
            liveStreamRef.current.getTracks().forEach(track => track.stop());
            liveStreamRef.current = null;
        }
        if (liveVideoRef.current) {
            liveVideoRef.current.srcObject = null;
        }
        setLiveStream(null);
        setIsLiveCameraActive(false);
        setLiveScanResult(null);
    }, [liveStream]);

    const handleDeviceChange = (newDeviceId: string) => {
        setSelectedDeviceId(newDeviceId);
        if (isLiveCameraActive) {
            void startLiveCamera(newDeviceId);
        }
    };

    // Capture single frame from live video and invoke matching engine
    const captureLiveSnapshot = useCallback(async () => {
        const video = liveVideoRef.current;
        const canvas = liveCanvasRef.current;
        if (!video || !canvas || video.readyState < 2 || isScanning) return;

        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
            async blob => {
                if (!blob) return;
                setScanPulse(true);
                setTimeout(() => setScanPulse(false), 500);

                try {
                    const file = new File([blob], "camera_frame.jpg", {
                        type: "image/jpeg",
                    });
                    const formData = new FormData();
                    formData.append("file", file);
                    formData.append(
                        "cameraLocation",
                        isOwnerView
                            ? tBio("executiveCamera")
                            : tBio("entranceCamera"),
                    );
                    if (currentBranchId)
                        formData.append("branchId", currentBranchId);
                    if (currentTenantId)
                        formData.append("tenantId", currentTenantId);

                    const res = await scanCustomer(formData).unwrap();
                    setLiveScanResult(res);

                    if (res?.matched && res?.status === "RETURNING") {
                        setLastActivityTime(new Date().toLocaleTimeString());
                        if (soundEnabled) {
                            playRecognitionChime(
                                res.customer?.vipTier === "VIP" ||
                                    res.customer?.vipTier === "VVIP",
                            );
                        }
                        refetch();
                    } else if (res?.matched && res?.status === "NEW") {
                        setLastActivityTime(new Date().toLocaleTimeString());
                        if (soundEnabled) {
                            playRecognitionChime(false);
                        }
                        refetch();
                    }
                } catch (err: unknown) {
                    setLiveScanResult({
                        error: true,
                        message:
                            asApiError(err).data?.message ||
                            asApiError(err).message ||
                            tBio("scanFailed"),
                    });
                }
            },
            "image/jpeg",
            0.85,
        );
    }, [
        isScanning,
        scanCustomer,
        refetch,
        soundEnabled,
        currentBranchId,
        currentTenantId,
        isOwnerView,
        tBio,
    ]);

    // Auto-scan interval (runs every 2.5s)
    useEffect(() => {
        if (!isLiveCameraActive || !autoScanEnabled) return;

        const timer = setInterval(() => {
            void captureLiveSnapshot();
        }, 2500);

        return () => clearInterval(timer);
    }, [isLiveCameraActive, autoScanEnabled, captureLiveSnapshot]);

    // Clean up streams on unmount
    useEffect(() => {
        return () => {
            stopLiveCamera();
            if (createStreamRef.current) {
                createStreamRef.current
                    .getTracks()
                    .forEach(track => track.stop());
            }
        };
    }, [stopLiveCamera]);

    const startCreateCamera = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 480, height: 480, facingMode: "user" },
                audio: false,
            });
            createStreamRef.current = stream;
            setCreateStream(stream);
            setIsCreateCameraActive(true);
        } catch (err: unknown) {
            alert(
                tBio("cameraOpenError", {
                    message: asApiError(err).message ?? "",
                }),
            );
        }
    };

    const stopCreateCamera = () => {
        if (createStream) {
            createStream.getTracks().forEach(t => t.stop());
        }
        if (createStreamRef.current) {
            createStreamRef.current.getTracks().forEach(t => t.stop());
            createStreamRef.current = null;
        }
        if (createVideoRef.current) {
            createVideoRef.current.srcObject = null;
        }
        setCreateStream(null);
        setIsCreateCameraActive(false);
    };

    const takeCreateSnapshot = () => {
        const video = createVideoRef.current;
        const canvas = createCanvasRef.current;
        if (!video || !canvas) return;

        canvas.width = video.videoWidth || 480;
        canvas.height = video.videoHeight || 480;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
            blob => {
                if (!blob) return;
                const file = new File([blob], "customer_portrait.jpg", {
                    type: "image/jpeg",
                });
                setCreatePhoto(file);
                setCreatePhotoPreview(URL.createObjectURL(blob));
                stopCreateCamera();
            },
            "image/jpeg",
            0.9,
        );
    };

    const handleOpenEdit = useCallback((c: CustomerBiometricProfile) => {
        setSelectedCustomer(c);
        setEditName(c.displayName || "");
        setEditPhone(c.phone || "");
        setEditEmail(c.email || "");
        setEditNotes(c.notes || "");
        setEditTier(c.vipTier || "REGULAR");
        setIsEditOpen(true);
    }, []);

    const handleSaveEdit = async (e: FormEvent) => {
        e.preventDefault();
        if (!selectedCustomer) return;
        try {
            await updateCustomer({
                id: selectedCustomer.id,
                body: {
                    displayName: editName.trim() || undefined,
                    phone: editPhone.trim() || undefined,
                    email: editEmail.trim() || undefined,
                    notes: editNotes.trim() || undefined,
                    vipTier: editTier,
                },
            }).unwrap();
            setIsEditOpen(false);
            setSelectedCustomer(null);
            refetch();
        } catch (err: unknown) {
            alert(
                tBio("updateCustomerError", {
                    message:
                        asApiError(err).data?.message ||
                        asApiError(err).message ||
                        "",
                }),
            );
        }
    };

    const resetCreateForm = () => {
        setCreateName("");
        setCreatePhone("");
        setCreateNotes("");
        setCreateTier("REGULAR");
        setCreatePhoto(null);
        setCreatePhotoPreview(null);
        stopCreateCamera();
    };

    const handleSaveCreate = async (e: FormEvent) => {
        e.preventDefault();
        if (!createPhoto) {
            alert(tBio("alertSelectPhoto"));
            return;
        }

        try {
            const formData = new FormData();
            formData.append("file", createPhoto);
            if (createName.trim())
                formData.append("displayName", createName.trim());
            if (createPhone.trim())
                formData.append("phone", createPhone.trim());
            if (createNotes.trim())
                formData.append("notes", createNotes.trim());
            formData.append("vipTier", createTier);
            if (currentBranchId) formData.append("branchId", currentBranchId);
            if (currentTenantId) formData.append("tenantId", currentTenantId);

            await createCustomer(formData).unwrap();
            setIsCreateOpen(false);
            resetCreateForm();
            refetch();
        } catch (err: unknown) {
            alert(
                tBio("enrollCustomerError", {
                    message:
                        asApiError(err).data?.message ||
                        asApiError(err).message ||
                        "",
                }),
            );
        }
    };

    const handleRunTestScan = async () => {
        if (!testPhoto) return;
        try {
            const formData = new FormData();
            formData.append("file", testPhoto);
            formData.append(
                "cameraLocation",
                isOwnerView
                    ? tBio("executiveTestScan")
                    : tBio("managerPhotoTest"),
            );
            if (currentBranchId) formData.append("branchId", currentBranchId);
            if (currentTenantId) formData.append("tenantId", currentTenantId);

            const res = await scanCustomer(formData).unwrap();
            setTestScanResult(res);
            refetch();
        } catch (err: unknown) {
            setTestScanResult({
                error: true,
                message:
                    asApiError(err).data?.message ||
                    asApiError(err).message ||
                    tBio("processPhotoError"),
            });
        }
    };

    const handleDelete = useCallback(
        async (id: string, name: string) => {
            if (confirm(tBio("confirmRemoveProfile", { name }))) {
                try {
                    await deleteCustomer(id).unwrap();
                    refetch();
                } catch (err: unknown) {
                    alert(
                        tBio("deleteCustomerError", {
                            message:
                                asApiError(err).data?.message ||
                                asApiError(err).message ||
                                "",
                        }),
                    );
                }
            }
        },
        [deleteCustomer, refetch, tBio],
    );

    const stats = data?.stats || {
        totalEnrolledCustomers: 0,
        totalVisitsAccumulated: 0,
        vipCount: 0,
        regularCount: 0,
    };

    const activePerks = liveScanResult?.customer
        ? getVipPerks(
              liveScanResult.customer.vipTier,
              liveScanResult.customer.totalVisits,
              tBio,
          )
        : null;

    return {
        viewMode,
        setViewMode,
        search,
        setSearch,
        tierFilter,
        setTierFilter,
        selectedBranchFilter,
        setSelectedBranchFilter,
        setPage,
        isLiveCameraActive,
        autoScanEnabled,
        setAutoScanEnabled,
        cameraError,
        liveScanResult,
        scanPulse,
        soundEnabled,
        setSoundEnabled,
        isTheaterMode,
        setIsTheaterMode,
        videoDevices,
        selectedDeviceId,
        lastActivityTime,
        isCreateOpen,
        setIsCreateOpen,
        isEditOpen,
        setIsEditOpen,
        isTestScanOpen,
        setIsTestScanOpen,
        selectedCustomer,
        editName,
        setEditName,
        editPhone,
        setEditPhone,
        editNotes,
        setEditNotes,
        editTier,
        setEditTier,
        createName,
        setCreateName,
        createPhone,
        setCreatePhone,
        createNotes,
        setCreateNotes,
        createTier,
        setCreateTier,
        createPhoto,
        setCreatePhoto,
        createPhotoPreview,
        setCreatePhotoPreview,
        isCreateCameraActive,
        testPhoto,
        setTestPhoto,
        testPhotoPreview,
        setTestPhotoPreview,
        testScanResult,
        setTestScanResult,
        liveVideoRef,
        liveCanvasRef,
        createVideoRef,
        createCanvasRef,
        fileInputRef,
        testFileInputRef,
        branches,
        data,
        isLoading,
        refetch,
        isFetching,
        isUpdating,
        isCreating,
        isScanning,
        startLiveCamera,
        stopLiveCamera,
        handleDeviceChange,
        captureLiveSnapshot,
        startCreateCamera,
        stopCreateCamera,
        takeCreateSnapshot,
        handleOpenEdit,
        handleSaveEdit,
        resetCreateForm,
        handleSaveCreate,
        handleRunTestScan,
        handleDelete,
        stats,
        activePerks,
    };
}
