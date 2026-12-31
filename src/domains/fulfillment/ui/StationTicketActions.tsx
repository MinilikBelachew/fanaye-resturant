"use client";

import { useTranslations } from "next-intl";
import {
    useAcknowledgeOrderItemMutation,
    useMarkItemReadyMutation,
    useRevertCannotPrepareMutation,
    useStartPreparationMutation,
} from "@/context/services/stationsApi";
import {
    isQuickServeWorkflow,
    type StationTicket,
} from "@/domains/fulfillment/domain/stationTicket";
import { Button } from "@/components/ui/button";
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
    const [revertCannotPrepare, { isLoading: reverting }] =
        useRevertCannotPrepareMutation();

    const size = compact ? "sm" : "default";
    const body = {
        orderItemId: ticket.orderItemId,
        expectedVersion: ticket.version,
    };
    const busy = acknowledging || starting || markingReady || reverting;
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
            );
        }

        return (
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
        );
    }

    if (ticket.state === "ACKNOWLEDGED") {
        if (quickServe) {
            return (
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
            );
        }

        return (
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
        );
    }

    if (ticket.state === "IN_PREPARATION") {
        return (
            <div className="flex flex-wrap items-center gap-2">
                {readyButton}
                <AssignChefButton
                    ticket={ticket}
                    compact={compact}
                    overlay={overlay}
                />
            </div>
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
