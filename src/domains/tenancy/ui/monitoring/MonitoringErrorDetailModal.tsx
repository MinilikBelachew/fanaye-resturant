"use client";

import { useTranslations } from "next-intl";
import { Copy, X } from "lucide-react";
import { severityBadge } from "./monitoringFormatters";
import type { SystemMonitoringState } from "./useSystemMonitoring";

interface MonitoringErrorDetailModalProps {
    selectedDetail: NonNullable<SystemMonitoringState["selectedDetail"]>;
    copiedStack: boolean;
    updatingStatus: boolean;
    onClose: () => void;
    onCopyStack: (text?: string | null) => void;
    onUpdateErrorStatus: (
        id: string,
        status: "OPEN" | "ACKNOWLEDGED" | "RESOLVED",
    ) => void;
}

export function MonitoringErrorDetailModal({
    selectedDetail,
    copiedStack,
    updatingStatus,
    onClose,
    onCopyStack,
    onUpdateErrorStatus,
}: MonitoringErrorDetailModalProps) {
    const t = useTranslations("superAdmin.monitoring");
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl dark:border-stone-800 dark:bg-stone-900">
                <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4 dark:border-stone-800">
                    <div className="flex items-center gap-2">
                        <span
                            className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${severityBadge(selectedDetail.severity)}`}
                        >
                            {selectedDetail.severity}
                        </span>
                        <span className="font-mono text-xs text-stone-500">
                            {selectedDetail.source} ·{" "}
                            {selectedDetail.occurrenceCount}x
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1 hover:bg-stone-100 dark:hover:bg-stone-800"
                    >
                        <X className="h-4 w-4" />
                    </button>
                </div>

                <div className="space-y-4 overflow-y-auto p-5 text-sm">
                    <div>
                        <div className="text-xs uppercase text-stone-500">
                            {t("detailModal.message")}
                        </div>
                        <div className="mt-1 font-medium text-stone-900 dark:text-stone-100">
                            {selectedDetail.message}
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 rounded-xl bg-stone-50 p-3 text-xs dark:bg-stone-950">
                        <div>
                            <span className="text-stone-500">
                                {t("detailModal.endpoint")}{" "}
                            </span>
                            <span className="font-mono">
                                {selectedDetail.method}{" "}
                                {selectedDetail.path || "—"}
                            </span>
                        </div>
                        <div>
                            <span className="text-stone-500">
                                {t("detailModal.code")}{" "}
                            </span>
                            <span className="font-mono">
                                {selectedDetail.errorCode || "—"} (
                                {selectedDetail.statusCode ?? "—"})
                            </span>
                        </div>
                        <div>
                            <span className="text-stone-500">
                                {t("detailModal.tenant")}{" "}
                            </span>
                            <span>
                                {selectedDetail.tenantName ||
                                    t("errors.globalScope")}
                                {selectedDetail.branchName
                                    ? ` · ${selectedDetail.branchName}`
                                    : ""}
                            </span>
                        </div>
                        <div>
                            <span className="text-stone-500">
                                {t("detailModal.user")}{" "}
                            </span>
                            <span>
                                {selectedDetail.userDisplayName ||
                                    selectedDetail.userContact ||
                                    "—"}
                            </span>
                        </div>
                    </div>

                    {selectedDetail.stackTrace && (
                        <div>
                            <div className="mb-1 flex items-center justify-between">
                                <span className="text-xs uppercase text-stone-500">
                                    {t("detailModal.stackTrace")}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        onCopyStack(selectedDetail.stackTrace)
                                    }
                                    className="inline-flex items-center gap-1 text-xs text-stone-600 hover:text-stone-900 dark:text-stone-400"
                                >
                                    <Copy className="h-3 w-3" />
                                    {copiedStack
                                        ? t("detailModal.copied")
                                        : t("detailModal.copy")}
                                </button>
                            </div>
                            <pre className="max-h-64 overflow-auto rounded-xl bg-stone-950 p-3 font-mono text-xs text-stone-100">
                                {selectedDetail.stackTrace}
                            </pre>
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-stone-200 px-5 py-3 dark:border-stone-800">
                    {selectedDetail.status !== "ACKNOWLEDGED" && (
                        <button
                            type="button"
                            disabled={updatingStatus}
                            onClick={() =>
                                onUpdateErrorStatus(
                                    selectedDetail.id,
                                    "ACKNOWLEDGED",
                                )
                            }
                            className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100"
                        >
                            {t("detailModal.acknowledge")}
                        </button>
                    )}
                    {selectedDetail.status !== "RESOLVED" ? (
                        <button
                            type="button"
                            disabled={updatingStatus}
                            onClick={() =>
                                onUpdateErrorStatus(
                                    selectedDetail.id,
                                    "RESOLVED",
                                )
                            }
                            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                        >
                            {t("detailModal.markResolved")}
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled={updatingStatus}
                            onClick={() =>
                                onUpdateErrorStatus(selectedDetail.id, "OPEN")
                            }
                            className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium"
                        >
                            {t("detailModal.reopen")}
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
