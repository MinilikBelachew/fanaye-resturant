"use client";
import { asApiError } from "@/lib/apiError";

import { useRef, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    AlertTriangle,
    ArrowUpRight,
    CheckCircle2,
    Database,
    Download,
    FileCheck2,
    HardDriveDownload,
    Info,
    RefreshCw,
    Send,
    ShieldCheck,
    TableProperties,
    Trash2,
    Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    BackupPreviewResponse,
    useGetOwnerBackupStatusQuery,
    usePreviewBackupMutation,
    useRestoreMyBackupMutation,
    useSendBackupToMyTelegramMutation,
    useUnlinkMyTelegramMutation,
} from "@/context/services/backupApi";
import { useAppSelector } from "@/context/hooks";
import { API_BASE_URL } from "@/context/env";
import { cn } from "@/lib/utils";

interface OwnerBackupSectionProps {
    compact?: boolean;
    showHeader?: boolean;
}

export default function OwnerBackupSection({
    compact = false,
    showHeader = true,
}: OwnerBackupSectionProps) {
    const t = useTranslations("settings.ownerBackup");
    const { data: status, isLoading, refetch } = useGetOwnerBackupStatusQuery();
    const [sendToTelegram, { isLoading: isSending }] =
        useSendBackupToMyTelegramMutation();
    const [unlinkTelegram, { isLoading: isUnlinking }] =
        useUnlinkMyTelegramMutation();
    const [previewBackup, { isLoading: isInspecting }] =
        usePreviewBackupMutation();
    const [restoreBackup, { isLoading: isRestoring }] =
        useRestoreMyBackupMutation();
    const accessToken = useAppSelector(state => state.identity.accessToken);

    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewData, setPreviewData] =
        useState<BackupPreviewResponse | null>(null);
    const [previewError, setPreviewError] = useState<string | null>(null);

    // Modals
    const [isRestoreModalOpen, setIsRestoreModalOpen] = useState(false);
    const [isUnlinkModalOpen, setIsUnlinkModalOpen] = useState(false);
    const [messageModal, setMessageModal] = useState<{
        open: boolean;
        type: "success" | "error" | "info";
        title: string;
        message: string;
    }>({
        open: false,
        type: "info",
        title: "",
        message: "",
    });

    const [sendSuccessMsg, setSendSuccessMsg] = useState<string | null>(null);
    const [isDownloading, setIsDownloading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Friendly display names for database tables
    const formatTableName = (name: string): string => {
        return name
            .replace(/_/g, " ")
            .replace(/\b\w/g, char => char.toUpperCase());
    };

    async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0] || null;
        setSelectedFile(file);
        setPreviewData(null);
        setPreviewError(null);

        if (!file) return;

        // Auto-inspect the file to generate preview
        const formData = new FormData();
        formData.append("file", file);

        try {
            const preview = await previewBackup(formData).unwrap();
            setPreviewData(preview);
        } catch (err: unknown) {
            setPreviewError(
                asApiError(err).data?.message || t("inspectErrMsg"),
            );
        }
    }

    async function handleSendTestTelegram() {
        setSendSuccessMsg(null);
        try {
            const res = await sendToTelegram().unwrap();
            setSendSuccessMsg(t("sendSuccessBanner", { sizeKb: res.sizeKb }));
            refetch();
        } catch (err: unknown) {
            setMessageModal({
                open: true,
                type: "error",
                title: t("sendFailTitle"),
                message: asApiError(err).data?.message || t("sendFailMsg"),
            });
        }
    }

    async function handleUnlinkConfirm() {
        try {
            await unlinkTelegram().unwrap();
            setIsUnlinkModalOpen(false);
            setSendSuccessMsg(null);
            refetch();
            setMessageModal({
                open: true,
                type: "success",
                title: t("unlinkSuccessTitle"),
                message: t("unlinkSuccessMsg"),
            });
        } catch (err: unknown) {
            setMessageModal({
                open: true,
                type: "error",
                title: t("unlinkFailTitle"),
                message: asApiError(err).data?.message || t("unlinkFailMsg"),
            });
        }
    }

    async function handleExecuteRestore() {
        if (!selectedFile) return;

        const formData = new FormData();
        formData.append("file", selectedFile);

        try {
            const res = await restoreBackup(formData).unwrap();
            setIsRestoreModalOpen(false);
            setSelectedFile(null);
            setPreviewData(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
            refetch();

            setMessageModal({
                open: true,
                type: "success",
                title: t("restoreSuccessTitle"),
                message: t("restoreSuccessMsg", {
                    tenantName: res.tenantName,
                    statementsCount: res.statementsCount,
                }),
            });
        } catch (err: unknown) {
            setIsRestoreModalOpen(false);
            setMessageModal({
                open: true,
                type: "error",
                title: t("restoreFailTitle"),
                message: asApiError(err).data?.message || t("restoreFailMsg"),
            });
        }
    }

    // Direct manual download
    async function handleDownloadClick() {
        setIsDownloading(true);
        try {
            const downloadUrl = `${API_BASE_URL}/backup/export-download`;
            const headers: Record<string, string> = {};
            if (accessToken) {
                headers["Authorization"] = `Bearer ${accessToken}`;
            }

            const res = await fetch(downloadUrl, {
                method: "GET",
                headers,
                credentials: "include",
            });

            if (!res.ok) {
                let errorMsg = t("downloadErrStatus", { status: res.status });
                try {
                    const json = await res.json();
                    if (json.message) errorMsg = json.message;
                } catch {
                    // ignore
                }
                throw new Error(errorMsg);
            }

            const disposition = res.headers.get("Content-Disposition");
            let filename = "restorch_backup.sql.gz";
            if (disposition && disposition.includes("filename=")) {
                filename = disposition
                    .split("filename=")[1]
                    .replace(/["']/g, "");
            }

            const blob = await res.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            a.remove();
            window.URL.revokeObjectURL(url);
        } catch (err: unknown) {
            setMessageModal({
                open: true,
                type: "error",
                title: t("downloadFailTitle"),
                message: asApiError(err).message || t("downloadFailMsg"),
            });
        } finally {
            setIsDownloading(false);
        }
    }

    return (
        <div className="space-y-4" id="backup-settings">
            {showHeader && (
                <div className="flex items-center justify-between">
                    <div className="space-y-1">
                        <h2 className="text-[14px] font-semibold tracking-tight text-foreground flex items-center gap-2">
                            <Database className="size-4 text-emerald-600" />
                            <span>{t("title")}</span>
                        </h2>
                        <p className="text-[12px] text-slate-gray">
                            {t("subtitle")}
                        </p>
                    </div>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => refetch()}
                        disabled={isLoading}
                        className="h-8 gap-1.5 text-xs text-slate-600 border-slate-200 shrink-0"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isLoading && "animate-spin",
                            )}
                        />
                        {t("refreshBtn")}
                    </Button>
                </div>
            )}

            {/* Top Security Banner */}
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3.5 text-xs text-emerald-800 flex items-start gap-3">
                <ShieldCheck className="size-4 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-0.5">
                    <p className="font-semibold text-emerald-950">
                        {t("securityBannerTitle")}
                    </p>
                    <p className="text-slate-600 text-[11px] leading-relaxed">
                        {t("securityBannerBody")}
                    </p>
                </div>
            </div>

            <div
                className={cn(
                    "grid gap-4",
                    compact ? "grid-cols-1" : "grid-cols-1 md:grid-cols-2",
                )}
            >
                {/* CARD 1: AUTOMATED TELEGRAM BACKUP */}
                <div className="rounded-xl border border-hairline bg-card p-4 sm:p-5 shadow-subtle flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                                <div className="flex size-9 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 font-bold">
                                    <Send className="size-4" />
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-foreground">
                                        {t("telegramCardTitle")}
                                    </h3>
                                    <p className="text-[11px] text-slate-gray">
                                        {t("botHandle", {
                                            username:
                                                status?.botUsername ||
                                                "restorch_backup_bot",
                                        })}
                                    </p>
                                </div>
                            </div>

                            <Badge
                                variant={
                                    status?.telegramLinked
                                        ? "default"
                                        : "secondary"
                                }
                                className={cn(
                                    "text-[10px] font-semibold",
                                    status?.telegramLinked
                                        ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20 border-emerald-500/30"
                                        : "bg-muted text-muted-foreground",
                                )}
                            >
                                {status?.telegramLinked
                                    ? t("statusConnected")
                                    : t("statusNotLinked")}
                            </Badge>
                        </div>

                        <p className="text-[12px] text-slate-gray leading-relaxed">
                            {t.rich("telegramDescRich", {
                                botName: t("telegramBot"),
                                bold: chunks => <b>{chunks}</b>,
                            })}
                        </p>

                        {/* Connection Status Details */}
                        {status?.telegramLinked ? (
                            <div className="rounded-xl bg-muted/40 p-3 text-xs space-y-2 border border-border/40">
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-gray">
                                        {t("telegramUsernameLabel")}
                                    </span>
                                    <span className="font-semibold text-foreground">
                                        @
                                        {status.telegramUsername ||
                                            t("linkedFallback")}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-gray">
                                        {t("chatIdLabel")}
                                    </span>
                                    <span className="font-mono text-muted-foreground text-[11px]">
                                        {status.telegramChatId}
                                    </span>
                                </div>
                                <div className="flex items-center justify-between">
                                    <span className="text-slate-gray">
                                        {t("scheduleLabel")}
                                    </span>
                                    <span className="font-semibold text-foreground">
                                        {t("scheduleDailyValue")}
                                    </span>
                                </div>
                                {status.lastBackupAt && (
                                    <div className="flex items-center justify-between pt-1 border-t border-border/40 text-[11px]">
                                        <span className="text-slate-gray">
                                            {t("lastSentLabel")}
                                        </span>
                                        <span className="text-foreground font-medium">
                                            {t("lastSentValue", {
                                                date: new Date(
                                                    status.lastBackupAt,
                                                ).toLocaleString(),
                                                sizeKb:
                                                    status.lastBackupSizeKb ??
                                                    0,
                                            })}
                                        </span>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="rounded-xl bg-amber-500/10 p-3 text-xs text-amber-900 dark:text-amber-300 space-y-1 border border-amber-500/20">
                                <p className="font-semibold text-[11px]">
                                    {t("connectFastTitle")}
                                </p>
                                <ol className="list-decimal list-inside space-y-0.5 text-[11px] text-muted-foreground">
                                    <li>{t("connectStep1")}</li>
                                    <li>
                                        {t.rich("connectStep2Rich", {
                                            bold: chunks => <b>{chunks}</b>,
                                        })}
                                    </li>
                                    <li>{t("connectStep3")}</li>
                                </ol>
                            </div>
                        )}

                        {sendSuccessMsg && (
                            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/20 p-3 text-xs text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 flex items-center gap-2">
                                <CheckCircle2 className="size-4 text-emerald-600 shrink-0" />
                                <span>{sendSuccessMsg}</span>
                            </div>
                        )}
                    </div>

                    {/* Action Buttons */}
                    <div className="pt-2 border-t border-hairline flex flex-wrap gap-2">
                        {status?.telegramLinked ? (
                            <>
                                <Button
                                    type="button"
                                    onClick={handleSendTestTelegram}
                                    disabled={isSending}
                                    className="flex-1 h-9 gap-1.5 rounded-xl font-semibold text-xs"
                                >
                                    {isSending ? (
                                        <RestorchSpinner className="size-3.5 " />
                                    ) : (
                                        <Send className="size-3.5" />
                                    )}
                                    <span>{t("sendNow")}</span>
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setIsUnlinkModalOpen(true)}
                                    disabled={isUnlinking}
                                    className="h-9 px-3 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200"
                                    title={t("disconnectBot")}
                                >
                                    <Trash2 className="size-3.5" />
                                </Button>
                            </>
                        ) : (
                            <a
                                href={
                                    status?.deepLinkUrl ||
                                    "https://t.me/restorch_backup_bot"
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="w-full"
                            >
                                <Button
                                    type="button"
                                    className="w-full h-9 gap-1.5 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700"
                                >
                                    <span>{t("connectBot")}</span>
                                    <ArrowUpRight className="size-3.5" />
                                </Button>
                            </a>
                        )}
                    </div>
                </div>

                {/* CARD 2: INSTANT DIRECT DOWNLOAD */}
                <div className="rounded-xl border border-hairline bg-card p-4 sm:p-5 shadow-subtle flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 font-bold">
                                <Database className="size-4" />
                            </div>
                            <div>
                                <h3 className="text-xs font-bold text-foreground">
                                    {t("instantArchiveTitle")}
                                </h3>
                                <p className="text-[11px] text-slate-gray">
                                    {t("instantArchiveSubtitle")}
                                </p>
                            </div>
                        </div>

                        <p className="text-[12px] text-slate-gray leading-relaxed">
                            {t("instantArchiveDesc")}
                        </p>

                        <div className="rounded-xl bg-muted/40 p-3 text-xs space-y-2 border border-border/40">
                            <div className="flex items-center justify-between">
                                <span className="text-slate-gray">
                                    {t("tablesIncludedLabel")}
                                </span>
                                <span className="font-semibold text-foreground">
                                    {t("tablesIncludedCount")}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-gray">
                                    {t("format")}
                                </span>
                                <span className="font-mono text-muted-foreground text-[11px]">
                                    {t("pgGzipFormat")}
                                </span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="text-slate-gray">
                                    {t("contentLabel")}
                                </span>
                                <span className="text-foreground text-[11px]">
                                    {t("contentSummary")}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="pt-2 border-t border-hairline">
                        <Button
                            type="button"
                            onClick={handleDownloadClick}
                            disabled={isDownloading}
                            className="w-full h-9 gap-1.5 rounded-xl font-semibold text-xs"
                        >
                            {isDownloading ? (
                                <RestorchSpinner className="size-3.5 " />
                            ) : (
                                <Download className="size-3.5" />
                            )}
                            <span>
                                {isDownloading
                                    ? t("generatingArchive")
                                    : t("downloadArchiveBtn")}
                            </span>
                        </Button>
                    </div>
                </div>
            </div>

            {/* CARD 3: DISASTER RECOVERY, ARCHIVE PREVIEW & RESTORE */}
            <div className="rounded-xl border border-hairline bg-card p-4 sm:p-5 shadow-subtle space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 font-bold">
                            <HardDriveDownload className="size-4" />
                        </div>
                        <div>
                            <h3 className="text-xs font-bold text-foreground">
                                {t("recoveryTitle")}
                            </h3>
                            <p className="text-[11px] text-slate-gray">
                                {t("recoverySubtitle")}
                            </p>
                        </div>
                    </div>

                    {previewData && (
                        <Badge
                            variant={
                                previewData.isTenantMatch ? "default" : "danger"
                            }
                            className={cn(
                                "text-[10px] font-semibold gap-1",
                                previewData.isTenantMatch
                                    ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
                                    : "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30",
                            )}
                        >
                            {previewData.isTenantMatch ? (
                                <>
                                    <ShieldCheck className="size-3" />
                                    {t("restaurantVerified")}
                                </>
                            ) : (
                                <>
                                    <AlertTriangle className="size-3" />
                                    {t("tenantMismatch")}
                                </>
                            )}
                        </Badge>
                    )}
                </div>

                <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-xs text-amber-900 dark:text-amber-300 flex items-start gap-2.5">
                    <AlertTriangle className="size-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-[11px] leading-relaxed">
                        <b>{t("safety")}</b> {t("recoverySafetyNote")}
                    </p>
                </div>

                {/* File Drop / Select Area */}
                <div className="space-y-3">
                    <div className="flex flex-col sm:flex-row items-center gap-3">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".sql,.sql.gz,.gz"
                            onChange={handleFileChange}
                            className="block w-full text-xs text-muted-foreground file:mr-4 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-muted file:text-foreground hover:file:bg-muted/80 cursor-pointer border border-border rounded-xl p-1"
                        />

                        <Button
                            type="button"
                            onClick={() => setIsRestoreModalOpen(true)}
                            disabled={
                                !selectedFile ||
                                !previewData ||
                                isInspecting ||
                                isRestoring
                            }
                            className="w-full sm:w-auto h-9 px-4 gap-1.5 rounded-xl bg-amber-600 text-white font-semibold text-xs hover:bg-amber-700 disabled:opacity-50 shrink-0"
                        >
                            {isRestoring ? (
                                <RestorchSpinner className="size-3.5 " />
                            ) : (
                                <Upload className="size-3.5" />
                            )}
                            <span>{t("restoreData")}</span>
                        </Button>
                    </div>

                    {/* Inspecting state */}
                    {isInspecting && (
                        <div className="rounded-xl border border-dashed border-primary-border bg-primary-soft p-4 flex items-center justify-center gap-2 text-xs text-primary font-medium animate-pulse">
                            <RestorchSpinner className="size-4 " />
                            <span>{t("inspectingArchive")}</span>
                        </div>
                    )}

                    {/* Inspection Error */}
                    {previewError && (
                        <div className="rounded-xl border border-red-200 bg-red-50 dark:bg-red-950/20 dark:border-red-900/50 p-3 text-xs text-red-900 dark:text-red-300 flex items-start gap-2">
                            <AlertTriangle className="size-4 text-red-600 shrink-0 mt-0.5" />
                            <div>
                                <p className="font-semibold">
                                    {t("verificationFailedTitle")}
                                </p>
                                <p className="text-[11px] mt-0.5">
                                    {previewError}
                                </p>
                            </div>
                        </div>
                    )}

                    {/* PRE-IMPORT DATA PREVIEW CARD */}
                    {previewData && (
                        <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3.5 animate-in fade-in slide-in-from-top-1 duration-200">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <FileCheck2 className="size-4 text-emerald-600" />
                                        <span className="font-semibold text-xs text-foreground">
                                            {t("archiveVerifiedBanner", {
                                                name: previewData.tenantName,
                                            })}
                                        </span>
                                    </div>
                                    <p className="text-[11px] text-muted-foreground">
                                        {t("exportedOn", {
                                            date: new Date(
                                                previewData.exportedAt,
                                            ).toLocaleString(),
                                            sizeKb: previewData.fileSizeKb,
                                        })}
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">
                                    <Badge
                                        variant="outline"
                                        className="text-[10px] font-mono"
                                    >
                                        {t("sqlStatementsCount", {
                                            count: previewData.totalStatements,
                                        })}
                                    </Badge>
                                    <Badge className="bg-primary-soft text-primary border-primary-border text-[10px]">
                                        {t("totalRecordsCount", {
                                            count: previewData.totalRecords,
                                        })}
                                    </Badge>
                                </div>
                            </div>

                            {/* Tables Breakdown Grid */}
                            <div className="space-y-2">
                                <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                                    <TableProperties className="size-3.5 text-primary" />
                                    <span>
                                        {t("tablesBreakdownHeading", {
                                            count: previewData.tables.length,
                                        })}
                                    </span>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                                    {previewData.tables.map(table => (
                                        <div
                                            key={table.tableName}
                                            className="rounded-lg border border-border/60 bg-card p-2 text-xs flex items-center justify-between"
                                        >
                                            <span className="text-[11px] font-medium text-foreground truncate pr-1">
                                                {formatTableName(
                                                    table.tableName,
                                                )}
                                            </span>
                                            <Badge
                                                variant="secondary"
                                                className="text-[10px] font-mono px-1.5 py-0 h-4"
                                            >
                                                {table.recordsCount}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ========================================================================= */}
            {/* LOCAL MODAL: CONFIRM RESTORE */}
            {/* ========================================================================= */}
            <Dialog
                open={isRestoreModalOpen}
                onOpenChange={setIsRestoreModalOpen}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600">
                                <AlertTriangle className="size-5" />
                            </div>
                            <div>
                                <DialogTitle>
                                    {t("confirmRestoreTitle")}
                                </DialogTitle>
                                <DialogDescription className="text-xs">
                                    {t("targetRestaurantLabel")}{" "}
                                    <b>
                                        {status?.tenantName ||
                                            t("activeRestaurantFallback")}
                                    </b>
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="space-y-3 py-2 text-xs text-foreground">
                        <p className="leading-relaxed">
                            {t.rich("confirmRestoreBodyRich", {
                                records: previewData?.totalRecords ?? 0,
                                tables: previewData?.tables?.length ?? 0,
                                bold: chunks => <b>{chunks}</b>,
                            })}
                        </p>

                        <div className="rounded-xl bg-muted p-3 space-y-1.5 border font-mono text-[11px]">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("archiveNameLabel")}
                                </span>
                                <span className="font-semibold text-foreground truncate max-w-[200px]">
                                    {selectedFile?.name}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("exportedDateLabel")}
                                </span>
                                <span>
                                    {previewData
                                        ? new Date(
                                              previewData.exportedAt,
                                          ).toLocaleString()
                                        : "—"}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    {t("archiveSizeLabel")}
                                </span>
                                <span>
                                    {t("sizeKbValue", {
                                        sizeKb: previewData?.fileSizeKb ?? 0,
                                    })}
                                </span>
                            </div>
                        </div>

                        <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-2.5 text-[11px] text-amber-900 dark:text-amber-300">
                            <p>{t("confirmRestoreWarning")}</p>
                        </div>
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsRestoreModalOpen(false)}
                            disabled={isRestoring}
                            className="rounded-xl text-xs h-9"
                        >
                            {t("cancelBtn")}
                        </Button>
                        <Button
                            size="sm"
                            onClick={handleExecuteRestore}
                            disabled={isRestoring}
                            className="rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs h-9 gap-1.5"
                        >
                            {isRestoring ? (
                                <>
                                    <RestorchSpinner className="size-3.5 " />
                                    {t("restoringBtn")}
                                </>
                            ) : (
                                <>
                                    <HardDriveDownload className="size-3.5" />
                                    {t("confirmRestoreBtn")}
                                </>
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ========================================================================= */}
            {/* LOCAL MODAL: CONFIRM UNLINK TELEGRAM */}
            {/* ========================================================================= */}
            <Dialog
                open={isUnlinkModalOpen}
                onOpenChange={setIsUnlinkModalOpen}
            >
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <div className="flex items-center gap-2.5">
                            <div className="flex size-9 items-center justify-center rounded-xl bg-rose-500/15 text-rose-600">
                                <Trash2 className="size-5" />
                            </div>
                            <div>
                                <DialogTitle>{t("disconnectBot")}</DialogTitle>
                                <DialogDescription className="text-xs">
                                    @
                                    {status?.telegramUsername ||
                                        t("unlinkModalSubtitleFallback")}
                                </DialogDescription>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="py-2 text-xs text-muted-foreground leading-relaxed">
                        {t("unlinkModalBody")}
                    </div>

                    <DialogFooter>
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsUnlinkModalOpen(false)}
                            disabled={isUnlinking}
                            className="rounded-xl text-xs h-9"
                        >
                            {t("keepConnectedBtn")}
                        </Button>
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={handleUnlinkConfirm}
                            disabled={isUnlinking}
                            className="rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs h-9 gap-1.5"
                        >
                            {isUnlinking ? (
                                <>
                                    <RestorchSpinner className="size-3.5 " />
                                    {t("disconnectingBtn")}
                                </>
                            ) : (
                                t("disconnectConfirmBtn")
                            )}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ========================================================================= */}
            {/* LOCAL MODAL: MESSAGE / ALERT NOTIFICATION */}
            {/* ========================================================================= */}
            <Dialog
                open={messageModal.open}
                onOpenChange={open => setMessageModal(m => ({ ...m, open }))}
            >
                <DialogContent className="max-w-md">
                    <DialogHeader>
                        <div className="flex items-center gap-2.5">
                            <div
                                className={cn(
                                    "flex size-9 items-center justify-center rounded-xl",
                                    messageModal.type === "success" &&
                                        "bg-emerald-500/15 text-emerald-600",
                                    messageModal.type === "error" &&
                                        "bg-rose-500/15 text-rose-600",
                                    messageModal.type === "info" &&
                                        "bg-blue-500/15 text-blue-600",
                                )}
                            >
                                {messageModal.type === "success" ? (
                                    <CheckCircle2 className="size-5" />
                                ) : messageModal.type === "error" ? (
                                    <AlertTriangle className="size-5" />
                                ) : (
                                    <Info className="size-5" />
                                )}
                            </div>
                            <div>
                                <DialogTitle>{messageModal.title}</DialogTitle>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="py-2 text-xs text-foreground leading-relaxed">
                        {messageModal.message}
                    </div>

                    <DialogFooter>
                        <Button
                            size="sm"
                            onClick={() =>
                                setMessageModal(m => ({ ...m, open: false }))
                            }
                            className="rounded-xl text-xs h-9 px-4"
                        >
                            {t("doneBtn")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}
