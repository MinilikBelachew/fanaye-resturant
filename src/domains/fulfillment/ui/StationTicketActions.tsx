"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
    useAcknowledgeOrderItemMutation,
    useMarkItemReadyMutation,
    useReportCannotPrepareMutation,
    useRevertCannotPrepareMutation,
    useStartPreparationMutation,
} from "@/context/services/stationsApi";
import {
    isQuickServeWorkflow,
    type StationTicket,
} from "@/domains/fulfillment/domain/stationTicket";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import AssignChefButton from "@/domains/fulfillment/ui/AssignChefButton";

export default function StationTicketActions({
    ticket,
    compact = false,
    overlay = false,
    workflowMode,
}: {
    ticket: StationTicket;
    compact?: boolean;
    overlay?: boolean;
    workflowMode?: string | null;
}) {
    const tQ = useTranslations("stationQueue");
    const t = useTranslations("stationTicket");
    const [acknowledge, { isLoading: acknowledging }] =
        useAcknowledgeOrderItemMutation();
    const [start, { isLoading: starting }] = useStartPreparationMutation();
    const [ready, { isLoading: markingReady }] = useMarkItemReadyMutation();
    const [cannotPrepare, { isLoading: reporting }] =
        useReportCannotPrepareMutation();
    const [revertCannotPrepare, { isLoading: reverting }] =
        useRevertCannotPrepareMutation();

    const [cannotPrepareModal, setCannotPrepareModal] = useState(false);

    const size = compact ? "sm" : "default";
    const body = {
        orderItemId: ticket.orderItemId,
        expectedVersion: ticket.version,
    };
    const busy =
        acknowledging || starting || markingReady || reporting || reverting;
    const label = ticket.itemName || tQ("ticketFallback");
    const quickServe = isQuickServeWorkflow(workflowMode);

    async function run(
        action: () => Promise<unknown>,
        success: string,
        fallback: string,
    ) {
        try {
            await action();
            toast.success(success, label);
        } catch (err) {
            toast.fromUnknown(err, fallback);
        }
    }

    async function executeCannotPrepare(markSoldOut: boolean) {
        setCannotPrepareModal(false);
        try {
            await cannotPrepare({
                ...body,
                reasonDetail: tQ("cannotPrepareReason"),
                markSoldOut,
            }).unwrap();
            toast.success(
                markSoldOut
                    ? t("cannotPrepareReportedSoldOut")
                    : t("cannotPrepareReported"),
                label,
            );
        } catch (err) {
            toast.fromUnknown(err, t("cannotPrepareError"));
        }
    }

    const secondaryBtnClass = overlay
        ? "border-white/30 bg-white/15 text-white hover:bg-white/25 hover:text-white backdrop-blur-md"
        : "border-hairline bg-secondary text-foreground hover:bg-secondary/80";

    const primaryBtnClass =
        "bg-primary text-primary-foreground hover:bg-primary-deep shadow-sm font-semibold";

    const readyButton = (
        <Button
            size={size}
            disabled={busy}
            className={primaryBtnClass}
            onClick={() => {
                void run(
                    () => ready(body).unwrap(),
                    tQ("readyToServe"),
                    tQ("couldNotMarkReady"),
                );
            }}
        >
            {compact ? tQ("readyShort") : tQ("readyToServe")}
        </Button>
    );

    const cannotPrepareButton = (
        <Button
            size={size}
            variant="outline"
            disabled={busy}
            className={cn(
                secondaryBtnClass,
                overlay
                    ? "text-red-200 border-red-300/30 hover:bg-red-500/20"
                    : "text-destructive hover:bg-destructive-soft-hover",
            )}
            onClick={() => setCannotPrepareModal(true)}
        >
            {t("cannotPrepare")}
        </Button>
    );

    // Cannot Prepare modal — warning & choice between this ticket only or also sold out
    const cannotPrepareDialog = (
        <Dialog open={cannotPrepareModal} onOpenChange={setCannotPrepareModal}>
            <DialogContent className="max-w-md whitespace-normal text-left">
                <DialogHeader className="text-left">
                    <DialogTitle className="whitespace-normal break-words">
                        {t("cannotPrepareTitle")}
                    </DialogTitle>
                    <DialogDescription className="space-y-2 whitespace-normal break-words text-left">
                        <span className="block rounded-md border border-destructive/30 bg-destructive-soft px-3 py-2 text-xs font-medium leading-relaxed text-destructive whitespace-normal break-words">
                            {t("cannotPrepareWarning", { item: label })}
                        </span>
                        <span className="block whitespace-normal break-words">
                            {t("cannotPrepareSoldOutQuestion", {
                                item: label,
                            })}
                        </span>
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter className="flex-col gap-2 sm:flex-col">
                    <Button
                        className="w-full bg-destructive text-white hover:bg-destructive/90"
                        onClick={() => void executeCannotPrepare(true)}
                    >
                        {t("cannotPrepareAlsoSoldOut")}
                    </Button>
                    <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => void executeCannotPrepare(false)}
                    >
                        {t("cannotPrepareJustReport")}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );

    if (ticket.state === "WAITING_BUTCHER") {
        return (
            <div
                className={cn(
                    "inline-flex items-center rounded-md border px-3 py-1.5 text-xs font-semibold",
                    overlay
                        ? "border-rose-300/40 bg-rose-500/25 text-rose-50"
                        : "border-rose-500/30 bg-rose-500/10 text-rose-700",
                )}
            >
                {tQ("waitingForButcher")}
            </div>
        );
    }

    if (ticket.state === "QUEUED") {
        if (quickServe) {
            return (
                <>
                    <div className="flex flex-wrap items-center gap-2">
                        {readyButton}
                        <Button
                            size={size}
                            variant="outline"
                            disabled={busy}
                            className={secondaryBtnClass}
                            onClick={() => {
                                void run(
                                    () => start(body).unwrap(),
                                    tQ("prepStarted"),
                                    tQ("couldNotStartPrep"),
                                );
                            }}
                        >
                            {tQ("startShort")}
                        </Button>
                        <AssignChefButton
                            ticket={ticket}
                            compact={compact}
                            overlay={overlay}
                        />
                    </div>
                    {cannotPrepareDialog}
                </>
            );
        }

        return (
            <>
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        size={size}
                        disabled={busy}
                        className={primaryBtnClass}
                        onClick={() => {
                            void run(
                                () => acknowledge(body).unwrap(),
                                tQ("acknowledged"),
                                tQ("couldNotAcknowledge"),
                            );
                        }}
                    >
                        {tQ("acknowledgeBtn")}
                    </Button>
                    <Button
                        size={size}
                        variant="outline"
                        disabled={busy}
                        className={secondaryBtnClass}
                        onClick={() => {
                            void run(
                                () => start(body).unwrap(),
                                tQ("prepStarted"),
                                tQ("couldNotStartPrep"),
                            );
                        }}
                    >
                        {tQ("startShort")}
                    </Button>
                    <AssignChefButton
                        ticket={ticket}
                        compact={compact}
                        overlay={overlay}
                    />
                </div>
                {cannotPrepareDialog}
            </>
        );
    }

    if (ticket.state === "ACKNOWLEDGED") {
        if (quickServe) {
            return (
                <>
                    <div className="flex flex-wrap items-center gap-2">
                        {readyButton}
                        <Button
                            size={size}
                            variant="outline"
                            disabled={busy}
                            className={secondaryBtnClass}
                            onClick={() => {
                                void run(
                                    () => start(body).unwrap(),
                                    tQ("prepStarted"),
                                    tQ("couldNotStartPrep"),
                                );
                            }}
                        >
                            {tQ("startPreparingBtn")}
                        </Button>
                        <AssignChefButton
                            ticket={ticket}
                            compact={compact}
                            overlay={overlay}
                        />
                    </div>
                    {cannotPrepareDialog}
                </>
            );
        }

        return (
            <>
                <div className="flex flex-wrap items-center gap-2">
                    <Button
                        size={size}
                        disabled={busy}
                        className={primaryBtnClass}
                        onClick={() => {
                            void run(
                                () => start(body).unwrap(),
                                tQ("prepStarted"),
                                tQ("couldNotStartPrep"),
                            );
                        }}
                    >
                        {tQ("startPreparingBtn")}
                    </Button>
                    <AssignChefButton
                        ticket={ticket}
                        compact={compact}
                        overlay={overlay}
                    />
                </div>
                {cannotPrepareDialog}
            </>
        );
    }

    if (ticket.state === "IN_PREPARATION") {
        return (
            <>
                <div className="flex flex-wrap items-center gap-2">
                    {readyButton}
                    {cannotPrepareButton}
                    <AssignChefButton
                        ticket={ticket}
                        compact={compact}
                        overlay={overlay}
                    />
                </div>
                {cannotPrepareDialog}
            </>
        );
    }

    if (ticket.state === "CANNOT_PREPARE") {
        return (
            <div className="flex flex-wrap items-center gap-2">
                <Button
                    size={size}
                    variant="outline"
                    disabled={busy}
                    className={secondaryBtnClass}
                    onClick={() => {
                        void run(
                            () => revertCannotPrepare(body).unwrap(),
                            t("revertSuccess"),
                            t("revertError"),
                        );
                    }}
                >
                    {t("revertToPrepare")}
                </Button>
            </div>
        );
    }

    return null;
}
