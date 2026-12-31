import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { tablesForRosterDay } from "@/domains/identity/domain/rosterCoverage";
import { useAdminShiftFloorQuery } from "@/context/services/staffApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import {
    buildStaffFormSchema,
    staffFormDefaults,
    type StaffFormValues,
} from "@/lib/validators/staff";
import { isUuid, WEEKDAYS, localWeekdayCode } from "../helpers";
import { useStaffRoles } from "./useStaffRoles";
import { useStaffPhoto } from "./useStaffPhoto";

export function useStaffForm() {
    const tValidation = useTranslations("validation");
    const context = useStaffRoles();
    const {
        isOpen,
        editingStaff,
        isEditMode,
        staffData,
        shifts,
        primaryShiftId,
        rosterMode,
        activeStations,
    } = context;
    const resolver = useMemo(
        () => zodResolver(buildStaffFormSchema(tValidation)),
        [tValidation],
    );
    const form = useForm<StaffFormValues>({
        resolver,
        defaultValues: staffFormDefaults,
        mode: "onSubmit",
    });

    const role = form.watch("role");
    const dayShiftByDay = form.watch("dayShiftByDay");
    const coverageShiftId = form.watch("coverageShiftId") || "";
    const nameValue = form.watch("name");
    // Daily table roster is waiter-only. Cashiers and other clock-in roles
    // keep per-day shift windows even when the branch uses roster mode.
    const waiterRosterMode = rosterMode && role === "waiter";

    const [coverageDayCode, setCoverageDayCode] = useState<string>("Mon");
    const [tablesByShiftDay, setTablesByShiftDay] = useState<
        Record<string, Record<string, string[]>>
    >({});
    const photo = useStaffPhoto(form);
    const { setPhotoPreviewUrl } = photo;
    const usedShiftIds = useMemo(() => {
        return [
            ...new Set(
                WEEKDAYS.map(day => dayShiftByDay?.[day] || "").filter(Boolean),
            ),
        ];
    }, [dayShiftByDay]);

    const floorShiftId = waiterRosterMode
        ? primaryShiftId || coverageShiftId
        : coverageShiftId;

    const assignedTableIds = useMemo(() => {
        if (waiterRosterMode) {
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
        waiterRosterMode,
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
    const { isDirty } = form.formState;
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
        if (lastInitKeyRef.current?.startsWith(prefix) && isDirty) {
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

            if (selectedRole === "waiter" && rosterMode && shifts[0]?.id) {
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
        isDirty,
        setPhotoPreviewUrl,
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
        if (waiterRosterMode) {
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
        waiterRosterMode,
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

    return {
        ...context,
        ...photo,
        form,
        role,
        dayShiftByDay,
        coverageShiftId,
        nameValue,
        coverageDayCode,
        setCoverageDayCode,
        tablesByShiftDay,
        setTablesByShiftDay,
        usedShiftIds,
        floorShiftId,
        assignedTableIds,
        shiftFloor,
        floorError,
        dayIsOn,
        editingMembershipId,
        syncAssignedTablesForm,
        rosterMode: waiterRosterMode,
    };
}
