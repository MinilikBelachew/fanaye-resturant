"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ImageOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { useAppSelector } from "@/context/hooks";
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";

function useReceiptImage(path: string | null | undefined) {
    const accessToken = useAppSelector(state => state.identity.accessToken);
    const rawUrl = path ? (filePublicUrl(path) ?? null) : null;
    const [resolvedUrl, setResolvedUrl] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        if (!rawUrl) {
            setResolvedUrl(null);
            setLoading(false);
            setFailed(false);
            return;
        }

        const needsAuthFetch = rawUrl.includes("/files/");
        if (!needsAuthFetch) {
            setResolvedUrl(rawUrl);
            setLoading(false);
            setFailed(false);
            return;
        }

        let cancelled = false;
        let objectUrl: string | null = null;
        setLoading(true);
        setFailed(false);

        (async () => {
            try {
                const headers: Record<string, string> = {};
                if (accessToken) {
                    headers.Authorization = `Bearer ${accessToken}`;
                }
                const res = await fetch(rawUrl, {
                    headers,
                    credentials: "include",
                });
                if (!res.ok) {
                    throw new Error(`HTTP ${res.status}`);
                }
                const blob = await res.blob();
                if (cancelled) return;
                objectUrl = URL.createObjectURL(blob);
                setResolvedUrl(objectUrl);
                setLoading(false);
            } catch {
                if (!cancelled) {
                    setResolvedUrl(null);
                    setLoading(false);
                    setFailed(true);
                }
            }
        })();

        return () => {
            cancelled = true;
            if (objectUrl) URL.revokeObjectURL(objectUrl);
        };
    }, [rawUrl, accessToken]);

    return { resolvedUrl, loading, failed };
}

export default function PaymentReceiptPreview({
    path,
    label,
}: {
    path?: string | null;
    label: string;
}) {
    const t = useTranslations("managerReports");
    const { resolvedUrl, loading, failed } = useReceiptImage(path);
    const triggerRef = useRef<HTMLButtonElement>(null);
    const [hoverOpen, setHoverOpen] = useState(false);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [hoverPos, setHoverPos] = useState({ top: 0, left: 0 });

    if (!path) {
        return <span>{label}</span>;
    }

    function placeHover() {
        const rect = triggerRef.current?.getBoundingClientRect();
        if (!rect) return;
        const width = 180;
        const left = Math.min(
            Math.max(12, rect.left),
            window.innerWidth - width - 12,
        );
        const top =
            rect.bottom + 8 + 140 > window.innerHeight
                ? Math.max(12, rect.top - 148)
                : rect.bottom + 8;
        setHoverPos({ top, left });
    }

    const previewBody = loading ? (
        <div className="flex h-28 items-center justify-center text-slate-gray">
            <RestorchSpinner className="size-4" />
        </div>
    ) : resolvedUrl && !failed ? (
        <img
            src={resolvedUrl}
            alt={t("cashDetails.receiptPhoto")}
            className="mx-auto max-h-32 w-auto max-w-full object-contain"
        />
    ) : (
        <div className="flex h-28 flex-col items-center justify-center gap-1 text-[11px] text-slate-gray">
            <ImageOff className="size-4 opacity-60" />
            {t("cashDetails.receiptPhotoLoadError")}
        </div>
    );

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                aria-label={t("cashDetails.viewReceiptPhoto")}
                className="cursor-pointer font-mono text-[12px] text-slate-gray underline decoration-dotted underline-offset-2 hover:text-foreground"
                onMouseEnter={() => {
                    placeHover();
                    setHoverOpen(true);
                }}
                onMouseLeave={() => setHoverOpen(false)}
                onFocus={() => {
                    placeHover();
                    setHoverOpen(true);
                }}
                onBlur={() => setHoverOpen(false)}
                onClick={() => {
                    setHoverOpen(false);
                    setDialogOpen(true);
                }}
            >
                {label}
            </button>

            {hoverOpen && typeof document !== "undefined"
                ? createPortal(
                      <div
                          className="pointer-events-none fixed z-40 w-[180px] overflow-hidden rounded-xl border border-hairline bg-card p-1.5 shadow-lg"
                          style={{ top: hoverPos.top, left: hoverPos.left }}
                      >
                          {previewBody}
                      </div>,
                      document.body,
                  )
                : null}

            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent className="max-h-[80vh] max-w-md overflow-hidden p-4">
                    <DialogHeader>
                        <DialogTitle>
                            {t("cashDetails.receiptPhoto")}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="mt-3 max-h-[58vh] overflow-y-auto rounded-xl border border-hairline bg-black/5">
                        {loading ? (
                            <div className="flex h-48 items-center justify-center">
                                <RestorchSpinner className="size-5" />
                            </div>
                        ) : resolvedUrl && !failed ? (
                            <img
                                src={resolvedUrl}
                                alt={t("cashDetails.receiptPhoto")}
                                className="mx-auto h-auto w-full object-contain"
                            />
                        ) : (
                            <div className="flex h-48 flex-col items-center justify-center gap-2 text-[13px] text-slate-gray">
                                <ImageOff className="size-6 opacity-60" />
                                {t("cashDetails.receiptPhotoLoadError")}
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>
        </>
    );
}
