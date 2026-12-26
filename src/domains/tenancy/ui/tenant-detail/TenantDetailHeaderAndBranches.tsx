"use client";

import {
    Activity,
    Building2,
    Crown,
    Eye,
    Pencil,
    Plus,
    Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { useTenantDetailController } from "./useTenantDetailController";

type TenantDetailState = ReturnType<typeof useTenantDetailController>;
type TenantItem = NonNullable<TenantDetailState["tenant"]>;

export function TenantDetailHeaderAndTabs({
    d,
    tenant,
}: {
    d: TenantDetailState;
    tenant: TenantItem;
}) {
    const { t } = d;

    return (
        <>
            <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-3">
                    <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-secondary text-foreground">
                        <Building2 className="size-5" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                            <h1 className="text-[22px] font-semibold tracking-tight text-foreground">
                                {tenant.name}
                            </h1>
                            <Badge
                                variant={
                                    tenant.active ? "success" : "secondary"
                                }
                            >
                                {tenant.active ? t("active") : t("suspended")}
                            </Badge>
                            <Badge variant="outline" className="capitalize">
                                {tenant.plan}
                            </Badge>
                        </div>
                        <p className="mt-1 text-[13px] text-slate-gray">
                            {[tenant.concept, tenant.area, tenant.city]
                                .filter(Boolean)
                                .join(" · ")}
                            {tenant.legalName ? (
                                <span className="text-slate-gray/80">
                                    {" "}
                                    · {tenant.legalName}
                                </span>
                            ) : null}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        disabled={d.isImpersonating}
                        onClick={() =>
                            void d.impersonate({
                                tenantId: tenant.id,
                                targetRole: "OWNER_ADMIN",
                                returnTo: `/super-admin/tenants/${tenant.id}`,
                            })
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hairline bg-card px-3 text-[12px] font-medium text-foreground hover:bg-secondary disabled:opacity-50"
                        title={t("detail.viewAsOwnerTitle")}
                    >
                        <Crown className="size-3.5 text-amber-500" />
                        <span>{t("detail.viewAsOwner")}</span>
                    </button>
                    <button
                        type="button"
                        disabled={d.isImpersonating}
                        onClick={() =>
                            void d.impersonate({
                                tenantId: tenant.id,
                                targetRole: "MANAGER",
                                returnTo: `/super-admin/tenants/${tenant.id}`,
                            })
                        }
                        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hairline bg-card px-3 text-[12px] font-medium text-foreground hover:bg-secondary disabled:opacity-50"
                        title={t("detail.viewAsManagerTitle")}
                    >
                        <Eye className="size-3.5 text-primary" />
                        <span>{t("detail.viewAsManager")}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => d.setEditOpen(true)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-[12px] font-medium text-background hover:bg-foreground/90"
                    >
                        <Pencil className="size-3.5" />
                        {t("editTenant")}
                    </button>
                    <button
                        type="button"
                        onClick={() => {
                            d.setDeleteConfirmName("");
                            d.setDeleteOpen(true);
                        }}
                        className="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-destructive hover:bg-destructive-soft-hover"
                    >
                        <Trash2 className="size-3.5" />
                        {t("detail.deleteRestaurant")}
                    </button>
                </div>
            </div>

            <div className="mt-5 grid grid-cols-2 overflow-hidden rounded-2xl border border-hairline bg-card sm:grid-cols-4">
                {d.metrics.map((metric, index) => (
                    <div
                        key={metric.label}
                        className={cn(
                            "px-4 py-3.5",
                            index % 2 === 1 && "border-l border-hairline",
                            index >= 2 &&
                                "border-t border-hairline sm:border-t-0",
                            index > 0 && "sm:border-l sm:border-hairline",
                        )}
                    >
                        <p className="text-[11px] font-medium text-slate-gray">
                            {metric.label}
                        </p>
                        <p className="mt-1 text-[18px] font-semibold tracking-tight text-foreground">
                            {metric.value}
                        </p>
                    </div>
                ))}
            </div>

            <div className="mt-5 flex items-center gap-2 border-b border-hairline pb-2">
                <button
                    type="button"
                    onClick={() => d.setActiveTab("overview")}
                    className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold transition-colors",
                        d.activeTab === "overview"
                            ? "bg-foreground text-background"
                            : "text-slate-gray hover:bg-secondary hover:text-foreground",
                    )}
                >
                    <Building2 className="size-3.5" />
                    <span>{t("detail.tabOverviewSettings")}</span>
                </button>
                <button
                    type="button"
                    onClick={() => d.setActiveTab("activity")}
                    className={cn(
                        "inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold transition-colors",
                        d.activeTab === "activity"
                            ? "bg-foreground text-background"
                            : "text-slate-gray hover:bg-secondary hover:text-foreground",
                    )}
                >
                    <Activity className="size-3.5" />
                    <span>{t("detail.tabActivityMovement")}</span>
                </button>
            </div>
        </>
    );
}

export function TenantDetailBranchesSection({
    d,
    tenant,
}: {
    d: TenantDetailState;
    tenant: TenantItem;
}) {
    const { t, tOwner } = d;

    return (
        <section className="mt-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h2 className="text-[14px] font-semibold text-foreground">
                        {t("detail.provisionedBranches")}
                    </h2>
                    {d.branchesRes ? (
                        <p className="mt-0.5 text-[12px] text-slate-gray">
                            {tOwner("branchLimit", {
                                active: d.branchesRes.activeCount,
                                max: d.branchesRes.maxBranches,
                            })}
                        </p>
                    ) : null}
                </div>
                <button
                    type="button"
                    onClick={() => d.setAddBranchOpen(true)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hairline bg-card px-3 text-[12px] font-medium text-foreground hover:bg-secondary"
                >
                    <Plus className="size-3.5" />
                    {tOwner("addBranch")}
                </button>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
                {d.branches.map(
                    (b: {
                        id: string;
                        name: string;
                        displayCode?: string | null;
                        status: string;
                        tableCount?: number;
                        tablesCount?: number;
                        staffCount: number;
                        timezone?: string;
                        serviceMode?: string;
                        manager?: { name: string | null } | null;
                    }) => (
                        <div
                            key={b.id}
                            className="flex items-center justify-between gap-3 rounded-2xl border border-hairline bg-card px-4 py-3"
                        >
                            <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                    <span className="rounded-md bg-secondary px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-gray">
                                        {b.displayCode ||
                                            t("detail.branchFallbackCode")}
                                    </span>
                                    <p className="truncate text-[13px] font-semibold text-foreground">
                                        {b.name}
                                    </p>
                                    <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-slate-gray">
                                        {b.serviceMode === "BAKERY"
                                            ? t("detail.branchTypeBakery")
                                            : t("detail.branchTypeRestaurant")}
                                    </span>
                                </div>
                                <p className="mt-1 text-[12px] text-slate-gray">
                                    {t("detail.branchMeta", {
                                        tablesCount:
                                            b.tableCount ?? b.tablesCount ?? 0,
                                        staffCount: b.staffCount,
                                        timezone:
                                            b.timezone || "Africa/Addis_Ababa",
                                    })}
                                    {b.manager?.name
                                        ? ` · ${b.manager.name}`
                                        : ""}
                                </p>
                            </div>
                            <div className="flex shrink-0 flex-col items-end gap-1">
                                <Badge
                                    variant={
                                        b.status === "ACTIVE"
                                            ? "success"
                                            : "secondary"
                                    }
                                >
                                    {b.status}
                                </Badge>
                                <div className="flex items-center gap-2.5">
                                    <button
                                        type="button"
                                        disabled={d.isImpersonating}
                                        className="inline-flex items-center gap-1 text-[11px] font-medium text-primary underline-offset-2 hover:underline disabled:opacity-50"
                                        onClick={() =>
                                            void d.impersonate({
                                                tenantId: tenant.id,
                                                targetRole: "MANAGER",
                                                branchId: b.id,
                                                returnTo: `/super-admin/tenants/${tenant.id}`,
                                            })
                                        }
                                    >
                                        <Eye className="size-3" />
                                        <span>{t("detail.openManager")}</span>
                                    </button>
                                    <span className="text-slate-gray/40">
                                        ·
                                    </span>
                                    <button
                                        type="button"
                                        className="text-[11px] text-slate-gray underline-offset-2 hover:underline"
                                        onClick={() =>
                                            void d.handleToggleBranchMode(
                                                b.id,
                                                b.serviceMode,
                                            )
                                        }
                                    >
                                        {b.serviceMode === "BAKERY"
                                            ? t("detail.makeRestaurant")
                                            : t("detail.makeBakery")}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ),
                )}
            </div>
        </section>
    );
}
