"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useAppDispatch } from "@/context/hooks";
import { useVerifyTenantMutation } from "@/context/services/authApi";
import {
    DEFAULT_CLOUD_SYNC_URL,
    useFirstTimeSetupMutation,
} from "@/context/services/syncApi";
import { performSignOut } from "@/domains/identity/application/signOut";
import { useRouter } from "@/i18n/navigation";
import { toast } from "@/lib/toast";
import {
    clearFloorKioskPairing,
    clearTerminalTenant,
    persistKioskSession,
    persistTerminalTenant,
    type KioskPairPrompt,
} from "./signInHelpers";

interface UseSignInTerminalSetupParams {
    t: (key: string, values?: Record<string, string | number>) => string;
    setError: (err: string) => void;
    setPin: (pin: string) => void;
    navigateToRoleHome: (roleCode: string, stationCode?: string | null) => void;
}

export function useSignInTerminalSetup({
    t,
    setError,
    setPin,
    navigateToRoleHome,
}: UseSignInTerminalSetupParams) {
    const router = useRouter();
    const dispatch = useAppDispatch();

    const [configuredTenantId, setConfiguredTenantId] = useState<string | null>(
        null,
    );
    const [configuredTenantName, setConfiguredTenantName] = useState<
        string | null
    >(null);
    const [pairingInput, setPairingInput] = useState<string>("");
    const [isPairingManual, setIsPairingManual] = useState<boolean>(false);

    const [showFirstTimeModal, setShowFirstTimeModal] =
        useState<boolean>(false);
    const [pairedKioskBranch, setPairedKioskBranch] = useState<string | null>(
        null,
    );
    const [kioskPairPrompt, setKioskPairPrompt] =
        useState<KioskPairPrompt | null>(null);
    const [setupCloudUrl, setSetupCloudUrl] = useState<string>(
        DEFAULT_CLOUD_SYNC_URL,
    );
    const [setupEmail, setSetupEmail] = useState<string>("");
    const [setupPassword, setSetupPassword] = useState<string>("");
    const [setupDownloadImages, setSetupDownloadImages] =
        useState<boolean>(true);

    const [verifyTenant, { isLoading: isVerifyingTenant }] =
        useVerifyTenantMutation();
    const [firstTimeSetup, { isLoading: isFirstTimeLoading }] =
        useFirstTimeSetupMutation();

    const handlePairRestaurant = useCallback(
        (tenant: { id: string; name: string }) => {
            persistTerminalTenant(tenant);
            setConfiguredTenantId(tenant.id);
            setConfiguredTenantName(tenant.name);
            setIsPairingManual(false);
            setPairingInput("");
            setError("");
        },
        [setError],
    );

    // Paired Shared Waiter Tablet boots straight to /floor-kiosk with zero PIN
    useEffect(() => {
        if (typeof window === "undefined") return;
        const isPaired =
            localStorage.getItem("restorch_floor_kiosk_paired") === "1";
        const kioskToken = localStorage.getItem("restorch_floor_kiosk_token");
        const branch =
            localStorage.getItem("restorch_floor_kiosk_branch_name") ||
            t("sharedFloorFallback");

        const params = new URLSearchParams(window.location.search);
        if (params.get("kiosk_exit") === "1" || params.get("manager") === "1") {
            if (isPaired && kioskToken) {
                setPairedKioskBranch(branch);
            }
            return;
        }

        if (isPaired && kioskToken) {
            router.replace("/floor-kiosk");
        }
    }, [router, t]);

    // Check localStorage on mount & auto-pair offline server installations
    useEffect(() => {
        if (typeof window === "undefined") return;
        const id = localStorage.getItem("terminal_tenant_id");
        const name = localStorage.getItem("terminal_tenant_name");
        if (id && name) {
            setConfiguredTenantId(id);
            setConfiguredTenantName(name);
            return;
        }

        verifyTenant({ identifier: "" })
            .unwrap()
            .then(res => {
                if (res?.tenant) {
                    handlePairRestaurant({
                        id: res.tenant.id,
                        name: res.tenant.name,
                    });
                }
            })
            .catch(() => {
                // Multi-tenant or fresh install: keep manual pairing form visible
            });
    }, [verifyTenant, handlePairRestaurant]);

    const handleVerifyAndPair = async (e?: FormEvent) => {
        if (e) e.preventDefault();
        const trimmed = pairingInput.trim();
        if (!trimmed) {
            setError(t("enterRestaurantNameError"));
            return;
        }

        setError("");
        try {
            const result = await verifyTenant({ identifier: trimmed }).unwrap();
            if (result?.tenant) {
                handlePairRestaurant({
                    id: result.tenant.id,
                    name: result.tenant.name,
                });
            }
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string }; message?: string })?.data
                    ?.message ||
                (err as { message?: string })?.message ||
                t("restaurantNotFoundError");
            setError(message);
        }
    };

    const handleUnpairTerminal = () => {
        clearTerminalTenant();
        setConfiguredTenantId(null);
        setConfiguredTenantName(null);
        setIsPairingManual(true);
        setPairingInput("");
        setPin("");
        setError("");
    };

    const handleUnpairFloorKiosk = () => {
        clearFloorKioskPairing();
        setPairedKioskBranch(null);
        toast.success(t("tabletUnpairedSuccess"));
    };

    const handleFirstTimeSetupSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (
            !setupCloudUrl.trim() ||
            !setupEmail.trim() ||
            !setupPassword.trim()
        ) {
            toast.error(t("fillSetupFieldsError"));
            return;
        }

        try {
            toast.info(t("connectingCloudInfo"));
            const session = await firstTimeSetup({
                cloudUrl: setupCloudUrl.trim(),
                email: setupEmail.trim(),
                password: setupPassword.trim(),
                downloadImages: setupDownloadImages,
            }).unwrap();

            if (session.context.roleCode === "NONE") {
                await performSignOut(dispatch);
                toast.error(t("noRestaurantHome"));
                return;
            }

            const activeTenantId = session.context.tenantId || "";
            const activeName =
                session.context.branchName ||
                session.context.displayName ||
                t("restaurantFallback");

            if (activeTenantId) {
                handlePairRestaurant({
                    id: activeTenantId,
                    name: activeName,
                });
            }

            toast.success(t("welcomeActiveToast", { name: activeName }));
            setShowFirstTimeModal(false);

            navigateToRoleHome(
                session.context.roleCode,
                session.context.stationCode,
            );
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string }; message?: string })?.data
                    ?.message ||
                (err as { message?: string })?.message ||
                t("cloudConnectError");
            toast.error(message);
        }
    };

    const handleConfirmPairKiosk = () => {
        if (!kioskPairPrompt) return;
        persistKioskSession(kioskPairPrompt, true);
        toast.success(
            t("pairedSharedBoardToast", {
                branch: kioskPairPrompt.branchName,
            }),
        );
        setKioskPairPrompt(null);
        router.push("/floor-kiosk");
    };

    const handleViewOnlyKiosk = () => {
        if (!kioskPairPrompt) return;
        persistKioskSession(kioskPairPrompt, false);
        setKioskPairPrompt(null);
        router.push("/floor-kiosk");
    };

    return {
        configuredTenantId,
        configuredTenantName,
        pairingInput,
        setPairingInput,
        isPairingManual,
        setIsPairingManual,
        isVerifyingTenant,
        isFirstTimeLoading,
        showFirstTimeModal,
        setShowFirstTimeModal,
        pairedKioskBranch,
        kioskPairPrompt,
        setKioskPairPrompt,
        setupCloudUrl,
        setSetupCloudUrl,
        setupEmail,
        setSetupEmail,
        setupPassword,
        setSetupPassword,
        setupDownloadImages,
        setSetupDownloadImages,
        handlePairRestaurant,
        handleVerifyAndPair,
        handleUnpairTerminal,
        handleUnpairFloorKiosk,
        handleFirstTimeSetupSubmit,
        handleConfirmPairKiosk,
        handleViewOnlyKiosk,
    };
}
