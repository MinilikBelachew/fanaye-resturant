"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { AlertTriangle, Trash2, User, X } from "lucide-react";

import { useTranslations, useLocale } from "next-intl";
import {
    buildRosterDayShifts,
    buildRosterTableCoverages,
    mirrorDayTablesToAllShifts,
    parsePositionRange,
    sliceTablesByPosition,
    tablesForRosterDay,
} from "@/domains/identity/domain/rosterCoverage";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import { closeAddEditStaff } from "@/context/slices/identitySlice";
import {
    useAdminStaffQuery,
    useAdminShiftFloorQuery,
    useCreateAdminStaffMutation,
    useCreateShiftDefinitionMutation,
    useDeleteAdminStaffMutation,
    useSetWaiterTableCoverageMutation,
    useUpdateAdminStaffMutation,
} from "@/context/services/staffApi";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import {
    useGetChefSettingsQuery,
    useGetStationsQuery,
} from "@/context/services/stationsApi";
import { useGetButcherySettingsQuery } from "@/context/services/butcheryApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";

import { toast } from "@/lib/toast";
import { useConfirmModal } from "@/components/custom/molecules/ConfirmModal";
import {
    dayShiftsFromForm,
    staffFormDefaults,
    staffFormSchema,
    type StaffFormValues,
} from "@/lib/validators/staff";
import {
    shiftDefinitionSchema,
    type ShiftDefinitionFormValues,
} from "@/lib/validators/floor";
import { cn } from "@/lib/utils";
import {
    validateStrongPassword,
    extractFirstFormError,
    cleanPhoneForApi,
    isUuid,
    WEEKDAYS,
    localWeekdayCode,
} from "./staffSheetHelpers";
import type {
    StaffPersonalSectionProps,
    StaffScheduleSectionProps,
    StaffWaiterCoveragePanelProps,
} from "./staffSheetSectionProps";

const StaffPersonalSection = dynamic(() => import("./StaffPersonalSection"), {
    ssr: false,
});
const StaffScheduleSection = dynamic(() => import("./StaffScheduleSection"), {
    ssr: false,
});
const StaffWaiterCoveragePanel = dynamic(
    () => import("./StaffWaiterCoveragePanel"),
    { ssr: false },
);

export default function AddEditStaffSheet() {
    const t = useTranslations("managerStaff");
    const locale = useLocale();
    const isAmharic = locale === "am";
    const tCommon = useTranslations("common");
    const dispatch = useAppDispatch();
    const isOpen = useAppSelector(state => state.identity.isAddEditOpen);
    const editingStaff = useAppSelector(state => state.identity.editingStaff);
    const serviceMode = useAppSelector(
        state => state.identity.session?.serviceMode,
    );
    const sessionRoleCode = useAppSelector(
        state => state.identity.session?.roleCode,
    );
    const hasMainWarehouse = useAppSelector(
        state => state.identity.session?.hasMainWarehouse === true,
    );
    const sessionFloorMode = useAppSelector(
        state => state.identity.session?.waiterFloorMode,
    );
    const isEditMode = Boolean(editingStaff && editingStaff.name);

    const [targetBranchId, setTargetBranchId] = useState<string | undefined>();
    useEffect(() => {
        if (!isOpen) {
            setPhotoPreviewUrl(null);
            return;
        }
        const stored =
            typeof window !== "undefined"
                ? sessionStorage.getItem("fanaye.staffTargetBranchId") ||
                  undefined
                : undefined;
        setTargetBranchId(stored);
    }, [isOpen]);
    const { data: staffData } = useAdminStaffQuery(
        targetBranchId ? { branchId: targetBranchId } : undefined,
        {
            skip: !isOpen,
        },
    );
    const { data: dbStations = [] } = useGetStationsQuery(undefined, {
        skip: !isOpen,
    });
    const { data: chefSettings } = useGetChefSettingsQuery(
        targetBranchId ? { branchId: targetBranchId } : undefined,
        { skip: !isOpen },
    );
    const { data: butcherySettings } = useGetButcherySettingsQuery(
        targetBranchId ? { branchId: targetBranchId } : undefined,
        { skip: !isOpen },
    );
    const shifts = useMemo(() => staffData?.shifts ?? [], [staffData?.shifts]);
    const shiftIds = useMemo(() => shifts.map(s => s.id), [shifts]);
    const primaryShiftId = shiftIds[0] ?? "";
    const rosterMode =
        (chefSettings?.waiterFloorMode ?? sessionFloorMode) === "ROSTER";

    const activeStations = useMemo(() => {
        return dbStations.filter(
            st => st.status !== "INACTIVE" && st.enabled !== false,
        );
    }, [dbStations]);

    const allRoles = useMemo(() => {
        if (serviceMode === "BAKERY") {
            return [
                {
                    id: "cashier",
                    label: t("roleCashier"),
                    description: t("roleCashierDesc"),
                },
            ];
        }

        const isOwner =
            !sessionRoleCode ||
            sessionRoleCode === "OWNER_ADMIN" ||
            editingStaff?.role === "manager" ||
            editingStaff?.role === "store_manager";
        const canAssignBranchStore = !hasMainWarehouse;

        const baseRoles = [
            ...(isOwner
                ? [
                      {
                          id: "manager",
                          label: t("roleManager", {
                              defaultValue: "Branch Manager",
                          }),
                          description: t("roleManagerDesc", {
                              defaultValue:
                                  "Full branch operations, floor oversight, approvals, cash custody drops & daily close",
                          }),
                      },
                  ]
                : []),
            ...(isOwner || canAssignBranchStore
                ? [
                      {
                          id: "store_manager",
                          label: hasMainWarehouse
                              ? t("roleStoreManager")
                              : t("roleBranchStorekeeper", {
                                    defaultValue: "Branch Storekeeper",
                                }),
                          description: hasMainWarehouse
                              ? t("roleStoreManagerDesc")
                              : t("roleBranchStorekeeperDesc", {
                                    defaultValue:
                                        "Manages this branch's inventory, supplier receiving, stock counts, and materials",
                                }),
                      },
                  ]
                : []),
            {
                id: "fnb_manager",
                label: t("roleFnbManager", {
                    defaultValue: "F&B Manager",
                }),
                description: t("roleFnbManagerDesc", {
                    defaultValue:
                        "Live floor, menu & engineering, kitchen/bar stations, table coverage, order approvals & F&B reports",
                }),
            },
            {
                id: "supervisor",
                label: t("roleSupervisor", {
                    defaultValue: "Supervisor",
                }),
                description: t("roleSupervisorDesc", {
                    defaultValue:
                        "Lean floor role. Manager can grant assign-tables and live floor manage via settings.",
                }),
            },
            {
                id: "waiter",
                label: t("roleWaiter"),
                description: t("roleWaiterDesc"),
            },
            {
                id: "dispatcher",
                label: t("roleDispatcher"),
                description: t("roleDispatcherDesc"),
            },
            {
                id: "cashier",
                label: t("roleCashier"),
                description: t("roleCashierDesc"),
            },
            {
                id: "receptionist",
                label: "Receptionist",
                description:
                    "Hotel front desk — guest check-in, check-out, and breakfast redemption",
            },
            {
                id: "driver",
                label: "Driver / Transit",
                description:
                    "Inter-branch stock delivery & fleet transport across all branches",
            },
            {
                id: "purchaser",
                label: t("rolePurchaser", {
                    defaultValue: "Purchaser",
                }),
                description: t("rolePurchaserDesc", {
                    defaultValue:
                        "Buys goods, registers vendors & new catalog items, and hands deliveries to the Storekeeper",
                }),
            },
            ...(chefSettings?.chefAssignmentEnabled ||
            editingStaff?.role === "chef"
                ? [
                      {
                          id: "chef",
                          label: "Chef",
                          description:
                              "Kitchen chef assigned dishes by the Station Operator (PIN optional for future screen)",
                      },
                  ]
                : []),
            ...(butcherySettings?.butcheryEnabled ||
            editingStaff?.role === "butcher"
                ? [
                      {
                          id: "butcher",
                          label: "Butcher",
                          description:
                              "Butchery counter — sells takeaway meat by kg, approves 2nd-butcher sales, and sends dine-in meat to kitchen",
                      },
                  ]
                : []),
        ];

        const stationRoles = activeStations.map(st => ({
            id: `station:${st.id}`,
            stationId: st.id,
            stationCode: st.code || st.name.toUpperCase().replace(/\s+/g, "_"),
            label: t("stationRoleLabel", { name: st.name }),
            description:
                st.description || t("stationRoleDesc", { name: st.name }),
            isStation: true,
            color: st.color,
        }));

        const fallbackStations =
            activeStations.length === 0
                ? [
                      {
                          id: "kitchen",
                          label: t("fallbackKitchen"),
                          description: t("fallbackKitchenDesc"),
                          isStation: true,
                      },
                      {
                          id: "barista",
                          label: t("fallbackBarista"),
                          description: t("fallbackBaristaDesc"),
                          isStation: true,
                      },
                      {
                          id: "cakes",
                          label: t("fallbackCakes"),
                          description: t("fallbackCakesDesc"),
                          isStation: true,
                      },
                      {
                          id: "soft_drinks",
                          label: t("fallbackSoftDrinks"),
                          description: t("fallbackSoftDrinksDesc"),
                          isStation: true,
                      },
                  ]
                : [];

        return [
            ...baseRoles,
            ...(activeStations.length > 0 ? stationRoles : fallbackStations),
        ];
    }, [
        activeStations,
        butcherySettings?.butcheryEnabled,
        chefSettings?.chefAssignmentEnabled,
        editingStaff?.role,
        hasMainWarehouse,
        serviceMode,
        sessionRoleCode,
        t,
    ]);

    const [saving, setSaving] = useState(false);
    const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
    const [setCoverage] = useSetWaiterTableCoverageMutation();
    const [createStaff] = useCreateAdminStaffMutation();
    const [updateStaffApi] = useUpdateAdminStaffMutation();
    const [deleteStaffApi] = useDeleteAdminStaffMutation();
    const [uploadPhoto, { isLoading: uploadingPhoto }] =
        useUploadMenuImageMutation();
    const [createShift, { isLoading: creatingShift }] =
        useCreateShiftDefinitionMutation();
    const [showNewShift, setShowNewShift] = useState(false);
    const [showPin, setShowPin] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        return () => {
            if (photoPreviewUrl?.startsWith("blob:")) {
                URL.revokeObjectURL(photoPreviewUrl);
            }
        };
    }, [photoPreviewUrl]);

    const handlePhotoFileChange = (
        event: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const file = event.target.files?.[0];
        if (!file) return;
        void (async () => {
            try {
                const uploaded = await uploadPhoto(file).unwrap();
                form.setValue("photoId", uploaded.file.id, {
                    shouldDirty: true,
                });
                setPhotoPreviewUrl(
                    filePublicUrl(uploaded.file.path) ||
                        URL.createObjectURL(file),
                );
                toast.success(t("staffPhoto") || "Photo uploaded successfully");
            } catch (err) {
                toast.fromUnknown(err, t("photoUploadError"));
            }
        })();
        event.target.value = "";
    };

    const shiftForm = useForm<ShiftDefinitionFormValues>({
        resolver: zodResolver(shiftDefinitionSchema),
        defaultValues: {
            name: "",
            startLocalTime: "07:00",
            endLocalTime: "15:00",
        },
    });

    async function onCreateShift(values: ShiftDefinitionFormValues) {
        try {
            const created = await createShift(values).unwrap();
            const currentCoverage = form.getValues("coverageShiftId");
            form.setValue("coverageShiftId", created.data.id, {
                shouldValidate: true,
                shouldDirty: true,
            });
            if (!currentCoverage) {
                const map = { ...form.getValues("dayShiftByDay") };
                for (const day of WEEKDAYS) {
                    if (!map[day]) map[day] = created.data.id;
                }
                form.setValue("dayShiftByDay", map, { shouldDirty: true });
            }
            setShowNewShift(false);
            shiftForm.reset({
                name: "",
                startLocalTime: "07:00",
                endLocalTime: "15:00",
            });
            toast.success(
                t("toastShiftCreated"),
                t("toastShiftCreatedBody", {
                    name: created.data.name,
                    start: created.data.startLocalTime,
                    end: created.data.endLocalTime,
                }),
            );
        } catch (err) {
            toast.fromUnknown(err, t("toastShiftCreateError"));
        }
    }

    const form = useForm<StaffFormValues>({
        resolver: zodResolver(staffFormSchema),
        defaultValues: staffFormDefaults,
        mode: "onSubmit",
    });

    const role = form.watch("role");
    const dayShiftByDay = form.watch("dayShiftByDay");
    const coverageShiftId = form.watch("coverageShiftId") || "";
    const nameValue = form.watch("name");

    const [coverageDayCode, setCoverageDayCode] = useState<string>("Mon");
    const [tablesByShiftDay, setTablesByShiftDay] = useState<
        Record<string, Record<string, string[]>>
    >({});
    const [rangeLocationId, setRangeLocationId] = useState("");
    const [rangeFrom, setRangeFrom] = useState("1");
    const [rangeTo, setRangeTo] = useState("9");
    const [expandedPlaceIds, setExpandedPlaceIds] = useState<string[]>([]);
    const [placeRangeById, setPlaceRangeById] = useState<
        Record<string, { from: string; to: string }>
    >({});

    const usedShiftIds = useMemo(() => {
        return [
            ...new Set(
                WEEKDAYS.map(day => dayShiftByDay?.[day] || "").filter(Boolean),
            ),
        ];
    }, [dayShiftByDay]);

    const floorShiftId = rosterMode
        ? primaryShiftId || coverageShiftId
        : coverageShiftId;

    const assignedTableIds = useMemo(() => {
        if (rosterMode) {
            return tablesForRosterDay(
                tablesByShiftDay,
                coverageDayCode,
                primaryShiftId || coverageShiftId,
            );
        }
        if (!coverageShiftId) return [];
        return tablesByShiftDay[coverageShiftId]?.[coverageDayCode] ?? [];
    }, [
        tablesByShiftDay,
        coverageShiftId,
        coverageDayCode,
        rosterMode,
        primaryShiftId,
    ]);

    const { data: shiftFloor, isError: floorError } = useAdminShiftFloorQuery(
        { shiftId: floorShiftId, dayCode: coverageDayCode },
        {
            skip: !isOpen || role !== "waiter" || !floorShiftId,
            // Silent refresh of ownership labels — no loading UI on poll.
            pollingInterval:
                isOpen && role === "waiter" && floorShiftId ? 15_000 : 0,
        },
    );

    const dayIsOn = Boolean(dayShiftByDay?.[coverageDayCode]);

    const editingMembershipId =
        editingStaff && isUuid(editingStaff.id) ? editingStaff.id : null;
    const lastInitKeyRef = useRef<string | null>(null);

    useEffect(() => {
        if (!isOpen) {
            lastInitKeyRef.current = null;
            setPhotoPreviewUrl(null);
            return;
        }
        const member = editingMembershipId
            ? staffData?.data.find(row => row.id === editingMembershipId)
            : undefined;
        const initKey = editingStaff
            ? `edit:${editingStaff.id}:${member ? "m1" : "m0"}:${activeStations.length > 0 ? "s1" : "s0"}:${rosterMode ? "r1" : "r0"}`
            : `create:${rosterMode ? "r1" : "r0"}`;
        if (lastInitKeyRef.current === initKey) {
            return;
        }
        const prefix = editingStaff ? `edit:${editingStaff.id}:` : "create";
        if (
            lastInitKeyRef.current?.startsWith(prefix) &&
            form.formState.isDirty
        ) {
            return;
        }
        lastInitKeyRef.current = initKey;

        if (editingStaff) {
            let selectedRole = editingStaff.role || "waiter";
            if (activeStations.length > 0) {
                const match =
                    activeStations.find(
                        st => st.id === editingStaff.stationId,
                    ) ??
                    activeStations.find(
                        st =>
                            st.code?.toLowerCase() ===
                                editingStaff.role?.toLowerCase() ||
                            st.name.toLowerCase() ===
                                editingStaff.role?.toLowerCase(),
                    );
                if (match) {
                    selectedRole = `station:${match.id}`;
                }
            }

            const dayMap: Record<string, string> = {
                Mon: "",
                Tue: "",
                Wed: "",
                Thu: "",
                Fri: "",
                Sat: "",
                Sun: "",
            };
            const dayRows = member?.dayShifts?.length
                ? member.dayShifts
                : (editingStaff.workingDays || []).map(day => ({
                      dayCode: day,
                      shiftDefinitionId:
                          member?.shiftCoverages?.[0]?.shiftDefinitionId || "",
                  }));
            for (const row of dayRows) {
                if (row.dayCode in dayMap && row.shiftDefinitionId) {
                    dayMap[row.dayCode] = row.shiftDefinitionId;
                }
            }
            const initialTablesByShiftDay: Record<
                string,
                Record<string, string[]>
            > = {};
            for (const coverage of member?.shiftCoverages ?? []) {
                const sId = coverage.shiftDefinitionId;
                if (!initialTablesByShiftDay[sId]) {
                    initialTablesByShiftDay[sId] = {};
                }
                const dCode = coverage.dayCode || "";
                const nextIds = coverage.tables.map(table => table.tableId);
                const prevIds = initialTablesByShiftDay[sId][dCode];
                if (!prevIds || prevIds.length === 0 || nextIds.length > 0) {
                    initialTablesByShiftDay[sId][dCode] = nextIds;
                }
            }
            for (const sId of Object.keys(initialTablesByShiftDay)) {
                const legacy = initialTablesByShiftDay[sId][""];
                if (legacy && legacy.length > 0) {
                    for (const day of WEEKDAYS) {
                        if (
                            !initialTablesByShiftDay[sId][day] ||
                            initialTablesByShiftDay[sId][day].length === 0
                        ) {
                            initialTablesByShiftDay[sId][day] = [...legacy];
                        }
                    }
                }
            }

            let tablesState = initialTablesByShiftDay;
            let coverageShift =
                Object.values(dayMap).find(Boolean) ||
                member?.shiftCoverages?.[0]?.shiftDefinitionId ||
                "";

            if (rosterMode && shifts[0]?.id) {
                const primary = shifts[0].id;
                const collapsed: Record<string, Record<string, string[]>> = {
                    [primary]: {
                        Mon: [],
                        Tue: [],
                        Wed: [],
                        Thu: [],
                        Fri: [],
                        Sat: [],
                        Sun: [],
                    },
                };
                for (const day of WEEKDAYS) {
                    const tables = tablesForRosterDay(
                        initialTablesByShiftDay,
                        day,
                        primary,
                    );
                    collapsed[primary][day] = tables;
                    if (tables.length > 0 || dayMap[day]) {
                        dayMap[day] = primary;
                    }
                }
                tablesState = collapsed;
                coverageShift = primary;
            }

            setTablesByShiftDay(tablesState);

            const flatMap: Record<string, string[]> = {};
            for (const sId of Object.keys(tablesState)) {
                const set = new Set<string>();
                for (const d of WEEKDAYS) {
                    for (const id of tablesState[sId]?.[d] || []) {
                        set.add(id);
                    }
                }
                flatMap[sId] = Array.from(set);
            }

            const firstShift = coverageShift;

            // Land on today; manager can tap another day anytime.
            const todayCode = localWeekdayCode();
            setCoverageDayCode(todayCode);

            form.reset({
                name: editingStaff.name || "",
                role: selectedRole,
                phone: editingStaff.phone || "",
                email: editingStaff.email || "",
                pin: "",
                password: "",
                hireDate: member?.hireDate || "",
                photoId: member?.photoId || "",
                active: editingStaff.active !== false,
                dayShiftByDay: dayMap,
                assignedTablesByShift: flatMap,
                coverageShiftId: firstShift,
                licencePlate:
                    (editingStaff as { licencePlate?: string | null })
                        .licencePlate || "",
                vehicleDesc:
                    (editingStaff as { vehicleDesc?: string | null })
                        .vehicleDesc || "",
                isEditMode: true,
            });
            setPhotoPreviewUrl(
                member?.photoPath
                    ? filePublicUrl(member.photoPath) || null
                    : null,
            );
        } else {
            form.reset({
                ...staffFormDefaults,
                isEditMode: false,
            });
            setTablesByShiftDay({});
            setCoverageDayCode(localWeekdayCode());
            setPhotoPreviewUrl(null);
        }
    }, [
        editingStaff,
        isOpen,
        form,
        activeStations,
        staffData,
        editingMembershipId,
        rosterMode,
        shifts,
    ]);

    // Keep coverageShiftId in sync with current day's assigned shift
    useEffect(() => {
        if (!isOpen || role !== "waiter") return;
        if (rosterMode) {
            if (primaryShiftId && coverageShiftId !== primaryShiftId) {
                form.setValue("coverageShiftId", primaryShiftId);
            }
            return;
        }
        const shiftForDay = dayShiftByDay?.[coverageDayCode];
        if (shiftForDay && shiftForDay !== coverageShiftId) {
            form.setValue("coverageShiftId", shiftForDay);
        } else if (!shiftForDay && !coverageShiftId && usedShiftIds[0]) {
            form.setValue("coverageShiftId", usedShiftIds[0]);
        }
    }, [
        isOpen,
        role,
        coverageDayCode,
        dayShiftByDay,
        coverageShiftId,
        usedShiftIds,
        form,
        rosterMode,
        primaryShiftId,
    ]);

    // New staff: default all 7 days (incl. Sunday) to the first shift template
    useEffect(() => {
        if (!isOpen || isEditMode || !shifts[0]?.id) return;
        const map = form.getValues("dayShiftByDay");
        const anySet = WEEKDAYS.some(day => map?.[day]);
        if (anySet) return;
        const next: Record<string, string> = {
            Mon: "",
            Tue: "",
            Wed: "",
            Thu: "",
            Fri: "",
            Sat: "",
            Sun: "",
        };
        for (const day of WEEKDAYS) {
            next[day] = shifts[0].id;
        }
        form.setValue("dayShiftByDay", next);
        form.setValue("coverageShiftId", shifts[0].id);
    }, [isOpen, isEditMode, shifts, form]);

    const selectedShift = useMemo(
        () => shifts.find(shift => shift.id === coverageShiftId) ?? null,
        [shifts, coverageShiftId],
    );

    const morningShift = useMemo(
        () =>
            shifts.find(s => s.name.toLowerCase().includes("morn")) ??
            shifts[0] ??
            null,
        [shifts],
    );
    const eveningShift = useMemo(
        () =>
            shifts.find(
                s =>
                    s.name.toLowerCase().includes("eve") ||
                    s.name.toLowerCase().includes("night"),
            ) ?? (shifts.length > 1 ? shifts[1] : null),
        [shifts],
    );

    const scheduledWorkingDaysCount = useMemo(
        () => WEEKDAYS.filter(d => Boolean(dayShiftByDay?.[d])).length,
        [dayShiftByDay],
    );

    function syncAssignedTablesForm(
        nextState: Record<string, Record<string, string[]>>,
    ) {
        const flatMap: Record<string, string[]> = {};
        for (const sId of Object.keys(nextState)) {
            const set = new Set<string>();
            for (const d of WEEKDAYS) {
                for (const id of nextState[sId]?.[d] || []) {
                    set.add(id);
                }
            }
            flatMap[sId] = Array.from(set);
        }
        form.setValue("assignedTablesByShift", flatMap, { shouldDirty: true });
    }

    function handleSelectDay(day: string) {
        setCoverageDayCode(day);
        if (rosterMode) {
            if (primaryShiftId) {
                form.setValue("coverageShiftId", primaryShiftId, {
                    shouldDirty: true,
                });
            }
            return;
        }
        const shiftId = form.getValues("dayShiftByDay")?.[day] || "";
        if (shiftId) {
            form.setValue("coverageShiftId", shiftId, { shouldDirty: true });
        }
    }

    function handleSelectShiftForDay(shiftId: string) {
        const nextMap = {
            ...(form.getValues("dayShiftByDay") || {}),
            [coverageDayCode]: shiftId,
        };
        form.setValue("dayShiftByDay", nextMap, {
            shouldDirty: true,
            shouldValidate: true,
        });
        form.setValue("coverageShiftId", shiftId, { shouldDirty: true });
    }

    function handleEnableRosterDay() {
        if (!primaryShiftId) return;
        const nextMap = {
            ...(form.getValues("dayShiftByDay") || {}),
            [coverageDayCode]: primaryShiftId,
        };
        form.setValue("dayShiftByDay", nextMap, {
            shouldDirty: true,
            shouldValidate: true,
        });
        form.setValue("coverageShiftId", primaryShiftId, { shouldDirty: true });
    }

    function handleSetDayOff() {
        const nextMap = {
            ...(form.getValues("dayShiftByDay") || {}),
            [coverageDayCode]: "",
        };
        form.setValue("dayShiftByDay", nextMap, {
            shouldDirty: true,
            shouldValidate: true,
        });
        if (rosterMode) {
            const ids =
                shiftIds.length > 0
                    ? shiftIds
                    : [primaryShiftId].filter(Boolean);
            const nextState = mirrorDayTablesToAllShifts(
                tablesByShiftDay,
                ids,
                coverageDayCode,
                [],
            );
            setTablesByShiftDay(nextState);
            syncAssignedTablesForm(nextState);
            if (primaryShiftId) {
                form.setValue("coverageShiftId", primaryShiftId, {
                    shouldDirty: true,
                });
            }
            return;
        }
        form.setValue("coverageShiftId", "", { shouldDirty: true });
    }

    function handleApplyPreset(
        daysToSet: ("Mon" | "Tue" | "Wed" | "Thu" | "Fri" | "Sat" | "Sun")[],
        shiftIdToApply: string,
    ) {
        const nextMap: Record<string, string> = {
            Mon: "",
            Tue: "",
            Wed: "",
            Thu: "",
            Fri: "",
            Sat: "",
            Sun: "",
        };
        for (const day of WEEKDAYS) {
            if (daysToSet.includes(day)) {
                nextMap[day] = shiftIdToApply;
            }
        }
        form.setValue("dayShiftByDay", nextMap, {
            shouldDirty: true,
            shouldValidate: true,
        });
        if (shiftIdToApply) {
            form.setValue("coverageShiftId", shiftIdToApply, {
                shouldDirty: true,
            });
        } else {
            form.setValue("coverageShiftId", "", {
                shouldDirty: true,
            });
        }
    }

    const assignmentStats = useMemo(() => {
        const tables = shiftFloor?.locations.flatMap(loc => loc.tables) ?? [];
        const assigned = tables.filter(
            table => table.assignedWaiterMembershipId,
        );
        const free = tables.length - assigned.length;
        const mine = assignedTableIds.length;
        return {
            total: tables.length,
            assigned: assigned.length,
            free,
            mine,
        };
    }, [shiftFloor, assignedTableIds]);

    // Default range place when floor loads / changes (must stay above early return).
    useEffect(() => {
        if (!shiftFloor?.locations?.length) return;
        const stillThere = shiftFloor.locations.some(
            l => l.id === rangeLocationId,
        );
        if (!stillThere) {
            setRangeLocationId(shiftFloor.locations[0].id);
        }
    }, [shiftFloor, rangeLocationId]);

    // Expand all places by default; keep user collapses; expand newly added places.
    useEffect(() => {
        const locs = shiftFloor?.locations ?? [];
        if (!locs.length) return;
        const ids = locs.map(l => l.id);
        setExpandedPlaceIds(prev => {
            const valid = prev.filter(id => ids.includes(id));
            if (valid.length === 0) return ids;
            const missing = ids.filter(id => !valid.includes(id));
            return missing.length ? [...valid, ...missing] : valid;
        });
    }, [shiftFloor?.locations]);

    function togglePlaceExpanded(locationId: string) {
        setExpandedPlaceIds(prev =>
            prev.includes(locationId)
                ? prev.filter(id => id !== locationId)
                : [...prev, locationId],
        );
    }

    function placeRange(locationId: string) {
        return placeRangeById[locationId] ?? { from: "1", to: "9" };
    }

    function setPlaceRange(
        locationId: string,
        patch: Partial<{ from: string; to: string }>,
    ) {
        setPlaceRangeById(prev => ({
            ...prev,
            [locationId]: {
                ...placeRange(locationId),
                ...patch,
            },
        }));
    }

    const { confirm: askConfirm, dialog: confirmDialog } = useConfirmModal();

    if (!isOpen) return null;

    async function handleToggleTable(
        tableId: string,
        ownerId?: string | null,
        ownerName?: string | null,
    ) {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || coverageShiftId
            : coverageShiftId;
        if (!effectiveShiftId) return;

        if (rosterMode && !dayShiftByDay?.[coverageDayCode]) {
            const nextMap = {
                ...(form.getValues("dayShiftByDay") || {}),
                [coverageDayCode]: effectiveShiftId,
            };
            form.setValue("dayShiftByDay", nextMap, {
                shouldDirty: true,
                shouldValidate: true,
            });
            form.setValue("coverageShiftId", effectiveShiftId, {
                shouldDirty: true,
            });
        }

        const current = rosterMode
            ? tablesForRosterDay(
                  tablesByShiftDay,
                  coverageDayCode,
                  effectiveShiftId,
              )
            : (tablesByShiftDay[effectiveShiftId]?.[coverageDayCode] ?? []);
        const ownedByOther =
            ownerId &&
            ownerId !== editingMembershipId &&
            !current.includes(tableId);
        if (ownedByOther) {
            const ok = await askConfirm({
                title: "Reassign table?",
                body: `Table is currently assigned to ${ownerName || "another waiter"} on ${coverageDayCode}. Reassign to ${nameValue?.trim() || "this waiter"}?`,
                confirmLabel: "Take table",
                cancelLabel: "Cancel",
            });
            if (!ok) return;
        }
        const next = current.includes(tableId)
            ? current.filter(id => id !== tableId)
            : [...current, tableId];

        if (rosterMode) {
            const ids = shiftIds.length > 0 ? shiftIds : [effectiveShiftId];
            const nextState = mirrorDayTablesToAllShifts(
                tablesByShiftDay,
                ids,
                coverageDayCode,
                next,
            );
            setTablesByShiftDay(nextState);
            syncAssignedTablesForm(nextState);
            return;
        }

        const nextShiftMap = {
            ...(tablesByShiftDay[effectiveShiftId] ?? {}),
            [coverageDayCode]: next,
        };
        const nextState = {
            ...tablesByShiftDay,
            [effectiveShiftId]: nextShiftMap,
        };
        setTablesByShiftDay(nextState);
        syncAssignedTablesForm(nextState);
    }

    function handleCopyDayToAllDays() {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || coverageShiftId
            : coverageShiftId;
        if (!effectiveShiftId) return;
        const current = rosterMode
            ? tablesForRosterDay(
                  tablesByShiftDay,
                  coverageDayCode,
                  effectiveShiftId,
              )
            : (tablesByShiftDay[effectiveShiftId]?.[coverageDayCode] ?? []);

        if (rosterMode) {
            const nextMap: Record<string, string> = {
                Mon: "",
                Tue: "",
                Wed: "",
                Thu: "",
                Fri: "",
                Sat: "",
                Sun: "",
            };
            for (const day of WEEKDAYS) {
                nextMap[day] = effectiveShiftId;
            }
            form.setValue("dayShiftByDay", nextMap, {
                shouldDirty: true,
                shouldValidate: true,
            });
            form.setValue("coverageShiftId", effectiveShiftId, {
                shouldDirty: true,
            });
            let nextState = tablesByShiftDay;
            const ids = shiftIds.length > 0 ? shiftIds : [effectiveShiftId];
            for (const day of WEEKDAYS) {
                nextState = mirrorDayTablesToAllShifts(
                    nextState,
                    ids,
                    day,
                    current,
                );
            }
            setTablesByShiftDay(nextState);
            syncAssignedTablesForm(nextState);
            toast.success(
                "Copied to all days",
                `${current.length} table(s) from ${coverageDayCode} copied to every day. Click Save to confirm.`,
            );
            return;
        }

        const nextShiftMap = { ...(tablesByShiftDay[effectiveShiftId] ?? {}) };
        for (const day of WEEKDAYS) {
            nextShiftMap[day] = [...current];
        }
        const nextState = {
            ...tablesByShiftDay,
            [effectiveShiftId]: nextShiftMap,
        };
        setTablesByShiftDay(nextState);
        syncAssignedTablesForm(nextState);

        toast.success(
            "Copied to all days",
            `${current.length} table(s) from ${coverageDayCode} copied to all days for this shift. Click Save to confirm.`,
        );
    }

    function handleClearDayTables() {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || coverageShiftId
            : coverageShiftId;
        if (!effectiveShiftId) return;
        if (rosterMode) {
            const ids = shiftIds.length > 0 ? shiftIds : [effectiveShiftId];
            const nextState = mirrorDayTablesToAllShifts(
                tablesByShiftDay,
                ids,
                coverageDayCode,
                [],
            );
            setTablesByShiftDay(nextState);
            syncAssignedTablesForm(nextState);
            return;
        }
        const nextShiftMap = {
            ...(tablesByShiftDay[effectiveShiftId] ?? {}),
            [coverageDayCode]: [],
        };
        const nextState = {
            ...tablesByShiftDay,
            [effectiveShiftId]: nextShiftMap,
        };
        setTablesByShiftDay(nextState);
        syncAssignedTablesForm(nextState);
    }

    /** Replace today's selection in one shot (bulk select / clear place). */
    function setDayTableIds(nextIds: string[]) {
        const effectiveShiftId = rosterMode
            ? primaryShiftId || coverageShiftId
            : coverageShiftId;
        if (!effectiveShiftId) return;

        if (rosterMode && !dayShiftByDay?.[coverageDayCode]) {
            const nextMap = {
                ...(form.getValues("dayShiftByDay") || {}),
                [coverageDayCode]: effectiveShiftId,
            };
            form.setValue("dayShiftByDay", nextMap, {
                shouldDirty: true,
                shouldValidate: true,
            });
            form.setValue("coverageShiftId", effectiveShiftId, {
                shouldDirty: true,
            });
        }

        if (rosterMode) {
            const ids = shiftIds.length > 0 ? shiftIds : [effectiveShiftId];
            const nextState = mirrorDayTablesToAllShifts(
                tablesByShiftDay,
                ids,
                coverageDayCode,
                nextIds,
            );
            setTablesByShiftDay(nextState);
            syncAssignedTablesForm(nextState);
            return;
        }

        const nextState = {
            ...tablesByShiftDay,
            [effectiveShiftId]: {
                ...(tablesByShiftDay[effectiveShiftId] ?? {}),
                [coverageDayCode]: nextIds,
            },
        };
        setTablesByShiftDay(nextState);
        syncAssignedTablesForm(nextState);
    }

    async function selectFreeTables(
        scope: "all" | { locationId: string },
        takeOthers: boolean,
    ) {
        if (!shiftFloor) return;
        const locs =
            scope === "all"
                ? shiftFloor.locations
                : shiftFloor.locations.filter(l => l.id === scope.locationId);
        const scopedIds = new Set(
            locs.flatMap(l => l.tables.map(t => t.tableId)),
        );
        const candidates = locs.flatMap(l => l.tables);
        const taken = candidates.filter(t => {
            const ownerId = t.assignedWaiterMembershipId;
            const selected = assignedTableIds.includes(t.tableId);
            return ownerId && ownerId !== editingMembershipId && !selected;
        });
        if (taken.length > 0 && !takeOthers) {
            const ok = await askConfirm({
                title: "Take assigned tables?",
                body: `${taken.length} table(s) in this place are assigned to someone else. Take them for ${nameValue?.trim() || "this waiter"}?`,
                confirmLabel: "Take them",
                cancelLabel: "Skip taken",
            });
            if (!ok) {
                const freeIds = candidates
                    .filter(t => {
                        const ownerId = t.assignedWaiterMembershipId;
                        const selected = assignedTableIds.includes(t.tableId);
                        return (
                            !ownerId ||
                            ownerId === editingMembershipId ||
                            selected
                        );
                    })
                    .map(t => t.tableId);
                const kept = assignedTableIds.filter(id => !scopedIds.has(id));
                setDayTableIds([...new Set([...kept, ...freeIds])]);
                return;
            }
        }
        const addIds = candidates.map(t => t.tableId);
        const kept = assignedTableIds.filter(id => !scopedIds.has(id));
        setDayTableIds([...new Set([...kept, ...addIds])]);
    }

    function clearTablesInLocation(locationId: string) {
        if (!shiftFloor) return;
        const loc = shiftFloor.locations.find(l => l.id === locationId);
        if (!loc) return;
        const remove = new Set(loc.tables.map(t => t.tableId));
        setDayTableIds(assignedTableIds.filter(id => !remove.has(id)));
    }

    async function selectByPositionRange(opts?: {
        locationId?: string;
        from?: string;
        to?: string;
    }) {
        if (!shiftFloor) return;
        const fromRaw = opts?.from ?? rangeFrom;
        const toRaw = opts?.to ?? rangeTo;
        const parsed = parsePositionRange(fromRaw, toRaw);
        if (!parsed) {
            toast.error(
                "Enter positions like 1 and 9 (first to ninth in the place).",
            );
            return;
        }
        const locId = opts?.locationId ?? rangeLocationId;
        const loc =
            shiftFloor.locations.find(l => l.id === locId) ??
            shiftFloor.locations[0];
        if (!loc || loc.tables.length === 0) {
            toast.error("No tables in that place.");
            return;
        }
        const slice = sliceTablesByPosition(loc.tables, parsed.from, parsed.to);
        if (slice.length === 0) {
            toast.error(
                `This place only has ${loc.tables.length} table(s). Try a smaller range.`,
            );
            return;
        }
        const scopedIds = new Set(loc.tables.map(t => t.tableId));
        const taken = slice.filter(t => {
            const ownerId = t.assignedWaiterMembershipId;
            const selected = assignedTableIds.includes(t.tableId);
            return ownerId && ownerId !== editingMembershipId && !selected;
        });
        let addIds = slice.map(t => t.tableId);
        if (taken.length > 0) {
            const ok = await askConfirm({
                title: "Take assigned tables?",
                body: `${taken.length} table(s) in this range are assigned to someone else. Take them for ${nameValue?.trim() || "this waiter"}?`,
                confirmLabel: "Take them",
                cancelLabel: "Skip taken",
            });
            if (!ok) {
                addIds = slice
                    .filter(t => {
                        const ownerId = t.assignedWaiterMembershipId;
                        const selected = assignedTableIds.includes(t.tableId);
                        return (
                            !ownerId ||
                            ownerId === editingMembershipId ||
                            selected
                        );
                    })
                    .map(t => t.tableId);
            }
        }
        // Replace this place’s selection with exactly the range (other places unchanged).
        const keptOtherPlaces = assignedTableIds.filter(
            id => !scopedIds.has(id),
        );
        setDayTableIds([...new Set([...keptOtherPlaces, ...addIds])]);
        toast.success(
            "Range selected",
            `${addIds.length} table(s) in ${loc.name} (positions ${Math.min(parsed.from, parsed.to)}–${Math.min(Math.max(parsed.from, parsed.to), loc.tables.length)}).`,
        );
    }

    function focusAndScrollToField(fieldName: string) {
        const baseField = fieldName.split(".")[0];
        requestAnimationFrame(() => {
            try {
                form.setFocus(baseField as keyof StaffFormValues);
            } catch {
                // Non-input fields (e.g. role grid, dayShiftByDay) fall back to DOM focus
            }
            const el = document.querySelector(
                `[name="${fieldName}"], [name="${baseField}"], #staff-${baseField}, #${baseField}, [data-field="${baseField}"], [aria-invalid="true"]`,
            );
            if (!el) return;
            el.scrollIntoView({
                behavior: "smooth",
                block: "center",
            });
            if (
                "focus" in el &&
                typeof (el as HTMLElement).focus === "function"
            ) {
                (el as HTMLElement).focus({ preventScroll: true });
            }
        });
    }

    async function onSubmit(values: StaffFormValues) {
        let stationCode: string | undefined = undefined;
        let preparationStationId: string | undefined = undefined;
        let apiRole = values.role;

        if (values.role.startsWith("station:")) {
            const rawId = values.role.replace("station:", "");
            const stationMatch = activeStations.find(st => st.id === rawId);
            preparationStationId = stationMatch?.id;
            stationCode = stationMatch?.code || undefined;
            apiRole = "kitchen"; // Backend maps to STATION_OPERATOR
        } else if (
            ["kitchen", "barista", "cakes", "soft_drinks"].includes(values.role)
        ) {
            const stationMatch = activeStations.find(
                st =>
                    st.code?.toLowerCase() === values.role.toLowerCase() ||
                    st.name.toLowerCase().includes(values.role.toLowerCase()),
            );
            preparationStationId = stationMatch?.id;
            stationCode =
                stationMatch?.code ||
                (values.role === "soft_drinks"
                    ? "SOFT_DRINKS"
                    : values.role.toUpperCase());
            apiRole = values.role;
        }

        setSaving(true);
        try {
            const isManagerOrOwner = [
                "manager",
                "owner",
                "store_manager",
                "fnb_manager",
                "MANAGER",
                "OWNER_ADMIN",
                "STORE_MANAGER",
                "FNB_MANAGER",
            ].includes(values.role);
            if (isManagerOrOwner) {
                const isPromotingToManager =
                    isEditMode &&
                    editingStaff?.role !== "manager" &&
                    editingStaff?.role !== "owner" &&
                    editingStaff?.role !== "store_manager" &&
                    editingStaff?.role !== "fnb_manager";
                if (
                    (!isEditMode || isPromotingToManager) &&
                    !values.password?.trim()
                ) {
                    const pwdRequiredMsg =
                        "A password is required when creating or promoting to a Manager account.";
                    form.setError("password", {
                        type: "manual",
                        message: pwdRequiredMsg,
                    });
                    focusAndScrollToField("password");
                    toast.error(pwdRequiredMsg);
                    setSaving(false);
                    return;
                }
                if (values.password?.trim()) {
                    const strongErr = validateStrongPassword(
                        values.password.trim(),
                    );
                    if (strongErr) {
                        form.setError("password", {
                            type: "manual",
                            message: strongErr,
                        });
                        focusAndScrollToField("password");
                        toast.error(strongErr);
                        setSaving(false);
                        return;
                    }
                }
            } else {
                if (!isEditMode && !(values.pin || "").trim()) {
                    const pinErr = t("pinValidationError");
                    form.setError("pin", {
                        type: "manual",
                        message: pinErr,
                    });
                    focusAndScrollToField("pin");
                    toast.error(pinErr);
                    setSaving(false);
                    return;
                }
            }

            let dayShifts = dayShiftsFromForm(values.dayShiftByDay);
            let tableCoverages: Array<{
                shiftDefinitionId: string;
                dayCode?: string;
                applyToAllDays?: boolean;
                tableIds: string[];
            }> = [];

            if (values.role === "waiter" && rosterMode) {
                if (!primaryShiftId) {
                    toast.error(
                        "No shift templates on this branch. Create at least one shift, then try again.",
                    );
                    setSaving(false);
                    return;
                }
                dayShifts = buildRosterDayShifts(
                    values.dayShiftByDay || {},
                    primaryShiftId,
                    WEEKDAYS,
                );
                tableCoverages = buildRosterTableCoverages(
                    values.dayShiftByDay || {},
                    tablesByShiftDay,
                    shiftIds,
                    WEEKDAYS,
                );
            } else if (values.role === "waiter" && usedShiftIds.length > 0) {
                for (const shiftId of usedShiftIds) {
                    const shiftDays = WEEKDAYS.filter(
                        d => values.dayShiftByDay?.[d] === shiftId,
                    );
                    const daysToProcess =
                        shiftDays.length > 0 ? shiftDays : WEEKDAYS;
                    const firstDayTables =
                        tablesByShiftDay[shiftId]?.[daysToProcess[0]] ?? [];
                    const allSame = daysToProcess.every(d => {
                        const list = tablesByShiftDay[shiftId]?.[d] ?? [];
                        return (
                            list.length === firstDayTables.length &&
                            list.every(id => firstDayTables.includes(id))
                        );
                    });

                    if (allSame) {
                        tableCoverages.push({
                            shiftDefinitionId: shiftId,
                            applyToAllDays: true,
                            tableIds: firstDayTables,
                        });
                    } else {
                        for (const day of daysToProcess) {
                            tableCoverages.push({
                                shiftDefinitionId: shiftId,
                                dayCode: day,
                                tableIds:
                                    tablesByShiftDay[shiftId]?.[day] ?? [],
                            });
                        }
                    }
                }
            }

            if (isEditMode && editingMembershipId) {
                await updateStaffApi({
                    membershipId: editingMembershipId,
                    body: {
                        name: values.name.trim(),
                        role: apiRole,
                        phone: cleanPhoneForApi(values.phone),
                        email: values.email.trim(),
                        ...(isManagerOrOwner
                            ? values.password?.trim()
                                ? { password: values.password.trim() }
                                : {}
                            : values.pin?.trim()
                              ? { pin: values.pin.trim() }
                              : {}),
                        active: values.active,
                        dayShifts,
                        stationCode,
                        preparationStationId,
                        ...(tableCoverages.length > 0
                            ? { tableCoverages }
                            : {}),
                        hireDate: values.hireDate || undefined,
                        photoId: values.photoId || null,
                        licencePlate: values.licencePlate?.trim() || undefined,
                        vehicleDesc: values.vehicleDesc?.trim() || undefined,
                    },
                }).unwrap();

                if (values.role === "waiter" && tableCoverages.length > 0) {
                    for (const coverage of tableCoverages) {
                        await setCoverage({
                            membershipId: editingMembershipId,
                            shiftDefinitionId: coverage.shiftDefinitionId,
                            dayCode: coverage.dayCode,
                            applyToAllDays: coverage.applyToAllDays,
                            tableIds: coverage.tableIds,
                        }).unwrap();
                    }
                }
                toast.success(t("toastStaffUpdated"), values.name.trim());
                dispatch(closeAddEditStaff());
            } else {
                const isCentralRole =
                    apiRole === "store_manager" ||
                    apiRole === "driver" ||
                    (apiRole === "purchaser" &&
                        sessionRoleCode === "OWNER_ADMIN" &&
                        hasMainWarehouse);
                const targetBranchId =
                    !isCentralRole && typeof window !== "undefined"
                        ? sessionStorage.getItem(
                              "fanaye.staffTargetBranchId",
                          ) || undefined
                        : undefined;
                const created = await createStaff({
                    name: values.name.trim(),
                    role: apiRole,
                    phone: cleanPhoneForApi(values.phone),
                    email: values.email.trim(),
                    ...(isManagerOrOwner
                        ? { password: values.password?.trim() }
                        : { pin: (values.pin || "").trim() }),
                    active: values.active,
                    dayShifts,
                    stationCode,
                    preparationStationId,
                    ...(tableCoverages.length > 0 ? { tableCoverages } : {}),
                    ...(targetBranchId ? { branchId: targetBranchId } : {}),
                    ...(values.hireDate ? { hireDate: values.hireDate } : {}),
                    ...(values.photoId ? { photoId: values.photoId } : {}),
                    licencePlate: values.licencePlate?.trim() || undefined,
                    vehicleDesc: values.vehicleDesc?.trim() || undefined,
                }).unwrap();
                if (typeof window !== "undefined") {
                    sessionStorage.removeItem("fanaye.staffTargetBranchId");
                }
                if (
                    values.role === "waiter" &&
                    created?.data?.id &&
                    tableCoverages.length > 0
                ) {
                    for (const coverage of tableCoverages) {
                        await setCoverage({
                            membershipId: created.data.id,
                            shiftDefinitionId: coverage.shiftDefinitionId,
                            dayCode: coverage.dayCode,
                            applyToAllDays: coverage.applyToAllDays,
                            tableIds: coverage.tableIds,
                        }).unwrap();
                    }
                }
                toast.success(t("toastStaffRegistered"), values.name.trim());
                dispatch(closeAddEditStaff());
            }
        } catch (err) {
            const errData =
                err && typeof err === "object"
                    ? (
                          err as {
                              data?: {
                                  message?: string | string[];
                                  errors?: Record<string, string>;
                              };
                          }
                      ).data
                    : undefined;
            const fieldErrors = errData?.errors;
            const knownFields: Array<keyof StaffFormValues> = [
                "name",
                "phone",
                "password",
                "pin",
                "email",
                "role",
                "licencePlate",
            ];
            let focusedServerField = false;
            if (fieldErrors && typeof fieldErrors === "object") {
                for (const key of knownFields) {
                    const msg = fieldErrors[key];
                    if (typeof msg === "string" && msg.trim()) {
                        form.setError(key, { type: "server", message: msg });
                        if (!focusedServerField) {
                            focusAndScrollToField(key);
                            focusedServerField = true;
                        }
                    }
                }
            }
            if (!focusedServerField && errData?.message) {
                const rawText = Array.isArray(errData.message)
                    ? errData.message.join(" ")
                    : String(errData.message);
                const lower = rawText.toLowerCase();
                const matchedField: keyof StaffFormValues | null =
                    lower.includes("email")
                        ? "email"
                        : lower.includes("password")
                          ? "password"
                          : lower.includes("pin")
                            ? "pin"
                            : lower.includes("phone")
                              ? "phone"
                              : lower.includes("licence") ||
                                  lower.includes("plate")
                                ? "licencePlate"
                                : lower.includes("name")
                                  ? "name"
                                  : null;
                if (matchedField) {
                    form.setError(matchedField, {
                        type: "server",
                        message: rawText,
                    });
                    focusAndScrollToField(matchedField);
                }
            }
            toast.fromUnknown(
                err,
                isEditMode ? t("toastUpdateError") : t("toastRegisterError"),
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        if (!editingStaff || !editingMembershipId) {
            toast.error(t("toastNotOnServer"));
            return;
        }
        setSaving(true);
        try {
            await deleteStaffApi(editingMembershipId).unwrap();
            toast.success(t("toastStaffDeleted"), editingStaff.name);
            setConfirmDeleteOpen(false);
            dispatch(closeAddEditStaff());
        } catch (err) {
            toast.fromUnknown(err, t("toastStaffDeleteError"));
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
            <div
                className="fixed inset-0"
                onClick={() => dispatch(closeAddEditStaff())}
            />

            <aside className="relative z-10 flex h-full w-full max-w-2xl lg:max-w-3xl flex-col overflow-hidden border-l border-hairline bg-white shadow-2xl dark:bg-card">
                <div className="flex shrink-0 items-center justify-between border-b border-hairline px-6 py-4">
                    <div className="flex items-center gap-3">
                        <div className="flex size-10 items-center justify-center rounded-full bg-muted text-foreground">
                            <User className="size-5" />
                        </div>
                        <div>
                            <h2 className="text-[17px] font-semibold text-foreground">
                                {isEditMode ? t("editTitle") : t("addTitle")}
                            </h2>
                            <p className="text-[13px] text-slate-gray">
                                {isEditMode
                                    ? t("editSubtitle", {
                                          name: editingStaff?.name ?? "",
                                      })
                                    : t("addSubtitle")}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={() => dispatch(closeAddEditStaff())}
                        className="flex size-8 items-center justify-center rounded-full text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <Form {...form}>
                    <form
                        id="staff-form"
                        onSubmit={form.handleSubmit(
                            values => void onSubmit(values),
                            errors => {
                                const firstErr = extractFirstFormError(
                                    errors as Record<string, unknown>,
                                );
                                if (firstErr) {
                                    focusAndScrollToField(firstErr.field);
                                    toast.error(
                                        firstErr.message ||
                                            (isAmharic
                                                ? "እባክዎ የተሳሳቱ መረጃዎችን አስተካክለው እንደገና ይሞክሩ።"
                                                : "Please correct the highlighted fields before saving."),
                                    );
                                }
                            },
                        )}
                        className="app-scroll flex-1 space-y-6 overflow-y-auto p-6 text-[14px]"
                    >
                        <StaffPersonalSection
                            {...({
                                t,
                                isAmharic,
                                photoPreviewUrl,
                                nameValue,
                                uploadingPhoto,
                                handlePhotoFileChange,
                                form,
                                setPhotoPreviewUrl,
                                role,
                                isEditMode,
                                editingStaff,
                                showPassword,
                                showPin,
                                setShowPassword,
                                setShowPin,
                                allRoles,
                            } as StaffPersonalSectionProps)}
                        />

                        {role ? (
                            <div
                                id="staff-dayShiftByDay"
                                data-field="dayShiftByDay"
                                tabIndex={-1}
                                className={cn(
                                    "space-y-4 rounded-2xl border p-4 transition-colors outline-none",
                                    form.formState.errors.dayShiftByDay
                                        ? "border-red-500/60 bg-red-500/5 dark:bg-red-950/10 shadow-xs"
                                        : "border-hairline/80 bg-surface-ivory/40 dark:bg-card/40",
                                )}
                            >
                                {form.formState.errors.dayShiftByDay ? (
                                    <div className="flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-[12px] font-medium text-red-600 dark:text-red-400">
                                        <AlertTriangle className="size-4 shrink-0" />
                                        <span>
                                            {String(
                                                form.formState.errors
                                                    .dayShiftByDay.message ||
                                                    "Please assign at least one day and shift window.",
                                            )}
                                        </span>
                                    </div>
                                ) : null}

                                <StaffScheduleSection
                                    {...({
                                        role,
                                        rosterMode,
                                        t,
                                        tCommon,
                                        isAmharic,
                                        shifts,
                                        showNewShift,
                                        setShowNewShift,
                                        morningShift,
                                        eveningShift,
                                        handleApplyPreset,
                                        shiftForm,
                                        onCreateShift,
                                        creatingShift,
                                        coverageDayCode,
                                        dayIsOn,
                                        dayShiftByDay,
                                        handleSelectDay,
                                        primaryShiftId,
                                        tablesForRosterDay,
                                        tablesByShiftDay,
                                        handleSetDayOff,
                                        handleEnableRosterDay,
                                        handleSelectShiftForDay,
                                        scheduledWorkingDaysCount,
                                    } as StaffScheduleSectionProps)}
                                />
                                {role === "waiter" ? (
                                    <StaffWaiterCoveragePanel
                                        {...({
                                            dayIsOn,
                                            coverageDayCode,
                                            rosterMode,
                                            handleEnableRosterDay,
                                            primaryShiftId,
                                            selectedShift,
                                            handleCopyDayToAllDays,
                                            selectFreeTables,
                                            handleClearDayTables,
                                            shiftFloor,
                                            t,
                                            assignmentStats,
                                            assignedTableIds,
                                            nameValue,
                                            setExpandedPlaceIds,
                                            rangeLocationId,
                                            setRangeLocationId,
                                            rangeFrom,
                                            setRangeFrom,
                                            rangeTo,
                                            setRangeTo,
                                            selectByPositionRange,
                                            floorError,
                                            expandedPlaceIds,
                                            togglePlaceExpanded,
                                            clearTablesInLocation,
                                            placeRange,
                                            setPlaceRange,
                                            editingMembershipId,
                                            handleToggleTable,
                                            isAmharic,
                                        } as StaffWaiterCoveragePanelProps)}
                                    />
                                ) : null}
                            </div>
                        ) : null}

                        <div className="space-y-4 pt-2">
                            <h3 className="text-[12px] font-semibold tracking-wider text-slate-gray uppercase">
                                {t("accountActive")}
                            </h3>

                            <Controller
                                control={form.control}
                                name="active"
                                render={({ field }) => (
                                    <div className="flex items-center justify-between rounded-[14px] border border-hairline bg-surface-ivory/40 p-4">
                                        <div>
                                            <p className="text-[14px] font-medium">
                                                {t("accountActive")}
                                            </p>
                                            <p className="text-[12px] text-slate-gray">
                                                {t("accountActiveDesc")}
                                            </p>
                                        </div>
                                        <button
                                            id="staff-active"
                                            name={field.name}
                                            ref={field.ref}
                                            type="button"
                                            onClick={() =>
                                                field.onChange(!field.value)
                                            }
                                            className={cn(
                                                "relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer",
                                                field.value
                                                    ? "bg-emerald-600"
                                                    : "bg-zinc-300 dark:bg-zinc-700",
                                            )}
                                        >
                                            <span
                                                className={cn(
                                                    "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-sm transition",
                                                    field.value
                                                        ? "translate-x-5"
                                                        : "translate-x-0",
                                                )}
                                            />
                                        </button>
                                    </div>
                                )}
                            />
                        </div>
                    </form>
                </Form>

                <div className="flex shrink-0 items-center justify-between border-t border-hairline bg-white p-4 dark:bg-card">
                    {isEditMode ? (
                        <button
                            type="button"
                            onClick={() => setConfirmDeleteOpen(true)}
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        >
                            <Trash2 className="size-4" />
                            {t("remove")}
                        </button>
                    ) : (
                        <div />
                    )}
                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => dispatch(closeAddEditStaff())}
                            className="rounded-full text-[13px]"
                        >
                            {tCommon("cancel")}
                        </Button>
                        <Button
                            type="submit"
                            form="staff-form"
                            disabled={saving || form.formState.isSubmitting}
                            className="rounded-full px-5 text-[13px] font-semibold"
                        >
                            {saving
                                ? t("saving")
                                : isEditMode
                                  ? t("saveChanges")
                                  : t("registerStaff")}
                        </Button>
                    </div>
                </div>
            </aside>

            {/* REMOVE / DELETE CONFIRMATION MODAL */}
            {confirmDeleteOpen && editingStaff && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 animate-in fade-in">
                    <div
                        className="fixed inset-0"
                        onClick={() => !saving && setConfirmDeleteOpen(false)}
                    />
                    <div className="relative z-10 w-full max-w-sm rounded-[20px] border border-hairline bg-white dark:bg-card p-6 shadow-2xl animate-in zoom-in-95">
                        <div className="flex items-start gap-3 mb-4">
                            <div className="size-10 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                                <Trash2 className="size-5" />
                            </div>
                            <div className="flex-1">
                                <h3 className="font-bold text-[16px] text-foreground">
                                    {t("deleteStaffTitle")}
                                </h3>
                                <p className="text-[12px] text-slate-gray mt-0.5">
                                    {editingStaff.name}
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={saving}
                                onClick={() => setConfirmDeleteOpen(false)}
                                className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <p className="text-[13px] text-slate-gray leading-relaxed mb-6">
                            {t("deleteStaffConfirmMsg", {
                                name: editingStaff.name,
                            })}
                        </p>

                        <div className="flex items-center justify-end gap-2.5">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={saving}
                                onClick={() => setConfirmDeleteOpen(false)}
                                className="h-9 rounded-xl text-[13px]"
                            >
                                {tCommon("cancel")}
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                disabled={saving}
                                onClick={() => void handleDelete()}
                                className="h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold gap-1.5 shadow-sm"
                            >
                                {saving ? (
                                    <>
                                        <RestorchSpinner className="size-3.5 " />
                                        <span>{t("deleting")}</span>
                                    </>
                                ) : (
                                    <>
                                        <Trash2 className="size-3.5" />
                                        <span>{t("deleteStaffButton")}</span>
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
            {confirmDialog}
        </div>
    );
}
