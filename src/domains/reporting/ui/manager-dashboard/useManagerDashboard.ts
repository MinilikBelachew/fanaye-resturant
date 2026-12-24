"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useListAuditEventsQuery } from "@/context/services/auditApi";
import { useFloorTablesQuery } from "@/context/services/floorApi";
import {
    type ManagerDashboardPeriod,
    useGetManagerDashboardQuery,
} from "@/context/services/managerDashboardApi";
import {
    usePollingOptions,
    useRealtimePollMs,
} from "@/domains/notifications/application/useRealtimePollMs";
import {
    buildManagerStatusItems,
    type ManagerTranslateFn,
} from "./actNowBuilders";
import {
    POLL_AUDIT_FALLBACK,
    POLL_DASH_FALLBACK,
    type ManagerHoverTooltipPayload,
    type ManagerHoverTooltipState,
    type ManagerInspectItem,
} from "./managerDashboardTypes";

export function useManagerDashboard() {
    const tManager = useTranslations("manager");
    const tNav = useTranslations("appNav");
    const tRoles = useTranslations("roles");
    const tTopBar = useTranslations("topbar");

    const [period, setPeriod] = useState<ManagerDashboardPeriod>("today");
    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [customPickerOpen, setCustomPickerOpen] = useState(false);
    const [inspectItem, setInspectItem] = useState<ManagerInspectItem | null>(
        null,
    );
    const [hoverTooltip, setHoverTooltip] =
        useState<ManagerHoverTooltipState | null>(null);

    const queryArg = useMemo(() => {
        if (period === "custom") {
            if (!fromDate || !toDate) return { period: "today" as const };
            return { period, fromDate, toDate };
        }
        return { period };
    }, [period, fromDate, toDate]);

    const dashPoll = useRealtimePollMs(POLL_DASH_FALLBACK);
    const auditPoll = useRealtimePollMs(POLL_AUDIT_FALLBACK);
    const { data, isLoading, isFetching, error } = useGetManagerDashboardQuery(
        queryArg,
        { pollingInterval: dashPoll },
    );
    const { data: audit } = useListAuditEventsQuery(
        { page: 1, limit: 8 },
        { pollingInterval: auditPoll },
    );
    const polling = usePollingOptions("live");
    const { data: floor } = useFloorTablesQuery(undefined, polling);

    const dash = data?.data;
    const kpis = dash?.kpis;
    const isToday = (dash?.period ?? period) === "today";

    const periodLabel = (id: ManagerDashboardPeriod) => {
        if (id === "today") return tManager("periodToday");
        if (id === "week") return tManager("periodWeek");
        if (id === "month") return tManager("periodMonth");
        if (id === "quarter") return tManager("periodQuarter");
        if (id === "year") return tManager("periodYear");
        return tManager("periodCustom");
    };

    const collectionsTrend =
        kpis?.collectionsTrend ?? kpis?.dailyRevenueTrend ?? "0%";
    const collectionsTrendLabel =
        kpis?.collectionsTrendLabel ??
        (isToday
            ? tManager("vsCollectedYesterday")
            : tManager("vsPriorPeriod"));

    const translateManager = tManager as unknown as ManagerTranslateFn;
    const statusItems = buildManagerStatusItems(dash, translateManager);
    const hasLivePressure = statusItems.some(item => item.tone === "warn");

    function showTooltipAtElement(
        payload: ManagerHoverTooltipPayload,
        element: HTMLElement,
    ) {
        const rect = element.getBoundingClientRect();
        setHoverTooltip({
            ...payload,
            x: rect.left,
            y: rect.bottom + 6,
        });
    }

    function clearTooltip() {
        setHoverTooltip(null);
    }

    function handleSelectPeriod(id: ManagerDashboardPeriod) {
        if (id !== "custom") {
            setPeriod(id);
            setFromDate("");
            setToDate("");
            setCustomPickerOpen(false);
        } else {
            setPeriod("custom");
            setCustomPickerOpen(open => (period === "custom" ? !open : true));
        }
    }

    function handleApplyCustomRange({
        from,
        to,
    }: {
        from: string;
        to: string;
    }) {
        setFromDate(from);
        setToDate(to);
        setPeriod("custom");
        setCustomPickerOpen(false);
    }

    function handleClearCustomRange() {
        setFromDate("");
        setToDate("");
        setPeriod("today");
        setCustomPickerOpen(false);
    }

    return {
        tManager,
        translateManager,
        tNav,
        tRoles,
        tTopBar,
        period,
        fromDate,
        toDate,
        customPickerOpen,
        setCustomPickerOpen,
        inspectItem,
        setInspectItem,
        hoverTooltip,
        showTooltipAtElement,
        clearTooltip,
        dataLoading: isLoading,
        isFetching,
        error,
        dash,
        kpis,
        audit,
        floor,
        isToday,
        periodLabel,
        collectionsTrend,
        collectionsTrendLabel,
        statusItems,
        hasLivePressure,
        handleSelectPeriod,
        handleApplyCustomRange,
        handleClearCustomRange,
    };
}
