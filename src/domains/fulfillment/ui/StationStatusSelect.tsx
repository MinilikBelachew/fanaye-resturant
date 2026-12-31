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
    stationStateLabel,
    type StationTicket,
} from "@/domains/fulfillment/domain/stationTicket";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { MoreHorizontal } from "lucide-react";

const SETTABLE = [
    "QUEUED",
    "ACKNOWLEDGED",
    "IN_PREPARATION",
    "READY",
    "CANNOT_PREPARE",
] as const;

function tone(ticket: StationTicket) {
    if (ticket.state === "CANNOT_PREPARE" || ticket.delayed) {
        return "bg-destructive-soft text-destructive hover:bg-destructive-soft-hover";
    }
    if (ticket.state === "WAITING_BUTCHER") {
        return "bg-rose-500/10 text-rose-700 hover:bg-rose-500/15";
    }
    if (ticket.state === "READY") {
        return "bg-accent text-accent-foreground hover:bg-accent/80";
    }
    if (ticket.state === "IN_PREPARATION") {
        return "bg-[#fff4e5] text-[#c2410c] hover:bg-[#ffedd5]";
    }
    return "bg-secondary text-slate-gray hover:bg-secondary/80";
}

export default function StationStatusSelect({
    ticket,
    workflowMode,
    variant = "select",
}: {
    ticket: StationTicket;
    workflowMode?: string | null;
    variant?: "select" | "menu";
}) {
    const tQ = useTranslations("stationQueue");
    const tState = useTranslations("stationStates");
    const t = useTranslations("stationTicket");
    const [acknowledge] = useAcknowledgeOrderItemMutation();
    const [start] = useStartPreparationMutation();
    const [ready] = useMarkItemReadyMutation();
    const [cannotPrepare] = useReportCannotPrepareMutation();
    const [revertCannotPrepare] = useRevertCannotPrepareMutation();

    // Pending "cannot prepare" state to decide mark-sold-out
    const [cannotPrepareModal, setCannotPrepareModal] = useState(false);

    const current = SETTABLE.includes(ticket.state as (typeof SETTABLE)[number])
        ? ticket.state
        : null;
    const quickServe = isQuickServeWorkflow(workflowMode);

    if (!current) {
        if (variant === "menu") return null;
        return (
            <Badge
                variant={
                    ticket.state === "READY"
                        ? "default"
                        : ticket.delayed
                          ? "danger"
                          : "secondary"
                }
            >
                {stationStateLabel(ticket.state, tState)}
            </Badge>
        );
    }

    const body = {
        orderItemId: ticket.orderItemId,
        expectedVersion: ticket.version,
    };
    const label = ticket.itemName || "Ticket";

    function canSelect(state: string) {
        if (state === ticket.state) return true;
        if (state === "READY") {
            if (quickServe) {
                return (
                    ticket.state === "QUEUED" ||
                    ticket.state === "ACKNOWLEDGED" ||
                    ticket.state === "IN_PREPARATION"
                );
            }
            return ticket.state === "IN_PREPARATION";
        }
        if (state === "ACKNOWLEDGED") return ticket.state === "QUEUED";
        if (state === "IN_PREPARATION") {
            return (
                ticket.state === "QUEUED" ||
                ticket.state === "ACKNOWLEDGED" ||
                ticket.state === "CANNOT_PREPARE"
            );
        }
        if (state === "CANNOT_PREPARE") {
            return (
                ticket.state === "QUEUED" ||
                ticket.state === "ACKNOWLEDGED" ||
                ticket.state === "IN_PREPARATION"
            );
        }
        return false;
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

    async function apply(next: string) {
        if (next === ticket.state) return;
        if (!canSelect(next)) {
            toast.error(
                quickServe
                    ? t("statusChangeNotAllowed")
                    : t("markInProgressBeforeReady"),
            );
            return;
        }

        try {
            if (next === "ACKNOWLEDGED") {
                await acknowledge(body).unwrap();
                toast.success(t("acknowledged"), label);
            } else if (next === "IN_PREPARATION") {
                if (ticket.state === "CANNOT_PREPARE") {
                    await revertCannotPrepare(body).unwrap();
                    toast.success(t("revertSuccess"), label);
                } else {
                    await start(body).unwrap();
                    toast.success(t("prepStarted"), label);
                }
            } else if (next === "READY") {
                await ready(body).unwrap();
                toast.success(
                    quickServe ? t("readyToServe") : t("markedReady"),
                    label,
                );
            } else if (next === "CANNOT_PREPARE") {
                // Open local modal instead of window.confirm
                setCannotPrepareModal(true);
            }
        } catch (err) {
            toast.fromUnknown(err, t("statusUpdateError"));
        }
    }

    const menuStates = SETTABLE.filter(
        state => canSelect(state) && state !== ticket.state,
    );
    if (variant === "menu" && menuStates.length === 0) return null;

    return (
        <>
            <Select
                {...(variant === "menu" ? {} : { value: current })}
                onValueChange={value => void apply(value)}
            >
                {variant === "menu" ? (
                    <SelectTrigger
                        size="sm"
                        aria-label={t("moreActions")}
                        className="size-8 shrink-0 rounded-none border-0 bg-transparent px-0 text-muted-foreground shadow-none hover:bg-transparent dark:bg-transparent dark:hover:bg-transparent focus-visible:ring-0 [&>svg.opacity-50]:hidden"
                    >
                        <MoreHorizontal className="size-4" />
                    </SelectTrigger>
                ) : (
                    <SelectTrigger
                        size="sm"
                        aria-label={t("statusLabel")}
                        className={cn(
                            "h-7 min-w-[8.5rem] rounded-full border-0 px-2.5 text-[12px] font-medium shadow-none focus-visible:ring-1",
                            tone(ticket),
                        )}
                    >
                        <SelectValue>
                            {stationStateLabel(ticket.state, tState)}
                        </SelectValue>
                    </SelectTrigger>
                )}
                <SelectContent align={variant === "menu" ? "end" : "start"}>
                    {(variant === "menu"
                        ? menuStates
                        : SETTABLE.filter(state => canSelect(state))
                    ).map(state => (
                        <SelectItem
                            key={state}
                            value={state}
                            className={
                                state === "CANNOT_PREPARE"
                                    ? "text-destructive focus:text-destructive"
                                    : undefined
                            }
                        >
                            {stationStateLabel(state, tState)}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {/* Cannot Prepare — Warning & Sold Out? Modal */}
            <Dialog
                open={cannotPrepareModal}
                onOpenChange={setCannotPrepareModal}
            >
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
        </>
    );
}
