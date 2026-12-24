"use client";

import { useCallback, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useAppSelector } from "@/context/hooks";
import { useGetButcheryCashSummaryQuery } from "@/context/services/butcheryApi";
import {
    useFbReportQuery,
    useManagerReportsQuery,
    type ReportsPeriod,
} from "@/context/services/managerReportsApi";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { usePathname, useRouter } from "@/i18n/navigation";
import { SECTIONS, VALID_PERIODS, type ReportTab } from "./ReportStatGrid";

export function useManagerReports() {
    const t = useTranslations("managerReports");
    const tCommon = useTranslations("common");
    const router = useRouter();
    const pathname = usePathname();
    const basePath = pathname.startsWith("/owner/") ? "/owner" : "/manager";
    const searchParams = useSearchParams();

    const [datePickerOpen, setDatePickerOpen] = useState(false);

    const sectionParam = searchParams.get("section");
    const periodParam = searchParams.get("period");
    const fromParam = searchParams.get("from");
    const toParam = searchParams.get("to");

    const { data: chefSettings } = useGetChefSettingsQuery();
    const chefEnabled = chefSettings?.chefAssignmentEnabled ?? false;
    const currentStaff = useAppSelector(selectCurrentStaff);
    const isFnbManager = currentStaff?.role === "fnb_manager";
    const visibleSections = useMemo(
        () =>
            isFnbManager
                ? SECTIONS.filter(
                      s =>
                          s.id !== "cash" &&
                          s.id !== "custody" &&
                          s.id !== "waiters",
                  )
                : SECTIONS,
        [isFnbManager],
    );

    const section: ReportTab =
        sectionParam === "chefs" && chefEnabled
            ? "chefs"
            : visibleSections.some(s => s.id === sectionParam)
              ? (sectionParam as ReportTab)
              : isFnbManager
                ? "fb"
                : "waiters";

    const period: ReportsPeriod =
        periodParam && VALID_PERIODS.includes(periodParam as ReportsPeriod)
            ? (periodParam as ReportsPeriod)
            : "day";

    const fromDate = fromParam ?? "";
    const toDate = toParam ?? "";
    const isCustomRange = Boolean(fromDate && toDate);

    const updateUrl = useCallback(
        (updates: {
            section?: ReportTab;
            period?: ReportsPeriod;
            from?: string;
            to?: string;
        }) => {
            const params = new URLSearchParams(searchParams.toString());
            if (updates.section !== undefined) {
                if (updates.section === "waiters") params.delete("section");
                else params.set("section", updates.section);
            }
            if (updates.period !== undefined) {
                if (updates.period === "day") params.delete("period");
                else params.set("period", updates.period);
                if (updates.from === undefined) params.delete("from");
                if (updates.to === undefined) params.delete("to");
            }
            if (updates.from !== undefined) {
                if (updates.from) params.set("from", updates.from);
                else params.delete("from");
            }
            if (updates.to !== undefined) {
                if (updates.to) params.set("to", updates.to);
                else params.delete("to");
            }
            const qs = params.toString();
            router.replace(`${pathname}${qs ? `?${qs}` : ""}`, {
                scroll: false,
            });
        },
        [pathname, router, searchParams],
    );

    const { data, isLoading, isError, isFetching, refetch } =
        useManagerReportsQuery(
            {
                period,
                section:
                    section === "chefs"
                        ? "waiters"
                        : section === "custody"
                          ? "cash"
                          : section,
                ...(isCustomRange ? { from: fromDate, to: toDate } : {}),
            },
            { skip: section === "fb" || section === "chefs" },
        );

    const {
        data: fbData,
        isLoading: isFbLoading,
        isError: isFbError,
        isFetching: isFbFetching,
        refetch: refetchFb,
    } = useFbReportQuery(
        {
            period,
            ...(isCustomRange ? { from: fromDate, to: toDate } : {}),
        },
        { skip: section !== "fb" },
    );

    const activeLoading = section === "fb" ? isFbLoading : isLoading;
    const activeFetching = section === "fb" ? isFbFetching : isFetching;
    const activeError = section === "fb" ? isFbError : isError;

    const { data: butcheryCashRes, refetch: refreshCash } =
        useGetButcheryCashSummaryQuery(
            isCustomRange ? { from: fromDate, to: toDate } : undefined,
            { skip: isFnbManager },
        );
    const pendingButcheryCash =
        butcheryCashRes?.data?.enabled &&
        (butcheryCashRes.data.drawer.pendingHandoverTotal ?? 0) > 0.01
            ? butcheryCashRes.data.drawer.pendingHandoverTotal
            : 0;

    const handleRefresh = () => {
        if (!isFnbManager) void refreshCash();
        if (section === "fb") refetchFb();
        else refetch();
    };

    const report = data?.data;
    const periods: Array<{ id: ReportsPeriod; label: string }> = [
        { id: "day", label: t("periodDay") },
        { id: "week", label: t("periodWeek") },
        { id: "month", label: t("periodMonth") },
    ];

    const sectionMeta = useMemo(
        () =>
            visibleSections.find(s => s.id === section) ??
            visibleSections[0] ??
            SECTIONS[0],
        [section, visibleSections],
    );

    return {
        t,
        tCommon,
        basePath,
        datePickerOpen,
        setDatePickerOpen,
        chefEnabled,
        visibleSections,
        section,
        sectionMeta,
        period,
        periods,
        fromDate,
        toDate,
        isCustomRange,
        rangeLabel: isCustomRange ? `${fromDate} → ${toDate}` : null,
        updateUrl,
        report,
        fbData,
        isFbLoading,
        isFbError,
        refetchFb,
        activeLoading,
        activeFetching,
        activeError,
        pendingButcheryCash,
        handleRefresh,
    };
}
