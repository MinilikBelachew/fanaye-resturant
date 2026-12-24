"use client";

import { useTranslations } from "next-intl";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type {
    BulkConfirmState,
    ForceErrorModalState,
} from "./dailyCloseHelpers";

type DailyCloseDialogsProps = {
    bulkConfirm: BulkConfirmState | null;
    bulkActing: "tables" | "kitchen" | null;
    onDismissBulkConfirm: () => void;
    onConfirmForceBulk: () => void;
    forceError: ForceErrorModalState | null;
    onDismissForceError: () => void;
};

export function DailyCloseDialogs({
    bulkConfirm,
    bulkActing,
    onDismissBulkConfirm,
    onConfirmForceBulk,
    forceError,
    onDismissForceError,
}: DailyCloseDialogsProps) {
    const t = useTranslations("managerDailyClose");

    return (
        <>
            <Dialog
                open={Boolean(bulkConfirm)}
                onOpenChange={open => {
                    if (!open && !bulkActing) onDismissBulkConfirm();
                }}
            >
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>
                            {bulkConfirm?.kind === "kitchen"
                                ? t("bulkCancelAllTitle")
                                : t("bulkCloseAllTitle")}
                        </DialogTitle>
                        <DialogDescription>
                            {bulkConfirm?.kind === "kitchen"
                                ? t("bulkCancelTicketsConfirm", {
                                      count: bulkConfirm?.count ?? 0,
                                  })
                                : t("bulkCloseTablesConfirm", {
                                      count: bulkConfirm?.count ?? 0,
                                  })}
                        </DialogDescription>
                    </DialogHeader>
                    <p className="mt-3 text-[12px] leading-snug text-slate-gray">
                        {bulkConfirm?.kind === "kitchen"
                            ? t("bulkCancelAllHint")
                            : t("bulkCloseAllHint")}
                    </p>
                    <DialogFooter className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-end">
                        <button
                            type="button"
                            disabled={Boolean(bulkActing)}
                            onClick={onDismissBulkConfirm}
                            className="h-10 rounded-full border border-hairline px-4 text-[13px] font-medium disabled:opacity-50"
                        >
                            {t("bulkDialogCancel")}
                        </button>
                        <button
                            type="button"
                            disabled={Boolean(bulkActing)}
                            onClick={onConfirmForceBulk}
                            className={cn(
                                "h-10 rounded-full px-4 text-[13px] font-semibold text-white shadow-sm disabled:opacity-50",
                                bulkConfirm?.kind === "kitchen"
                                    ? "bg-destructive hover:bg-destructive/90"
                                    : "bg-foreground text-background hover:bg-foreground/90",
                            )}
                        >
                            {bulkConfirm?.kind === "kitchen"
                                ? t("bulkCancelAll")
                                : t("bulkCloseAll")}
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog
                open={Boolean(forceError)}
                onOpenChange={open => {
                    if (!open) onDismissForceError();
                }}
            >
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>
                            {forceError?.title ?? t("forceErrorGenericTitle")}
                        </DialogTitle>
                        <DialogDescription>
                            {forceError?.body ?? t("errorForceAction")}
                        </DialogDescription>
                    </DialogHeader>
                    {forceError?.hint ? (
                        <p className="mt-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-[12px] leading-snug text-amber-950 dark:text-amber-100">
                            {forceError.hint}
                        </p>
                    ) : null}
                    <DialogFooter className="mt-5">
                        <button
                            type="button"
                            onClick={onDismissForceError}
                            className="h-10 w-full rounded-full bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 sm:w-auto"
                        >
                            {t("forceErrorDismiss")}
                        </button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
