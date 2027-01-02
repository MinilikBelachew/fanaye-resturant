"use client";
import { asApiError } from "@/lib/apiError";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    Cloud,
    CloudOff,
    RefreshCw,
    DownloadCloud,
    CheckCircle2,
    ShieldCheck,
    Image as ImageIcon,
    Database,
    Zap,
    Info,
} from "lucide-react";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    DEFAULT_CLOUD_SYNC_URL,
    useGetSyncStatusQuery,
    usePullAllFromCloudMutation,
    useTriggerSyncNowMutation,
    useUpdateSyncConfigMutation,
} from "@/context/services/syncApi";

function ToggleSwitch({
    checked,
    onChange,
    disabled = false,
}: {
    checked: boolean;
    onChange: (val: boolean) => void;
    disabled?: boolean;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            disabled={disabled}
            onClick={() => onChange(!checked)}
            className={cn(
                "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                checked ? "bg-emerald-600" : "bg-slate-300 dark:bg-slate-700",
                disabled && "opacity-50 cursor-not-allowed",
            )}
        >
            <span
                className={cn(
                    "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                    checked ? "translate-x-4" : "translate-x-0",
                )}
            />
        </button>
    );
}

export default function CloudSyncSection() {
    const t = useTranslations("settings.cloudSync");
    const {
        data: status,
        isLoading: isStatusLoading,
        refetch,
    } = useGetSyncStatusQuery(undefined, {
        pollingInterval: 10000,
    });

    const [pullAllFromCloud, { isLoading: isPulling }] =
        usePullAllFromCloudMutation();
    const [triggerSyncNow, { isLoading: isSyncingNow }] =
        useTriggerSyncNowMutation();
    const [updateSyncConfig, { isLoading: isUpdatingConfig }] =
        useUpdateSyncConfigMutation();

    // Form states
    const [cloudUrl, setCloudUrl] = useState(DEFAULT_CLOUD_SYNC_URL);
    const hasSyncedStatusUrlRef = useRef(false);
    const [tenantId, setTenantId] = useState("");
    const [token, setToken] = useState("");
    const [downloadImages, setDownloadImages] = useState(true);
    const [autoSync, setAutoSync] = useState(false);

    // Sync progress tracking
    const [lastSyncResult, setLastSyncResult] = useState<{
        tenantName?: string;
        statementsExecuted?: number;
        imagesCachedCount?: number;
    } | null>(null);

    useEffect(() => {
        if (status) {
            if (status.cloudSyncUrl && !hasSyncedStatusUrlRef.current) {
                hasSyncedStatusUrlRef.current = true;
                setCloudUrl(status.cloudSyncUrl);
            }
            if (status.tenantId && !tenantId) setTenantId(status.tenantId);
            setAutoSync(status.offlineSyncEnabled);
        }
    }, [status, tenantId]);

    const handleInitialPull = async () => {
        if (!cloudUrl.trim() || !tenantId.trim()) {
            toast.error(t("urlAndTenantRequired"));
            return;
        }

        try {
            toast.info(t("toastPullConnecting"));
            const res = await pullAllFromCloud({
                cloudUrl: cloudUrl.trim(),
                tenantId: tenantId.trim(),
                token: token.trim() || undefined,
                downloadImages,
            }).unwrap();

            setLastSyncResult({
                tenantName: res.tenantName,
                statementsExecuted: res.statementsExecuted,
                imagesCachedCount: res.imagesCachedCount,
            });

            toast.success(
                t("toastPullSuccess", {
                    tenantName: res.tenantName ?? "",
                    imagesCount: res.imagesCachedCount ?? 0,
                }),
            );
            refetch();
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message ||
                    asApiError(err).message ||
                    t("toastPullFailed"),
            );
        }
    };

    const handleTriggerSync = async () => {
        try {
            const res = await triggerSyncNow().unwrap();
            if (res.status === "offline") {
                toast.info(t("toastSyncOffline"));
            } else {
                toast.success(res.message || t("toastSyncDone"));
            }
            refetch();
        } catch (err: unknown) {
            toast.error(asApiError(err).data?.message || t("toastSyncError"));
        }
    };

    const handleToggleAutoSync = async (enabled: boolean) => {
        setAutoSync(enabled);
        try {
            await updateSyncConfig({
                offlineSyncEnabled: enabled,
                cloudSyncUrl: cloudUrl.trim() || undefined,
                tenantId: tenantId.trim() || undefined,
                cloudSyncToken: token.trim() || undefined,
            }).unwrap();
            toast.success(
                enabled
                    ? t("toastAutoSyncEnabled")
                    : t("toastAutoSyncDisabled"),
            );
            refetch();
        } catch {
            toast.error(t("autoSyncFailed"));
        }
    };

    const isConnected = status?.cloudReachable;

    return (
        <div className="space-y-6">
            {/* Live Status Header */}
            <Card className="border-border bg-card shadow-sm">
                <CardHeader className="pb-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                                {isConnected ? (
                                    <Cloud className="h-5 w-5 text-emerald-600" />
                                ) : (
                                    <CloudOff className="h-5 w-5 text-amber-600" />
                                )}
                            </div>
                            <div>
                                <CardTitle className="text-base font-semibold">
                                    {t("cardTitle")}
                                </CardTitle>
                                <CardDescription className="text-xs">
                                    {t("cardDesc")}
                                </CardDescription>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {isConnected ? (
                                <Badge
                                    variant="outline"
                                    className="px-3 py-1 text-xs font-medium bg-emerald-500/10 text-emerald-600 border-emerald-500/20 flex items-center gap-1.5"
                                >
                                    <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                                    {t("badgeConnected")}
                                </Badge>
                            ) : (
                                <Badge
                                    variant="outline"
                                    className="px-3 py-1 text-xs font-medium bg-amber-500/10 text-amber-600 border-amber-500/20 flex items-center gap-1.5"
                                >
                                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                                    {t("badgeOffline")}
                                </Badge>
                            )}

                            <Button
                                size="sm"
                                variant="outline"
                                className="h-8 gap-1.5 text-xs"
                                onClick={handleTriggerSync}
                                disabled={isSyncingNow || isStatusLoading}
                            >
                                <RefreshCw
                                    className={`h-3.5 w-3.5 ${isSyncingNow ? "animate-spin" : ""}`}
                                />
                                {t("syncNowBtn")}
                            </Button>
                        </div>
                    </div>
                </CardHeader>

                <CardContent className="pt-2">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="p-3 rounded-lg bg-muted/40 border border-border/60">
                            <div className="text-xs text-muted-foreground">
                                {t("activeUrlLabel")}
                            </div>
                            <div className="text-xs font-mono font-medium truncate mt-1">
                                {status?.cloudSyncUrl || t("notConnected")}
                            </div>
                        </div>

                        <div className="p-3 rounded-lg bg-muted/40 border border-border/60">
                            <div className="text-xs text-muted-foreground">
                                {t("pendingQueueLabel")}
                            </div>
                            <div className="text-xs font-semibold mt-1 flex items-center gap-1.5">
                                <Database className="h-3.5 w-3.5 text-primary" />
                                <span>
                                    {t("changesWaiting", {
                                        count:
                                            status?.pendingOutboxCount ??
                                            status?.pendingOrdersCount ??
                                            0,
                                    })}
                                </span>
                            </div>
                            {status?.pendingByCategory &&
                                (status.pendingOutboxCount ?? 0) > 0 && (
                                    <div className="text-[11px] text-muted-foreground mt-1 flex flex-wrap gap-x-2 gap-y-0.5">
                                        {status.pendingByCategory
                                            .menusAndCatalog > 0 && (
                                            <span>
                                                {t("menusCount", {
                                                    count: status
                                                        .pendingByCategory
                                                        .menusAndCatalog,
                                                })}
                                            </span>
                                        )}
                                        {status.pendingByCategory
                                            .filesAndMedia > 0 && (
                                            <span>
                                                {t("photosCount", {
                                                    count: status
                                                        .pendingByCategory
                                                        .filesAndMedia,
                                                })}
                                            </span>
                                        )}
                                        {status.pendingByCategory
                                            .ordersAndBills > 0 && (
                                            <span>
                                                {t("salesCount", {
                                                    count: status
                                                        .pendingByCategory
                                                        .ordersAndBills,
                                                })}
                                            </span>
                                        )}
                                        {status.pendingByCategory.other > 0 && (
                                            <span>
                                                {t("otherCount", {
                                                    count: status
                                                        .pendingByCategory
                                                        .other,
                                                })}
                                            </span>
                                        )}
                                    </div>
                                )}
                        </div>

                        <div className="p-3 rounded-lg bg-muted/40 border border-border/60">
                            <div className="text-xs text-muted-foreground">
                                {t("lastSyncLabel")}
                            </div>
                            <div className="text-xs font-medium mt-1">
                                {status?.lastSyncedAt
                                    ? new Date(
                                          status.lastSyncedAt,
                                      ).toLocaleTimeString()
                                    : t("neverSynced")}
                            </div>
                        </div>
                    </div>

                    {status?.lastSyncError && (
                        <div className="mt-3 p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-xs text-destructive">
                            <span className="font-semibold">
                                {t("retryNoticeLabel")}
                                {status.failedOutboxCount
                                    ? ` (${t("retryNoticeItems", { count: status.failedOutboxCount })})`
                                    : ""}
                                :{" "}
                            </span>
                            <span className="break-all">
                                {status.lastSyncError}
                            </span>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Initial 1-Click Pull Setup */}
            <Card className="border-border bg-card shadow-sm">
                <CardHeader className="pb-3">
                    <div className="flex items-center gap-2 text-primary font-semibold text-base">
                        <DownloadCloud className="h-5 w-5" />
                        {t("pullTitle")}
                    </div>
                    <CardDescription className="text-xs">
                        {t("pullDesc")}
                    </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="cloudUrl"
                                className="text-xs font-medium"
                            >
                                {t("cloudUrlLabel")}
                            </Label>
                            <Input
                                id="cloudUrl"
                                placeholder={t("cloudUrlPlaceholder")}
                                value={cloudUrl}
                                onChange={e => setCloudUrl(e.target.value)}
                                className="h-9 text-xs font-mono"
                            />
                        </div>

                        <div className="space-y-1.5">
                            <Label
                                htmlFor="tenantId"
                                className="text-xs font-medium"
                            >
                                {t("tenantIdLabel")}
                            </Label>
                            <Input
                                id="tenantId"
                                placeholder={t("tenantIdPlaceholder")}
                                value={tenantId}
                                onChange={e => setTenantId(e.target.value)}
                                className="h-9 text-xs font-mono"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <Label
                                htmlFor="token"
                                className="text-xs font-medium"
                            >
                                {t("tokenLabel")}
                            </Label>
                            <Input
                                id="token"
                                type="password"
                                placeholder={t("tokenPlaceholder")}
                                value={token}
                                onChange={e => setToken(e.target.value)}
                                className="h-9 text-xs font-mono"
                            />
                        </div>

                        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border/60">
                            <div className="space-y-0.5">
                                <Label className="text-xs font-medium flex items-center gap-1.5">
                                    <ImageIcon className="h-3.5 w-3.5 text-primary" />
                                    {t("precacheLabel")}
                                </Label>
                                <p className="text-[11px] text-muted-foreground">
                                    {t("precacheHint")}
                                </p>
                            </div>
                            <ToggleSwitch
                                checked={downloadImages}
                                onChange={setDownloadImages}
                            />
                        </div>
                    </div>

                    {lastSyncResult && (
                        <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-900 dark:text-emerald-200 flex items-start gap-2.5">
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                            <div>
                                <p className="font-semibold">
                                    {t("pullSuccessTitle", {
                                        tenantName:
                                            lastSyncResult.tenantName ?? "",
                                    })}
                                </p>
                                <p className="text-muted-foreground mt-0.5">
                                    {t("pullSuccessDesc", {
                                        statementsCount:
                                            lastSyncResult.statementsExecuted ??
                                            0,
                                        imagesCount:
                                            lastSyncResult.imagesCachedCount ??
                                            0,
                                    })}
                                </p>
                            </div>
                        </div>
                    )}

                    <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-border/60">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <ShieldCheck className="h-4 w-4 text-emerald-600" />
                            <span>{t("safetyNote")}</span>
                        </div>

                        <Button
                            onClick={handleInitialPull}
                            disabled={isPulling}
                            className="w-full sm:w-auto h-9 gap-2 text-xs font-semibold bg-primary text-primary-foreground"
                        >
                            {isPulling ? (
                                <>
                                    <RestorchSpinner className="h-4 w-4 " />
                                    {t("fetchingBtn")}
                                </>
                            ) : (
                                <>
                                    <Zap className="h-4 w-4" />
                                    {t("fetchAllBtn")}
                                </>
                            )}
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Background Auto-Sync Settings */}
            <Card className="border-border bg-card shadow-sm">
                <CardHeader className="pb-3">
                    <CardTitle className="text-base font-semibold">
                        {t("autoSyncTitle")}
                    </CardTitle>
                    <CardDescription className="text-xs">
                        {t("autoSyncDesc")}
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/40 border border-border/60">
                        <div className="space-y-0.5">
                            <div className="text-xs font-semibold text-foreground">
                                {t("enableAutoSyncTitle")}
                            </div>
                            <div className="text-xs text-muted-foreground">
                                {t("enableAutoSyncHint")}
                            </div>
                        </div>
                        <ToggleSwitch
                            checked={autoSync}
                            onChange={handleToggleAutoSync}
                            disabled={isUpdatingConfig}
                        />
                    </div>

                    <div className="flex items-start gap-2.5 p-3 rounded-lg bg-blue-500/10 border border-blue-500/20 text-xs text-blue-900 dark:text-blue-200">
                        <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                        <div>
                            <p className="font-medium">
                                {t("resilienceTitle")}
                            </p>
                            <p className="text-muted-foreground mt-0.5">
                                {t("resilienceBody")}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
