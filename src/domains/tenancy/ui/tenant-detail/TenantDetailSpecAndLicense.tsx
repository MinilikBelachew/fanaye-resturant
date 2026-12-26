"use client";

import { Laptop, RotateCcw, ShieldCheck, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { useTenantDetailController } from "./useTenantDetailController";

type TenantDetailState = ReturnType<typeof useTenantDetailController>;
type TenantItem = NonNullable<TenantDetailState["tenant"]>;

function Fact({
    label,
    value,
    mono,
}: {
    label: string;
    value: string;
    mono?: boolean;
}) {
    return (
        <div className="min-w-0">
            <p className="text-[11px] font-medium text-slate-gray">{label}</p>
            <p
                className={
                    mono
                        ? "mt-0.5 truncate font-mono text-[12px] text-slate-gray"
                        : "mt-0.5 truncate text-[13px] font-medium text-foreground"
                }
                title={value}
            >
                {value || "—"}
            </p>
        </div>
    );
}

export function TenantDetailSpecAndLicense({
    d,
    tenant,
}: {
    d: TenantDetailState;
    tenant: TenantItem;
}) {
    const { t, desktopLicense } = d;

    return (
        <>
            <section className="mt-6 overflow-hidden rounded-2xl border border-hairline bg-card">
                <div className="border-b border-hairline px-4 py-3">
                    <h2 className="text-[14px] font-semibold text-foreground">
                        {t("detail.specTitle")}
                    </h2>
                    <p className="text-[12px] text-slate-gray">
                        {t("detail.specSubtitle")}
                    </p>
                </div>
                <div className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
                    <Fact label={t("detail.factCity")} value={tenant.city} />
                    <Fact
                        label={t("detail.factAreaDistrict")}
                        value={tenant.area || t("detail.defaultArea")}
                    />
                    <Fact
                        label={t("detail.factPhysicalAddress")}
                        value={tenant.address}
                    />
                    <Fact
                        label={t("detail.factPrimaryPhone")}
                        value={tenant.phone}
                    />
                    <Fact
                        label={t("detail.factContactEmail")}
                        value={tenant.email}
                    />
                    <Fact
                        label={t("detail.factOwner")}
                        value={tenant.owner || "—"}
                    />
                    <Fact
                        label={t("detail.factHouseManager")}
                        value={tenant.manager || "—"}
                    />
                    <Fact
                        label={t("detail.factOperatingHours")}
                        value={tenant.hours}
                    />
                    <Fact
                        label={t("detail.factConceptCuisine")}
                        value={tenant.concept}
                    />
                    <Fact
                        label={t("detail.factSubscriptionSla")}
                        value={tenant.plan}
                    />
                    <Fact
                        label={t("detail.factProvisionedOn")}
                        value={tenant.provisionedAt}
                    />
                    <Fact
                        label={t("detail.factTenantUuid")}
                        value={tenant.id}
                        mono
                    />
                </div>
            </section>

            <section className="mt-4 overflow-hidden rounded-2xl border border-hairline bg-card">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline px-4 py-3">
                    <div className="flex items-center gap-2">
                        <Laptop className="size-4 text-slate-gray" />
                        <div>
                            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-slate-gray">
                                {t("detail.desktopLicenseTitle")}
                            </p>
                            <p className="text-[12px] text-slate-gray">
                                {t("detail.desktopLicenseSubtitle")}
                            </p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        {desktopLicense?.suspended ? (
                            <Badge variant="danger" className="gap-1">
                                <XCircle className="size-3" />
                                {t("detail.statusSuspended")}
                            </Badge>
                        ) : (
                            <Badge
                                variant={
                                    desktopLicense?.bound
                                        ? "success"
                                        : "secondary"
                                }
                                className="gap-1"
                            >
                                <ShieldCheck className="size-3" />
                                {desktopLicense?.bound
                                    ? t("detail.statusBoundAllowed")
                                    : t("detail.statusUnbound")}
                            </Badge>
                        )}
                        <button
                            type="button"
                            disabled={d.isTogglingOfflineAccess}
                            onClick={() => void d.handleToggleOfflineAccess()}
                            className={cn(
                                "inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium disabled:opacity-50",
                                desktopLicense?.suspended
                                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                                    : "bg-destructive text-white hover:bg-destructive/90",
                            )}
                        >
                            {desktopLicense?.suspended
                                ? t("detail.allowOfflineBtn")
                                : t("detail.suspendOfflineBtn")}
                        </button>
                        {desktopLicense?.bound ? (
                            d.confirmResetLicense ? (
                                <div className="flex items-center gap-1.5">
                                    <button
                                        type="button"
                                        disabled={d.isResettingLicense}
                                        onClick={() =>
                                            void d.handleResetDesktopLicense()
                                        }
                                        className="inline-flex h-8 items-center gap-1 rounded-full bg-destructive px-3 text-[12px] font-medium text-white hover:bg-destructive/90 disabled:opacity-50"
                                    >
                                        {t("detail.confirmResetBtn")}
                                    </button>
                                    <button
                                        type="button"
                                        disabled={d.isResettingLicense}
                                        onClick={() =>
                                            d.setConfirmResetLicense(false)
                                        }
                                        className="inline-flex h-8 items-center rounded-full px-2.5 text-[12px] font-medium text-slate-gray hover:bg-secondary"
                                    >
                                        {t("detail.cancelBtn")}
                                    </button>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() =>
                                        d.setConfirmResetLicense(true)
                                    }
                                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-hairline bg-card px-3 text-[12px] font-medium text-foreground hover:bg-secondary"
                                >
                                    <RotateCcw className="size-3.5" />
                                    {t("detail.resetUnbindBtn")}
                                </button>
                            )
                        ) : null}
                    </div>
                </div>
                <div className="grid gap-x-6 gap-y-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Fact
                        label={t("detail.factBoundComputer")}
                        value={desktopLicense?.deviceLabel || "—"}
                    />
                    <Fact
                        label={t("detail.factHardwareFingerprint")}
                        value={desktopLicense?.hardwareHashPreview || "—"}
                        mono
                    />
                    <Fact
                        label={t("detail.factActivatedAt")}
                        value={
                            desktopLicense?.activatedAt
                                ? new Date(
                                      desktopLicense.activatedAt,
                                  ).toLocaleString()
                                : "—"
                        }
                    />
                    <Fact
                        label={t("detail.factTotalActivations")}
                        value={String(desktopLicense?.historyCount ?? 0)}
                    />
                </div>
            </section>
        </>
    );
}
