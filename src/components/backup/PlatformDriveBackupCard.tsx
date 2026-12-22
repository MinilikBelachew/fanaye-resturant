"use client";

import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { useSearchParams } from "next/navigation";
import {
    AlertTriangle,
    CheckCircle2,
    CloudUpload,
    ExternalLink,
    FolderOpen,
    HardDrive,
    KeyRound,
    Link2,
    RefreshCw,
    Send,
    ShieldCheck,
    Terminal,
    Unlink,
    XCircle,
} from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    type PlatformBackupInterval,
    useDisconnectPlatformDriveBackupMutation,
    useGetPlatformDriveAuthUrlMutation,
    useGetPlatformDriveBackupStatusQuery,
    useRunPlatformDriveBackupNowMutation,
    useTestPlatformDriveTelegramMutation,
    useUpdatePlatformDriveBackupSettingsMutation,
} from "@/context/services/backupApi";
import { asApiError } from "@/lib/apiError";
import { cn } from "@/lib/utils";

function formatBytes(bytes: number | null | undefined): string {
    if (!bytes || bytes <= 0) return "0 B";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function PlatformDriveBackupCard() {
    const locale = useLocale();
    const isAm = locale === "am";
    const searchParams = useSearchParams();

    const { data, isLoading, isFetching, refetch } =
        useGetPlatformDriveBackupStatusQuery();
    const [getAuthUrl, { isLoading: gettingUrl }] =
        useGetPlatformDriveAuthUrlMutation();
    const [saveSettings, { isLoading: savingSettings }] =
        useUpdatePlatformDriveBackupSettingsMutation();
    const [runBackupNow, { isLoading: runningBackup }] =
        useRunPlatformDriveBackupNowMutation();
    const [disconnectDrive, { isLoading: disconnecting }] =
        useDisconnectPlatformDriveBackupMutation();
    const [testTelegram, { isLoading: testingTelegram }] =
        useTestPlatformDriveTelegramMutation();

    const [enabled, setEnabled] = useState<boolean | null>(null);
    const [interval, setIntervalVal] = useState<PlatformBackupInterval | null>(
        null,
    );
    const [sendHour, setSendHour] = useState<number | null>(null);
    const [retentionCount, setRetentionCount] = useState<number | null>(null);
    const [encryptBackups, setEncryptBackups] = useState<boolean | null>(null);
    const [telegramChatId, setTelegramChatId] = useState<string | null>(null);
    const [showRestoreGuide, setShowRestoreGuide] = useState(false);
    const [banner, setBanner] = useState<{
        type: "success" | "error";
        text: string;
    } | null>(null);

    useEffect(() => {
        const state = searchParams.get("gdrive");
        if (state === "connected") {
            setBanner({
                type: "success",
                text: isAm
                    ? "Google Drive በተሳካ ሁኔታ ተገናኝቷል!"
                    : "Google Drive connected successfully! You can now run a full database backup.",
            });
            void refetch();
        } else if (state === "error") {
            const msg = searchParams.get("msg") || "Google Drive OAuth failed.";
            setBanner({ type: "error", text: msg });
        }
    }, [searchParams, isAm, refetch]);

    const curEnabled = enabled ?? data?.enabled ?? false;
    const curInterval = interval ?? data?.interval ?? "DAILY";
    const curHour = sendHour ?? data?.sendHour ?? 3;
    const curRetention = retentionCount ?? data?.retentionCount ?? 14;
    const curEncrypt = encryptBackups ?? data?.encryptBackups ?? true;
    const curChatId = telegramChatId ?? data?.telegramChatId ?? "";

    async function handleConnect() {
        setBanner(null);
        try {
            const res = await getAuthUrl({ locale }).unwrap();
            window.location.href = res.url;
        } catch (err) {
            setBanner({
                type: "error",
                text:
                    asApiError(err).data?.message ||
                    "Could not start Google Drive sign-in.",
            });
        }
    }

    async function handleDisconnect() {
        setBanner(null);
        try {
            await disconnectDrive().unwrap();
            setBanner({
                type: "success",
                text: "Google Drive disconnected.",
            });
        } catch (err) {
            setBanner({
                type: "error",
                text:
                    asApiError(err).data?.message ||
                    "Could not disconnect Google Drive.",
            });
        }
    }

    async function handleSave() {
        setBanner(null);
        try {
            await saveSettings({
                enabled: curEnabled,
                interval: curInterval,
                sendHour: curHour,
                retentionCount: curRetention,
                encryptBackups: curEncrypt,
                telegramChatId: curChatId,
            }).unwrap();
            setBanner({
                type: "success",
                text: isAm
                    ? "የሙሉ ዳታቤዝ ባክአፕ ቅንብሮች ተቀምጠዋል።"
                    : "Platform Google Drive backup settings saved.",
            });
        } catch (err) {
            setBanner({
                type: "error",
                text:
                    asApiError(err).data?.message ||
                    "Failed to save Google Drive backup settings.",
            });
        }
    }

    async function handleTestTelegram() {
        setBanner(null);
        try {
            const res = await testTelegram({
                telegramChatId: curChatId,
            }).unwrap();
            setBanner({
                type: "success",
                text: `Test Telegram alert sent to Chat ID ${res.chatId}!`,
            });
        } catch (err) {
            setBanner({
                type: "error",
                text:
                    asApiError(err).data?.message ||
                    "Could not send test Telegram alert.",
            });
        }
    }

    async function handleBackupNow() {
        setBanner(null);
        try {
            const res = await runBackupNow().unwrap();
            setBanner({
                type: "success",
                text: `Full DB backup uploaded to Google Drive: ${res.backup.fileName} (${formatBytes(res.backup.sizeBytes)})`,
            });
        } catch (err) {
            setBanner({
                type: "error",
                text:
                    asApiError(err).data?.message ||
                    "Full database backup failed.",
            });
        }
    }

    return (
        <Card className="mb-6 border-primary/20 shadow-sm">
            <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <HardDrive className="size-5 text-primary" />
                        <CardTitle className="text-base sm:text-lg">
                            {isAm
                                ? "ሙሉ የፕላትፎርም ዳታቤዝ ባክአፕ (Google Drive)"
                                : "Full Platform Database Backup (Google Drive)"}
                        </CardTitle>
                        {data?.connected ? (
                            <Badge className="bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300">
                                <CheckCircle2 className="mr-1 size-3" />
                                {isAm ? "ተገናኝቷል" : "Connected"}
                            </Badge>
                        ) : (
                            <Badge variant="secondary">
                                {isAm ? "አልተገናኘም" : "Not connected"}
                            </Badge>
                        )}
                        {data?.encryptionConfigured && curEncrypt ? (
                            <Badge
                                variant="outline"
                                className="border-amber-500/30 text-amber-700 dark:text-amber-300"
                            >
                                <KeyRound className="mr-1 size-3" />
                                AES-256
                            </Badge>
                        ) : null}
                    </div>
                    <CardDescription>
                        {isAm
                            ? "ሙሉውን የRestorch ዳታቤዝ (ሁሉም ሬስቶራንቶች፣ ተጠቃሚዎች እና ቅንብሮች) እንደ አንድ ፋይል ወደ Google Drive ያስቀምጣል — አዲስ ሰርቨር ላይ በቀላሉ ለመመለስ።"
                            : "Dumps the entire Restorch PostgreSQL database (all tenants, users, migrations & settings) as a single encrypted file to your Google Drive for fast full-server disaster recovery."}
                    </CardDescription>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void refetch()}
                        disabled={isLoading || isFetching}
                    >
                        <RefreshCw
                            className={cn(
                                "size-4",
                                isFetching && "animate-spin",
                            )}
                        />
                    </Button>
                    {data?.connected ? (
                        <>
                            <Button
                                size="sm"
                                onClick={() => void handleBackupNow()}
                                disabled={runningBackup || data.isRunning}
                                className="gap-1.5"
                            >
                                {runningBackup || data.isRunning ? (
                                    <RestorchSpinner className="size-3.5" />
                                ) : (
                                    <CloudUpload className="size-4" />
                                )}
                                {runningBackup || data.isRunning
                                    ? isAm
                                        ? "በመቅዳት ላይ..."
                                        : "Backing up..."
                                    : isAm
                                      ? "አሁን ሙሉ ባክአፕ ውሰድ"
                                      : "Backup Full DB Now"}
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => void handleDisconnect()}
                                disabled={disconnecting}
                                className="gap-1.5 text-destructive hover:text-destructive"
                            >
                                <Unlink className="size-3.5" />
                                {isAm ? "አቋርጥ" : "Disconnect"}
                            </Button>
                        </>
                    ) : (
                        <Button
                            size="sm"
                            onClick={() => void handleConnect()}
                            disabled={
                                gettingUrl ||
                                !data?.oauthConfigured ||
                                isLoading
                            }
                            className="gap-1.5"
                        >
                            {gettingUrl ? (
                                <RestorchSpinner className="size-3.5" />
                            ) : (
                                <Link2 className="size-4" />
                            )}
                            {isAm
                                ? "Google Drive አገናኝ"
                                : "Connect Google Drive"}
                        </Button>
                    )}
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                {banner ? (
                    <div
                        className={cn(
                            "flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-medium",
                            banner.type === "success"
                                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                                : "border-destructive/30 bg-destructive/10 text-destructive",
                        )}
                    >
                        {banner.type === "success" ? (
                            <CheckCircle2 className="size-4 shrink-0" />
                        ) : (
                            <AlertTriangle className="size-4 shrink-0" />
                        )}
                        <span className="min-w-0 break-words">
                            {banner.text}
                        </span>
                    </div>
                ) : null}

                {data && !data.oauthConfigured ? (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200">
                        Missing <code>GDRIVE_BACKUP_CLIENT_ID</code> /{" "}
                        <code>GDRIVE_BACKUP_CLIENT_SECRET</code> in backend{" "}
                        <code>.env</code>. Add them and restart the backend to
                        enable Google Drive connection.
                    </div>
                ) : null}

                {data && !data.pgDumpAvailable ? (
                    <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                        <code>pg_dump</code> was not detected on this server.
                        Install <code>postgresql-client</code> (or set{" "}
                        <code>PG_DUMP_BIN</code>).
                    </div>
                ) : null}

                {data?.connected ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline bg-secondary/30 px-3.5 py-2.5 text-xs">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                            <span>
                                <span className="text-muted-foreground">
                                    Account:{" "}
                                </span>
                                <strong>{data.email || "Connected"}</strong>
                            </span>
                            <span>
                                <span className="text-muted-foreground">
                                    Folder:{" "}
                                </span>
                                <strong>{data.folderName}</strong>
                            </span>
                            {data.lastBackupAt ? (
                                <span>
                                    <span className="text-muted-foreground">
                                        Last backup:{" "}
                                    </span>
                                    <strong>
                                        {new Date(
                                            data.lastBackupAt,
                                        ).toLocaleString()}
                                    </strong>{" "}
                                    ({formatBytes(data.lastBackupSizeBytes)})
                                </span>
                            ) : null}
                        </div>
                        {data.folderUrl ? (
                            <a
                                href={data.folderUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                            >
                                <FolderOpen className="size-3.5" />
                                Open Drive Folder
                                <ExternalLink className="size-3" />
                            </a>
                        ) : null}
                    </div>
                ) : null}

                {/* Schedule & Alert Settings */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                    <div className="space-y-1.5">
                        <Label className="text-xs">Auto Schedule</Label>
                        <Select
                            value={curEnabled ? curInterval : "MANUAL"}
                            onValueChange={val => {
                                const v = val as PlatformBackupInterval;
                                setIntervalVal(v);
                                setEnabled(v !== "MANUAL");
                            }}
                        >
                            <SelectTrigger className="h-9 text-xs">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="EVERY_6_HOURS">
                                    Every 6 hours
                                </SelectItem>
                                <SelectItem value="TWICE_DAILY">
                                    Twice daily (12h)
                                </SelectItem>
                                <SelectItem value="DAILY">Daily</SelectItem>
                                <SelectItem value="WEEKLY">
                                    Weekly (Sunday)
                                </SelectItem>
                                <SelectItem value="MANUAL">
                                    Manual only
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-xs">Run Hour (EAT 0–23)</Label>
                        <Input
                            type="number"
                            min={0}
                            max={23}
                            value={curHour}
                            onChange={e =>
                                setSendHour(
                                    Math.max(
                                        0,
                                        Math.min(
                                            23,
                                            Number(e.target.value) || 0,
                                        ),
                                    ),
                                )
                            }
                            className="h-9 text-xs"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-xs">Keep Last N Backups</Label>
                        <Input
                            type="number"
                            min={3}
                            max={90}
                            value={curRetention}
                            onChange={e =>
                                setRetentionCount(
                                    Math.max(
                                        3,
                                        Math.min(
                                            90,
                                            Number(e.target.value) || 14,
                                        ),
                                    ),
                                )
                            }
                            className="h-9 text-xs"
                        />
                    </div>

                    <div className="space-y-1.5">
                        <Label className="text-xs">
                            Admin Telegram Chat ID (optional)
                        </Label>
                        <div className="flex items-center gap-1.5">
                            <Input
                                placeholder="e.g. 123456789"
                                value={curChatId}
                                onChange={e =>
                                    setTelegramChatId(e.target.value)
                                }
                                className="h-9 text-xs"
                            />
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => void handleTestTelegram()}
                                disabled={testingTelegram || !curChatId.trim()}
                                className="h-9 shrink-0 px-2.5 text-xs"
                                title="Send a test Telegram alert to this Chat ID"
                            >
                                <Send className="size-3.5" />
                            </Button>
                        </div>
                    </div>

                    <div className="flex items-end gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEncryptBackups(!curEncrypt)}
                            disabled={!data?.encryptionConfigured}
                            className="h-9 gap-1 text-xs"
                            title="Encrypt backups with PLATFORM_BACKUP_ENCRYPTION_KEY"
                        >
                            <ShieldCheck className="size-3.5" />
                            {curEncrypt && data?.encryptionConfigured
                                ? "Encrypted"
                                : "Plain"}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => void handleSave()}
                            disabled={savingSettings}
                            className="h-9 flex-1 text-xs"
                        >
                            {savingSettings ? "Saving..." : "Save"}
                        </Button>
                    </div>
                </div>

                {/* Recent Full Backups */}
                {data && data.history.length > 0 ? (
                    <div className="space-y-2">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                            Recent Full Server Backups
                        </p>
                        <div className="divide-y divide-hairline rounded-xl border border-hairline">
                            {data.history.slice(0, 6).map(item => (
                                <div
                                    key={item.id}
                                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
                                >
                                    <div className="flex min-w-0 items-center gap-2">
                                        {item.status === "SUCCESS" ? (
                                            <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" />
                                        ) : (
                                            <XCircle className="size-3.5 shrink-0 text-destructive" />
                                        )}
                                        <span className="truncate font-mono font-medium">
                                            {item.fileName}
                                        </span>
                                        <Badge
                                            variant="secondary"
                                            className="text-[10px]"
                                        >
                                            {item.triggeredBy}
                                        </Badge>
                                        {item.encrypted ? (
                                            <Badge
                                                variant="outline"
                                                className="text-[10px]"
                                            >
                                                AES-256
                                            </Badge>
                                        ) : null}
                                    </div>
                                    <div className="flex items-center gap-3 text-muted-foreground">
                                        {item.status === "SUCCESS" ? (
                                            <span>
                                                {formatBytes(item.sizeBytes)} ·{" "}
                                                {(
                                                    item.durationMs / 1000
                                                ).toFixed(1)}
                                                s
                                            </span>
                                        ) : (
                                            <span className="max-w-xs truncate text-destructive">
                                                {item.error}
                                            </span>
                                        )}
                                        <span>
                                            {new Date(
                                                item.createdAt,
                                            ).toLocaleString()}
                                        </span>
                                        {item.webViewLink ? (
                                            <a
                                                href={item.webViewLink}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                                            >
                                                Drive
                                                <ExternalLink className="size-3" />
                                            </a>
                                        ) : null}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : null}

                {/* Restore Guide Toggle */}
                <div className="border-t border-hairline pt-2">
                    <button
                        type="button"
                        onClick={() => setShowRestoreGuide(v => !v)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
                    >
                        <Terminal className="size-3.5" />
                        {showRestoreGuide
                            ? "Hide new-server restore commands"
                            : "How to restore this backup on a new server"}
                    </button>
                    {showRestoreGuide ? (
                        <pre className="mt-2 overflow-x-auto rounded-xl bg-muted p-3 text-[11px] leading-relaxed text-foreground">
                            {`# 1. Download restorch_full_YYYY-MM-DD.dump.enc from Google Drive to the new VPS
# 2. Decrypt using your PLATFORM_BACKUP_ENCRYPTION_KEY:
openssl enc -d -aes-256-cbc -pbkdf2 -iter 100000 -md sha256 \\
  -in restorch_full_YYYY-MM-DD.dump.enc \\
  -out restorch_full.dump \\
  -pass pass:YOUR_PLATFORM_BACKUP_ENCRYPTION_KEY

# 3. Restore the entire database into Postgres 17:
docker exec -i restaurant-postgres pg_restore \\
  --clean --if-exists --no-owner -U "$DATABASE_USERNAME" -d "$DATABASE_NAME" \\
  < restorch_full.dump`}
                        </pre>
                    ) : null}
                </div>
            </CardContent>
        </Card>
    );
}
