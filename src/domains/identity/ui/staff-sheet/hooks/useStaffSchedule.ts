import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { mirrorDayTablesToAllShifts } from "@/domains/identity/domain/rosterCoverage";
import { useCreateShiftDefinitionMutation } from "@/context/services/staffApi";
import { toast } from "@/lib/toast";
import {
    buildShiftDefinitionSchema,
    type ShiftDefinitionFormValues,
} from "@/lib/validators/floor";
import { WEEKDAYS } from "../helpers";
import type { useStaffForm } from "./useStaffForm";

export function useStaffSchedule({
    t,
    shifts,
    shiftIds,
    primaryShiftId,
    rosterMode,
    form,
    dayShiftByDay,
    coverageShiftId,
    coverageDayCode,
    setCoverageDayCode,
    tablesByShiftDay,
    setTablesByShiftDay,
    syncAssignedTablesForm,
}: ReturnType<typeof useStaffForm>) {
    const tValidation = useTranslations("validation");
    const [createShift, { isLoading: creatingShift }] =
        useCreateShiftDefinitionMutation();
    const [showNewShift, setShowNewShift] = useState(false);
    const shiftResolver = useMemo(
        () => zodResolver(buildShiftDefinitionSchema(tValidation)),
        [tValidation],
    );
    const shiftForm = useForm<ShiftDefinitionFormValues>({
        resolver: shiftResolver,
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

    return {
        selectedShift,
        morningShift,
        eveningShift,
        scheduledWorkingDaysCount,
        showNewShift,
        setShowNewShift,
        shiftForm,
        onCreateShift,
        creatingShift,
        handleSelectDay,
        handleSelectShiftForDay,
        handleEnableRosterDay,
        handleSetDayOff,
        handleApplyPreset,
    };
}
