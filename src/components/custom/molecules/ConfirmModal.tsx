"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ConfirmModalRequest = {
    title: string;
    body: string;
    confirmLabel?: string;
    cancelLabel?: string;
    danger?: boolean;
};

type PendingConfirm = ConfirmModalRequest & {
    resolve: (ok: boolean) => void;
};

export function ConfirmModal({
    open,
    title,
    body,
    confirmLabel,
    cancelLabel,
    danger = false,
    onConfirm,
    onCancel,
}: ConfirmModalRequest & {
    open: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}) {
    const tCommon = useTranslations("common");
    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-modal-title"
            onClick={onCancel}
        >
            <div
                className="w-full max-w-sm space-y-4 rounded-2xl border border-hairline bg-card p-5 shadow-xl animate-in fade-in zoom-in duration-200"
                onClick={e => e.stopPropagation()}
            >
                <div>
                    <h3
                        id="confirm-modal-title"
                        className="text-[15px] font-semibold text-foreground"
                    >
                        {title}
                    </h3>
                    <p className="mt-2 text-[13px] leading-relaxed text-slate-gray">
                        {body}
                    </p>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                    <Button
                        type="button"
                        variant="ghost"
                        onClick={onCancel}
                        className="h-9 rounded-lg text-[13px]"
                    >
                        {cancelLabel ?? tCommon("cancel")}
                    </Button>
                    <Button
                        type="button"
                        onClick={onConfirm}
                        className={cn(
                            "h-9 rounded-lg px-5 text-[13px] text-white",
                            danger
                                ? "bg-rose-600 hover:bg-rose-700"
                                : "bg-brand hover:bg-brand-deep",
                        )}
                    >
                        {confirmLabel ?? tCommon("ok")}
                    </Button>
                </div>
            </div>
        </div>
    );
}

/** Promise-based confirm using the app modal (replaces window.confirm). */
export function useConfirmModal() {
    const [pending, setPending] = useState<PendingConfirm | null>(null);
    const pendingRef = useRef<PendingConfirm | null>(null);

    const close = useCallback((ok: boolean) => {
        const current = pendingRef.current;
        pendingRef.current = null;
        setPending(null);
        current?.resolve(ok);
    }, []);

    const confirm = useCallback((request: ConfirmModalRequest) => {
        return new Promise<boolean>(resolve => {
            const next: PendingConfirm = { ...request, resolve };
            pendingRef.current = next;
            setPending(next);
        });
    }, []);

    const dialog = (
        <ConfirmModal
            open={Boolean(pending)}
            title={pending?.title ?? ""}
            body={pending?.body ?? ""}
            confirmLabel={pending?.confirmLabel}
            cancelLabel={pending?.cancelLabel}
            danger={pending?.danger}
            onConfirm={() => close(true)}
            onCancel={() => close(false)}
        />
    );

    return { confirm, dialog };
}
