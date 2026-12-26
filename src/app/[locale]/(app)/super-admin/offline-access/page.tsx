"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
    Ban,
    CheckCircle2,
    Laptop,
    RefreshCw,
    RotateCcw,
    Search,
    ShieldAlert,
    ShieldCheck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import KpiCard from "@/components/custom/organisms/KpiCard";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
    useGetSuperAdminOfflineAccessQuery,
    useResetSuperAdminTenantDesktopLicenseMutation,
    useSetSuperAdminTenantOfflineAccessMutation,
} from "@/context/services/superAdminApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type ScopeMode = "offline" | "all";
type StatusFilter = "ALL" | "ALLOWED" | "SUSPENDED" | "UNBOUND";

function formatTimestamp(iso?: string): string {
    if (!iso) return "—";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString();
}

export default function SuperAdminOfflineAccessPage() {
    const t = useTranslations("superAdmin.offlineAccess");
    const [scope, setScope] = useState<ScopeMode>("offline");
    const [status, setStatus] = useState<StatusFilter>("ALL");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);
    const [pendingTenantId, setPendingTenantId] = useState<string | null>(null);
    const [confirmResetId, setConfirmResetId] = useState<string | null>(null);

    const { data, isLoading, isFetching, error, refetch } =
        useGetSuperAdminOfflineAccessQuery({
            scope,
            status,
            search: search.trim() || undefined,
            page,
            limit: 20,
        });
    const pagination = data?.pagination;

    const [setOfflineAccess, { isLoading: toggling }] =
        useSetSuperAdminTenantOfflineAccessMutation();
    const [resetLicense, { isLoading: resetting }] =
        useResetSuperAdminTenantDesktopLicenseMutation();

    const summary = data?.summary;
    const rows = data?.data ?? [];

    async function handleToggleAccess(
        tenantId: string,
        tenantName: string,
        suspend: boolean,
    ) {
        setPendingTenantId(tenantId);
        try {
            await setOfflineAccess({
                id: tenantId,
                suspended: suspend,
                reason: suspend ? t("suspendReasonDefault") : undefined,
            }).unwrap();
            toast.success(
                suspend
                    ? t("suspendedToastTitle", { name: tenantName })
                    : t("allowedToastTitle", { name: tenantName }),
                suspend ? t("suspendedToastBody") : t("allowedToastBody"),
            );
            void refetch();
        } catch {
            toast.error(t("updateErrorToast"));
        } finally {
            setPendingTenantId(null);
        }
    }

    async function handleResetPc(tenantId: string, tenantName: string) {
        setPendingTenantId(tenantId);
        try {
            await resetLicense(tenantId).unwrap();
            toast.success(
                t("unboundToastTitle", { name: tenantName }),
                t("unboundToastBody"),
            );
            setConfirmResetId(null);
            void refetch();
        } catch {
            toast.error(t("unbindErrorToast"));
        } finally {
            setPendingTenantId(null);
        }
    }

    return (
        <DashboardFrame>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={t("eyebrow")}
                    title={t("title")}
                    description={t("description")}
                />
                <button
                    type="button"
                    onClick={() => void refetch()}
                    className="inline-flex h-9 items-center gap-1.5 self-start rounded-full border border-hairline bg-card px-3.5 text-[12px] font-medium text-foreground hover:bg-secondary"
                >
                    <RefreshCw
                        className={cn("size-3.5", isFetching && "animate-spin")}
                    />
                    {t("refresh")}
                </button>
            </div>

            {error && (
                <div className="rounded-[16px] border border-destructive-border bg-destructive-soft p-4 text-[13px] text-destructive">
                    {t("loadError")}
                </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
                <KpiCard
                    compact
                    label={t("kpiTotalLabel")}
                    value={
                        isLoading
                            ? "…"
                            : String(summary?.totalOfflineTenants ?? 0)
                    }
                    hint={t("kpiTotalHint")}
                />
                <KpiCard
                    compact
                    label={t("kpiAllowedLabel")}
                    value={isLoading ? "…" : String(summary?.allowedCount ?? 0)}
                    hint={t("kpiAllowedHint")}
                />
                <KpiCard
                    compact
                    label={t("kpiSuspendedLabel")}
                    value={
                        isLoading ? "…" : String(summary?.suspendedCount ?? 0)
                    }
                    hint={t("kpiSuspendedHint")}
                />
                <KpiCard
                    compact
                    label={t("kpiBoundLabel")}
                    value={
                        isLoading
                            ? "…"
                            : String(summary?.boundDevicesCount ?? 0)
                    }
                    hint={t("kpiBoundHint")}
                />
            </div>

            <div className="overflow-hidden rounded-[16px] border border-hairline bg-card">
                <div className="flex flex-col gap-3 border-b border-hairline bg-surface-ivory/50 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex rounded-full border border-hairline bg-card p-0.5">
                            {(
                                [
                                    ["offline", t("scopeOffline")],
                                    ["all", t("scopeAll")],
                                ] as const
                            ).map(([value, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => {
                                        setScope(value);
                                        setPage(1);
                                    }}
                                    className={cn(
                                        "rounded-full px-3 py-1 text-[12px] font-medium transition-colors",
                                        scope === value
                                            ? "bg-foreground text-background"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>

                        <div className="inline-flex flex-wrap rounded-full border border-hairline bg-card p-0.5">
                            {(
                                [
                                    ["ALL", t("statusAll")],
                                    ["ALLOWED", t("statusAllowed")],
                                    ["SUSPENDED", t("statusSuspended")],
                                    ["UNBOUND", t("statusUnbound")],
                                ] as const
                            ).map(([value, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => {
                                        setStatus(value);
                                        setPage(1);
                                    }}
                                    className={cn(
                                        "rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors",
                                        status === value
                                            ? "bg-secondary text-foreground"
                                            : "text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="relative w-full lg:w-72">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-gray" />
                        <Input
                            value={search}
                            onChange={e => {
                                setSearch(e.target.value);
                                setPage(1);
                            }}
                            placeholder={t("searchPlaceholder")}
                            className="h-9 rounded-full pl-8 text-[12px]"
                        />
                    </div>
                </div>

                {isLoading ? (
                    <div className="flex items-center justify-center gap-2 py-16 text-[13px] text-slate-gray">
                        <RestorchSpinner className="size-4" />
                        {t("loading")}
                    </div>
                ) : rows.length === 0 ? (
                    <div className="flex flex-col items-center justify-center gap-2 px-5 py-14 text-center">
                        <Laptop className="size-7 text-slate-gray/60" />
                        <p className="text-[14px] font-medium text-foreground">
                            {t("emptyTitle")}
                        </p>
                        <p className="max-w-md text-[12px] text-slate-gray">
                            {scope === "offline"
                                ? t("emptyOfflineHint")
                                : t("emptyFilteredHint")}
                        </p>
                    </div>
                ) : (
                    <div className="divide-y divide-hairline">
                        {rows.map(row => {
                            const busy =
                                (toggling || resetting) &&
                                pendingTenantId === row.tenantId;
                            return (
                                <div
                                    key={row.tenantId}
                                    className="flex flex-col gap-4 px-5 py-4 lg:flex-row lg:items-center lg:justify-between"
                                >
                                    <div className="min-w-0 space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Link
                                                href={`/super-admin/tenants/${row.tenantId}`}
                                                className="text-[15px] font-semibold text-foreground hover:underline"
                                            >
                                                {row.tenantName}
                                            </Link>

                                            {row.accessStatus ===
                                            "SUSPENDED" ? (
                                                <Badge
                                                    variant="danger"
                                                    className="gap-1"
                                                >
                                                    <ShieldAlert className="size-3" />
                                                    {t("badgeSuspended")}
                                                </Badge>
                                            ) : row.accessStatus ===
                                              "ALLOWED" ? (
                                                <Badge
                                                    variant="success"
                                                    className="gap-1"
                                                >
                                                    <ShieldCheck className="size-3" />
                                                    {t("badgeAllowed")}
                                                </Badge>
                                            ) : (
                                                <Badge variant="secondary">
                                                    {t("badgeUnbound")}
                                                </Badge>
                                            )}

                                            <Badge
                                                variant="outline"
                                                className="capitalize"
                                            >
                                                {row.plan}
                                            </Badge>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-slate-gray">
                                            <span>
                                                {t("labelPc")}{" "}
                                                <strong className="font-medium text-foreground">
                                                    {row.deviceLabel || "—"}
                                                </strong>
                                            </span>
                                            <span>
                                                {t("labelFingerprint")}{" "}
                                                <code className="font-mono text-[11px] text-foreground">
                                                    {row.hardwareHashPreview ||
                                                        "—"}
                                                </code>
                                            </span>
                                            <span>
                                                {t("labelBranches", {
                                                    count: row.branchCount,
                                                })}
                                            </span>
                                            {row.city ? (
                                                <span>
                                                    {t("labelCity", {
                                                        city: row.city,
                                                    })}
                                                </span>
                                            ) : null}
                                        </div>

                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-gray">
                                            <span>
                                                {t("labelActivated", {
                                                    time: formatTimestamp(
                                                        row.activatedAt,
                                                    ),
                                                })}
                                            </span>
                                            <span>
                                                {t("labelLastSeen", {
                                                    time: formatTimestamp(
                                                        row.lastSeenAt,
                                                    ),
                                                })}
                                            </span>
                                            <span>
                                                {t("labelActivations", {
                                                    count: row.historyCount,
                                                })}
                                            </span>
                                        </div>

                                        {row.suspended &&
                                        row.suspendedReason ? (
                                            <p className="text-[11px] text-destructive">
                                                {t("labelReason", {
                                                    reason: row.suspendedReason,
                                                })}
                                            </p>
                                        ) : null}
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                        {row.suspended ? (
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() =>
                                                    void handleToggleAccess(
                                                        row.tenantId,
                                                        row.tenantName,
                                                        false,
                                                    )
                                                }
                                                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 text-[12px] font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                                            >
                                                <CheckCircle2 className="size-3.5" />
                                                {busy
                                                    ? t("updating")
                                                    : t("allowBtn")}
                                            </button>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() =>
                                                    void handleToggleAccess(
                                                        row.tenantId,
                                                        row.tenantName,
                                                        true,
                                                    )
                                                }
                                                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-destructive px-3.5 text-[12px] font-medium text-white hover:bg-destructive/90 disabled:opacity-50"
                                            >
                                                <Ban className="size-3.5" />
                                                {busy
                                                    ? t("updating")
                                                    : t("suspendBtn")}
                                            </button>
                                        )}

                                        {row.bound ? (
                                            confirmResetId === row.tenantId ? (
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() =>
                                                            void handleResetPc(
                                                                row.tenantId,
                                                                row.tenantName,
                                                            )
                                                        }
                                                        className="inline-flex h-8 items-center rounded-full border border-destructive-border bg-destructive-soft px-3 text-[12px] font-medium text-destructive hover:bg-destructive/15 disabled:opacity-50"
                                                    >
                                                        {t("confirmUnbindBtn")}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={busy}
                                                        onClick={() =>
                                                            setConfirmResetId(
                                                                null,
                                                            )
                                                        }
                                                        className="inline-flex h-8 items-center rounded-full px-2.5 text-[12px] text-slate-gray hover:bg-secondary"
                                                    >
                                                        {t("cancelBtn")}
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    disabled={busy}
                                                    onClick={() =>
                                                        setConfirmResetId(
                                                            row.tenantId,
                                                        )
                                                    }
                                                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hairline bg-card px-3 text-[12px] font-medium text-foreground hover:bg-secondary disabled:opacity-50"
                                                >
                                                    <RotateCcw className="size-3.5" />
                                                    {t("unbindBtn")}
                                                </button>
                                            )
                                        ) : null}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
                {(pagination?.totalPages ?? 1) > 1 ? (
                    <div className="flex items-center justify-between border-t border-hairline px-5 py-3 text-[12px] text-slate-gray">
                        <span>
                            {t("pageOf", {
                                page: pagination?.page ?? page,
                                totalPages: pagination?.totalPages ?? 1,
                            })}
                        </span>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                disabled={page <= 1}
                                onClick={() => setPage(p => Math.max(1, p - 1))}
                                className="rounded-full border border-hairline px-3 py-1 disabled:opacity-50"
                            >
                                {t("prev")}
                            </button>
                            <button
                                type="button"
                                disabled={page >= (pagination?.totalPages ?? 1)}
                                onClick={() =>
                                    setPage(p =>
                                        Math.min(
                                            pagination?.totalPages ?? 1,
                                            p + 1,
                                        ),
                                    )
                                }
                                className="rounded-full border border-hairline px-3 py-1 disabled:opacity-50"
                            >
                                {t("next")}
                            </button>
                        </div>
                    </div>
                ) : null}
            </div>
        </DashboardFrame>
    );
}
