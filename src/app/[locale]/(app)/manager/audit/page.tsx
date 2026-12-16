"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
    Activity,
    Check,
    Clock,
    Copy,
    FileText,
    QrCode,
    Receipt,
    RefreshCw,
    Shield,
    UtensilsCrossed,
} from "lucide-react";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import DataTable, {
    type DataTableColumn,
    type DataTablePagination,
} from "@/components/custom/organisms/DataTable";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    useListAuditEventsQuery,
    type AuditCategory,
    type AuditEventRow,
} from "@/context/services/auditApi";
import { usePathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { toast } from "sonner";

type CategoryFilter = "all" | AuditCategory;
type DateFilter = "all" | "today" | "yesterday" | "7days";

const CATEGORY_TABS = [
    { id: "all", labelKey: "categories.all" },
    { id: "orders", labelKey: "categories.orders" },
    { id: "fulfillment", labelKey: "categories.fulfillment" },
    { id: "payments", labelKey: "categories.payments" },
    { id: "system", labelKey: "categories.system" },
] as const satisfies ReadonlyArray<{
    id: CategoryFilter;
    labelKey: string;
}>;

const DATE_PRESETS = [
    { id: "today", labelKey: "datePresets.today" },
    { id: "yesterday", labelKey: "datePresets.yesterday" },
    { id: "7days", labelKey: "datePresets.7days" },
    { id: "all", labelKey: "datePresets.all" },
] as const satisfies ReadonlyArray<{
    id: DateFilter;
    labelKey: string;
}>;

const PAGE_SIZE_OPTIONS = [25, 50, 100] as const;

export default function ManagerAuditPage() {
    return (
        <Suspense
            fallback={
                <DashboardFrame>
                    <div className="flex items-center justify-center py-20 text-slate-gray">
                        <Activity className="size-5 animate-pulse" />
                    </div>
                </DashboardFrame>
            }
        >
            <ManagerAuditContent />
        </Suspense>
    );
}

function ManagerAuditContent() {
    const t = useTranslations("managerAudit");
    const tCommon = useTranslations("common");
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const categoryParam = searchParams.get("category");
    const dateParam = searchParams.get("date");
    const qParam = searchParams.get("q");
    const pageParam = searchParams.get("page");
    const limitParam = searchParams.get("limit");

    const selectedCategory: CategoryFilter = CATEGORY_TABS.some(
        c => c.id === categoryParam,
    )
        ? (categoryParam as CategoryFilter)
        : "all";

    const dateFilter: DateFilter = DATE_PRESETS.some(d => d.id === dateParam)
        ? (dateParam as DateFilter)
        : "7days";

    const page = Number(pageParam) > 0 ? Number(pageParam) : 1;
    const parsedLimit = Number(limitParam);
    const limit = (PAGE_SIZE_OPTIONS as readonly number[]).includes(parsedLimit)
        ? (parsedLimit as (typeof PAGE_SIZE_OPTIONS)[number])
        : 25;

    const [searchQuery, setSearchQuery] = useState(qParam ?? "");
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const updateUrl = useCallback(
        (updates: {
            category?: CategoryFilter;
            date?: DateFilter;
            q?: string;
            page?: number;
            limit?: number;
        }) => {
            const params = new URLSearchParams(searchParams.toString());
            if (updates.category !== undefined) {
                if (updates.category === "all") params.delete("category");
                else params.set("category", updates.category);
            }
            if (updates.date !== undefined) {
                if (updates.date === "7days") params.delete("date");
                else params.set("date", updates.date);
            }
            if (updates.q !== undefined) {
                if (updates.q.trim()) params.set("q", updates.q.trim());
                else params.delete("q");
            }
            if (updates.page !== undefined) {
                if (updates.page <= 1) params.delete("page");
                else params.set("page", String(updates.page));
            }
            if (updates.limit !== undefined) {
                if (updates.limit === 25) params.delete("limit");
                else params.set("limit", String(updates.limit));
            }
            const qs = params.toString();
            router.replace(`${pathname}${qs ? `?${qs}` : ""}`, {
                scroll: false,
            });
        },
        [pathname, router, searchParams],
    );

    // Sync input when URL param q changes externally
    useEffect(() => {
        setSearchQuery(qParam ?? "");
    }, [qParam]);

    // Debounce pushing search query to URL
    useEffect(() => {
        const timer = setTimeout(() => {
            const currentQ = qParam ?? "";
            if (searchQuery.trim() !== currentQ) {
                updateUrl({ q: searchQuery, page: 1 });
            }
        }, 350);
        return () => clearTimeout(timer);
    }, [searchQuery, qParam, updateUrl]);

    // Compute start / end ISO timestamps based on dateFilter
    const { startDate, endDate } = useMemo(() => {
        const now = new Date();
        if (dateFilter === "today") {
            const start = new Date(now);
            start.setUTCHours(0, 0, 0, 0);
            return { startDate: start.toISOString(), endDate: undefined };
        }
        if (dateFilter === "yesterday") {
            const start = new Date(now);
            start.setUTCDate(start.getUTCDate() - 1);
            start.setUTCHours(0, 0, 0, 0);
            const end = new Date(now);
            end.setUTCDate(end.getUTCDate() - 1);
            end.setUTCHours(23, 59, 59, 999);
            return {
                startDate: start.toISOString(),
                endDate: end.toISOString(),
            };
        }
        if (dateFilter === "7days") {
            const start = new Date(now);
            start.setUTCDate(start.getUTCDate() - 7);
            start.setUTCHours(0, 0, 0, 0);
            return { startDate: start.toISOString(), endDate: undefined };
        }
        return { startDate: undefined, endDate: undefined };
    }, [dateFilter]);

    const { data, isLoading, isFetching, isError, refetch } =
        useListAuditEventsQuery(
            {
                category:
                    selectedCategory === "all" ? undefined : selectedCategory,
                q: searchQuery.trim() || undefined,
                page,
                limit,
                startDate,
                endDate,
            },
            {
                pollingInterval: 20_000,
                skipPollingIfUnfocused: true,
                refetchOnFocus: true,
            },
        );

    const events = data?.data ?? [];
    const summary = data?.summary;
    const paginationMeta = data?.pagination;

    const handleCopy = useCallback(
        (id: string) => {
            void navigator.clipboard.writeText(id);
            setCopiedId(id);
            toast.success(t("toastUuidCopied"), {
                description: id,
            });
            setTimeout(() => setCopiedId(null), 2000);
        },
        [t],
    );

    const columns: DataTableColumn<AuditEventRow>[] = useMemo(
        () => [
            {
                id: "timestamp",
                header: t("colTimestamp"),
                cardPrimary: true,
                sortValue: row => new Date(row.occurredAt).getTime(),
                cell: row => (
                    <div className="flex flex-col gap-0.5">
                        <div className="flex items-center gap-1.5 font-normal text-foreground">
                            <Clock className="size-3 text-slate-gray sm:size-3.5" />
                            <span className="text-[12px] sm:text-[13px]">
                                {row.timestampLabel}
                            </span>
                        </div>
                        <span className="font-mono text-[10px] text-slate-gray sm:text-[11px]">
                            {new Date(row.occurredAt).toLocaleTimeString(
                                "en-GB",
                                {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    second: "2-digit",
                                },
                            )}
                        </span>
                    </div>
                ),
            },
            {
                id: "action",
                header: t("colEventAction"),
                sortValue: row => row.actionLabel,
                cell: row => {
                    const icon =
                        row.category === "orders" ? (
                            <UtensilsCrossed className="size-3 text-slate-gray sm:size-3.5" />
                        ) : row.category === "fulfillment" ? (
                            <FileText className="size-3 text-slate-gray sm:size-3.5" />
                        ) : row.category === "payments" ? (
                            <Receipt className="size-3 text-slate-gray sm:size-3.5" />
                        ) : (
                            <Shield className="size-3 text-slate-gray sm:size-3.5" />
                        );

                    return (
                        <div className="flex max-w-[280px] items-start justify-end gap-1.5 sm:justify-start sm:gap-2.5">
                            <div className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-secondary text-slate-gray sm:size-7 sm:rounded-lg">
                                {icon}
                            </div>
                            <div className="flex min-w-0 flex-col items-end gap-0.5 sm:items-start sm:gap-1">
                                <span className="text-[11px] font-normal leading-tight text-foreground sm:text-[13px] sm:font-medium">
                                    {row.actionLabel}
                                </span>
                                <Badge
                                    variant="outline"
                                    className="border-hairline px-1.5 py-0 text-[9px] font-normal text-slate-gray sm:text-[10.5px]"
                                >
                                    {row.badgeLabel}
                                </Badge>
                            </div>
                        </div>
                    );
                },
            },
            {
                id: "category",
                header: t("colDomain"),
                sortValue: row => row.category,
                cell: row => {
                    const categoryKey = `categories.${row.category}` as const;
                    const label = t.has(categoryKey)
                        ? t(categoryKey)
                        : row.category;

                    return (
                        <span className="inline-flex max-w-full items-center truncate rounded-md border border-hairline bg-secondary/60 px-1.5 py-0.5 text-[10px] font-normal text-slate-gray sm:px-2 sm:text-[11px] sm:font-medium">
                            {label}
                        </span>
                    );
                },
            },
            {
                id: "details",
                header: t("colContextRemarks"),
                cell: row => (
                    <div className="max-w-full sm:max-w-[320px]">
                        {row.details ? (
                            <p className="break-words text-[11px] font-normal leading-snug text-foreground [overflow-wrap:anywhere] sm:text-[12.5px]">
                                {row.details}
                            </p>
                        ) : (
                            <span className="text-[11px] italic text-slate-gray sm:text-[12px]">
                                {t("standardActivity")}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                id: "actor",
                header: t("colStaffActor"),
                sortValue: row => row.actorName,
                cell: row => (
                    <div className="flex items-center justify-end gap-1.5 sm:justify-start sm:gap-2.5">
                        <div className="flex size-6 shrink-0 items-center justify-center rounded-full border border-hairline bg-secondary text-[10px] font-normal text-slate-gray sm:size-7 sm:text-[11px] sm:font-medium">
                            {row.actorName.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="flex min-w-0 flex-col items-end sm:items-start">
                            <span className="truncate text-[11px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                                {row.actorName}
                            </span>
                            <span className="text-[10px] text-slate-gray sm:text-[11px]">
                                {row.actorRole}
                            </span>
                        </div>
                    </div>
                ),
            },
            {
                id: "entity",
                header: t("colEntityLogId"),
                cell: row => (
                    <div className="flex flex-wrap items-center justify-end gap-1 sm:justify-start sm:gap-2">
                        <span className="rounded-md border border-hairline bg-secondary/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-gray sm:px-2 sm:text-[11px]">
                            {row.entityType}
                        </span>
                        <button
                            type="button"
                            onClick={e => {
                                e.stopPropagation();
                                handleCopy(row.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-md px-1 py-0.5 text-[10px] text-slate-gray transition-colors hover:bg-secondary hover:text-foreground sm:px-1.5 sm:text-[11px]"
                            title={t("copyAuditUuidTitle")}
                        >
                            {copiedId === row.id ? (
                                <Check className="size-3 text-foreground" />
                            ) : (
                                <Copy className="size-3" />
                            )}
                            <span className="font-mono">
                                {row.id.slice(0, 6)}…
                            </span>
                        </button>
                    </div>
                ),
            },
        ],
        [copiedId, t, handleCopy],
    );

    const pagination: DataTablePagination = useMemo(
        () => ({
            page: paginationMeta?.page ?? page,
            totalPages: Math.max(paginationMeta?.totalPages ?? 1, 1),
            total: paginationMeta?.total ?? events.length,
            limit: paginationMeta?.limit ?? limit,
            onPageChange: (newPage: number) => updateUrl({ page: newPage }),
        }),
        [paginationMeta, page, limit, events.length, updateUrl],
    );

    return (
        <DashboardFrame>
            <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                <div className="min-w-0 flex-1">
                    <PageHeader
                        compact
                        eyebrow="Security & Operations"
                        title="Audit Trail"
                        description="Tenant-scoped activity log — auto-refreshes every 15s."
                    />
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void refetch()}
                    disabled={isFetching}
                    className="h-7 w-full shrink-0 gap-1 rounded-xl text-[11px] font-normal sm:mt-1 sm:h-9 sm:w-auto sm:gap-1.5 sm:text-[12.5px] sm:font-medium"
                >
                    <RefreshCw
                        className={cn(
                            "size-3 text-slate-gray sm:size-3.5",
                            isFetching && "animate-spin",
                        )}
                    />
                    {tCommon("refresh")}
                </Button>
            </div>

            {/* KPI cards — single column on very small phones, 2×2 then 4-up */}
            <div className="grid grid-cols-1 gap-2 min-[380px]:grid-cols-2 lg:grid-cols-4 lg:gap-3">
                <div className="min-w-0 rounded-xl border border-hairline bg-card p-2.5 shadow-xs transition-all hover:border-slate-300 sm:rounded-2xl sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-[10px] font-normal text-slate-gray sm:text-[13px] sm:font-medium">
                            {t("kpiLoggedToday")}
                        </p>
                        <Activity className="size-3 shrink-0 text-slate-gray sm:size-4" />
                    </div>
                    <p className="mt-1 text-[16px] font-normal leading-none text-foreground sm:mt-2 sm:text-[26px] sm:font-semibold">
                        {isLoading ? "…" : (summary?.totalToday ?? 0)}
                    </p>
                    <p className="mt-1 truncate text-[10px] font-normal text-slate-gray sm:text-[12px]">
                        {t("kpiTotalBranchEvents")}
                    </p>
                </div>

                <div className="min-w-0 rounded-xl border border-hairline bg-card p-2.5 shadow-xs transition-all hover:border-slate-300 sm:rounded-2xl sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-[10px] font-normal text-slate-gray sm:text-[13px] sm:font-medium">
                            {t("kpiPaymentsLogged")}
                        </p>
                        <QrCode className="size-3 shrink-0 text-slate-gray sm:size-4" />
                    </div>
                    <p className="mt-1 text-[16px] font-normal leading-none text-foreground sm:mt-2 sm:text-[26px] sm:font-semibold">
                        {isLoading ? "…" : (summary?.paymentToday ?? 0)}
                    </p>
                    <p className="mt-1 truncate text-[10px] font-normal text-slate-gray sm:text-[12px]">
                        {t("kpiPaymentsSub")}
                    </p>
                </div>

                <div className="min-w-0 rounded-xl border border-hairline bg-card p-2.5 shadow-xs transition-all hover:border-slate-300 sm:rounded-2xl sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-[10px] font-normal text-slate-gray sm:text-[13px] sm:font-medium">
                            {t("kpiStationCompletions")}
                        </p>
                        <FileText className="size-3 shrink-0 text-slate-gray sm:size-4" />
                    </div>
                    <p className="mt-1 text-[16px] font-normal leading-none text-foreground sm:mt-2 sm:text-[26px] sm:font-semibold">
                        {isLoading ? "…" : (summary?.fulfillmentToday ?? 0)}
                    </p>
                    <p className="mt-1 truncate text-[10px] font-normal text-slate-gray sm:text-[12px]">
                        {t("kpiStationSub")}
                    </p>
                </div>

                <div className="min-w-0 rounded-xl border border-hairline bg-card p-2.5 shadow-xs transition-all hover:border-slate-300 sm:rounded-2xl sm:p-4">
                    <div className="flex items-start justify-between gap-2">
                        <p className="min-w-0 truncate text-[10px] font-normal text-slate-gray sm:text-[13px] sm:font-medium">
                            {t("kpiAuditLedger")}
                        </p>
                        <Shield className="size-3 shrink-0 text-slate-gray sm:size-4" />
                    </div>
                    <p className="mt-1 text-[16px] font-normal leading-none text-foreground sm:mt-2 sm:text-[26px] sm:font-semibold">
                        {t("kpiLocked")}
                    </p>
                    <p className="mt-1 truncate text-[10px] font-normal text-slate-gray sm:text-[12px]">
                        {t("kpiAppendOnly")}
                    </p>
                </div>
            </div>

            {/* Quick Date Filters & Category Bar */}
            <div className="flex flex-col gap-2 rounded-xl border border-hairline bg-card p-2 shadow-2xs sm:gap-3 sm:rounded-[16px] sm:p-2.5 lg:flex-row lg:items-center lg:justify-between">
                {/* Category Pills */}
                <div className="no-scrollbar flex items-center gap-1 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:gap-1.5 sm:overflow-visible [&::-webkit-scrollbar]:hidden">
                    {CATEGORY_TABS.map(tab => {
                        const isSelected = selectedCategory === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => {
                                    updateUrl({
                                        category: tab.id,
                                        page: 1,
                                    });
                                }}
                                className={cn(
                                    "shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-normal transition-all cursor-pointer sm:rounded-xl sm:px-3 sm:py-1.5 sm:text-[12px] sm:font-medium",
                                    isSelected
                                        ? "bg-foreground font-medium text-background shadow-xs sm:font-semibold"
                                        : "text-slate-gray hover:bg-secondary/70 hover:text-foreground",
                                )}
                            >
                                {t(tab.labelKey)}
                            </button>
                        );
                    })}
                </div>

                {/* Date Presets & Page Size */}
                <div className="flex flex-wrap items-center gap-1.5 border-t border-hairline pt-2 sm:gap-2 lg:border-t-0 lg:pt-0">
                    <div className="no-scrollbar flex items-center gap-0.5 overflow-x-auto rounded-xl border border-hairline bg-secondary/50 p-0.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-1 sm:p-1 [&::-webkit-scrollbar]:hidden">
                        {DATE_PRESETS.map(preset => (
                            <button
                                key={preset.id}
                                type="button"
                                onClick={() => {
                                    updateUrl({
                                        date: preset.id,
                                        page: 1,
                                    });
                                }}
                                className={cn(
                                    "shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-normal transition-all cursor-pointer sm:px-2.5 sm:py-1 sm:text-[11.5px] sm:font-medium",
                                    dateFilter === preset.id
                                        ? "border border-hairline/60 bg-card font-medium text-foreground shadow-2xs sm:font-semibold"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                {t(preset.labelKey)}
                            </button>
                        ))}
                    </div>

                    <select
                        aria-label={t("rowsPerPageAria")}
                        value={limit}
                        onChange={e => {
                            updateUrl({
                                limit: Number(e.target.value),
                                page: 1,
                            });
                        }}
                        className="h-7 rounded-lg border border-hairline bg-card px-2 text-[11px] font-normal text-foreground outline-none cursor-pointer transition-colors hover:bg-secondary/40 sm:h-8 sm:rounded-xl sm:px-2.5 sm:text-[12px]"
                    >
                        {PAGE_SIZE_OPTIONS.map(size => (
                            <option key={size} value={size}>
                                {t("perPage", { count: size })}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {isError ? (
                <div className="rounded-[16px] border border-destructive-border bg-destructive-soft p-4 text-[13px] text-destructive">
                    {t("loadError")}
                </div>
            ) : null}

            {/* DataTable Component */}
            <DataTable<AuditEventRow>
                columns={columns}
                data={events}
                rowKey={row => row.id}
                searchPlaceholder={t("searchPlaceholder")}
                searchQuery={searchQuery}
                onSearchChange={query => {
                    setSearchQuery(query);
                }}
                serverSide={true}
                pagination={pagination}
                showColumnToggle={true}
                empty={
                    <div className="flex flex-col items-center justify-center py-12 text-center text-slate-gray">
                        <Activity className="size-10 text-slate-300 dark:text-slate-700 mb-2" />
                        <p className="text-[13px] font-normal text-foreground sm:text-[15px] sm:font-medium">
                            {t("emptyTitle")}
                        </p>
                        <p className="mt-1 max-w-sm text-[11px] font-normal text-slate-gray sm:text-[13px]">
                            {t("emptyDesc")}
                        </p>
                        {(selectedCategory !== "all" ||
                            dateFilter !== "today" ||
                            searchQuery) && (
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setSearchQuery("");
                                    updateUrl({
                                        category: "all",
                                        date: "today",
                                        q: "",
                                        page: 1,
                                    });
                                }}
                                className="mt-4 rounded-xl text-[12.5px]"
                            >
                                {t("resetAllFilters")}
                            </Button>
                        )}
                    </div>
                }
            />
        </DashboardFrame>
    );
}
