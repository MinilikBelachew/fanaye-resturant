import { useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
    type CalendarMode,
    formatDayCellLabel,
    formatWeekHeaderRange,
    getSavedCalendarMode,
} from "@/lib/ethiopian-calendar";
import { useAppDispatch } from "@/context/hooks";
import {
    type AdminStaffQueryArg,
    useAdminStaffQuery,
} from "@/context/services/staffApi";
import { useShiftDefinitionsQuery } from "@/context/services/shiftsApi";
import { useListBranchesQuery } from "@/context/services/branchesApi";
import { DAY_KEYS } from "./scheduleDisplay";

export function useScheduleMatrix(multiBranch: boolean) {
    const locale = useLocale();
    const isAmharic = locale.startsWith("am");
    const t = useTranslations("staffSchedule");
    const dispatch = useAppDispatch();
    const [calendarMode, setCalendarMode] = useState<CalendarMode>(
        getSavedCalendarMode(),
    );
    const [weekOffset, setWeekOffset] = useState(0);

    useEffect(() => {
        const handler = (e: Event) => {
            const detail = (e as CustomEvent<CalendarMode>).detail;
            if (detail === "ETHIOPIAN" || detail === "GREGORIAN") {
                setCalendarMode(detail);
            }
        };
        window.addEventListener("calendar_mode_changed", handler);
        return () =>
            window.removeEventListener("calendar_mode_changed", handler);
    }, []);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<
        "ALL" | "CASHIER" | "WAITER" | "STATION_OPERATOR" | "MANAGER"
    >("ALL");
    const [shiftFilter, setShiftFilter] = useState<string>("ALL");
    const [branchFilter, setBranchFilter] = useState<"all" | string>(
        multiBranch ? "all" : "session",
    );

    const { data: branchesData } = useListBranchesQuery(
        multiBranch ? { activeOnly: true } : undefined,
        { skip: !multiBranch },
    );
    const branches = branchesData?.data ?? [];

    const staffQueryArg = useMemo((): AdminStaffQueryArg => {
        if (!multiBranch) return {};
        if (branchFilter === "all") return { scope: "all" };
        return { branchId: branchFilter };
    }, [multiBranch, branchFilter]);

    const { data: staffData, isLoading: staffLoading } =
        useAdminStaffQuery(staffQueryArg);
    const { data: shiftsData } = useShiftDefinitionsQuery();

    const staffMembers = useMemo(
        () => staffData?.data ?? [],
        [staffData?.data],
    );
    const shiftDefs = useMemo(() => shiftsData?.data ?? [], [shiftsData?.data]);

    // Calculate Week Days
    const weekDays = useMemo(() => {
        const now = new Date();
        // find Monday of current week
        const currentDayIndex = (now.getDay() + 6) % 7; // Mon=0, Sun=6
        const monday = new Date(now);
        monday.setDate(now.getDate() - currentDayIndex + weekOffset * 7);

        return DAY_KEYS.map((dayObj, i) => {
            const date = new Date(monday);
            date.setDate(monday.getDate() + i);

            const isToday =
                date.getFullYear() === now.getFullYear() &&
                date.getMonth() === now.getMonth() &&
                date.getDate() === now.getDate();

            const cellLabel = formatDayCellLabel(date, calendarMode, isAmharic);

            return {
                ...dayObj,
                fullDate: date,
                dayTitle: cellLabel.dayTitle,
                dateLabel: cellLabel.dateNum,
                isToday,
            };
        });
    }, [weekOffset, calendarMode, isAmharic]);

    const weekLabel = useMemo(() => {
        if (weekDays.length === 0) return "";
        const start = weekDays[0].fullDate;
        const end = weekDays[6].fullDate;
        return formatWeekHeaderRange(start, end, calendarMode, isAmharic);
    }, [weekDays, calendarMode, isAmharic]);

    // Filtered Staff
    const filteredStaff = useMemo(() => {
        return staffMembers.filter(m => {
            if (roleFilter !== "ALL") {
                if (roleFilter === "MANAGER") {
                    if (
                        !["MANAGER", "OWNER_ADMIN", "STORE_MANAGER"].includes(
                            m.roleCode,
                        )
                    )
                        return false;
                } else if (m.roleCode !== roleFilter) {
                    return false;
                }
            }
            if (shiftFilter !== "ALL") {
                const hasShift = m.shiftCoverages.some(
                    sc => sc.shiftDefinitionId === shiftFilter,
                );
                if (!hasShift) return false;
            }
            if (search.trim()) {
                const q = search.toLowerCase();
                const matchName = m.name.toLowerCase().includes(q);
                const matchPhone = m.phone?.toLowerCase().includes(q) ?? false;
                const matchEmail = m.email?.toLowerCase().includes(q) ?? false;
                if (!matchName && !matchPhone && !matchEmail) return false;
            }
            return true;
        });
    }, [staffMembers, roleFilter, shiftFilter, search]);

    // Shift Coverage Analytics
    const analytics = useMemo(() => {
        const cashiers = staffMembers.filter(m => m.roleCode === "CASHIER");
        const waiters = staffMembers.filter(m => m.roleCode === "WAITER");
        const kitchen = staffMembers.filter(
            m => m.roleCode === "STATION_OPERATOR",
        );
        const managers = staffMembers.filter(
            m =>
                m.roleCode === "MANAGER" ||
                m.roleCode === "OWNER_ADMIN" ||
                m.roleCode === "STORE_MANAGER",
        );

        // Shifts that have at least one cashier
        const cashierShifts = new Set(
            cashiers.flatMap(c =>
                c.shiftCoverages.map(sc => sc.shiftName.toLowerCase()),
            ),
        );
        const morningCashier = Array.from(cashierShifts).some(s =>
            s.includes("morning"),
        );
        const afternoonCashier = Array.from(cashierShifts).some(s =>
            s.includes("afternoon"),
        );
        const nightCashier = Array.from(cashierShifts).some(
            s => s.includes("night") || s.includes("late"),
        );

        let coveredCount = 0;
        if (morningCashier) coveredCount++;
        if (afternoonCashier) coveredCount++;
        if (nightCashier) coveredCount++;

        return {
            totalStaff: staffMembers.length,
            cashiersCount: cashiers.length,
            waitersCount: waiters.length,
            kitchenCount: kitchen.length,
            managersCount: managers.length,
            morningCashier,
            afternoonCashier,
            nightCashier,
            coveredCashierRotations: coveredCount,
        };
    }, [staffMembers]);
    return {
        isAmharic,
        t,
        dispatch,
        calendarMode,
        setCalendarMode,
        weekOffset,
        setWeekOffset,
        search,
        setSearch,
        roleFilter,
        setRoleFilter,
        shiftFilter,
        setShiftFilter,
        branchFilter,
        setBranchFilter,
        branches,
        staffLoading,
        staffMembers,
        shiftDefs,
        weekDays,
        weekLabel,
        filteredStaff,
        analytics,
    };
}
export type ScheduleMatrix = ReturnType<typeof useScheduleMatrix>;
