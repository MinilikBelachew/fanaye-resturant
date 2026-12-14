"use client";

import { useState } from "react";
import {
    useAcknowledgeOrderItemMutation,
    useMarkItemReadyMutation,
    useReportCannotPrepareMutation,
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
}: {
    ticket: StationTicket;
    workflowMode?: string | null;
}) {
    const [acknowledge] = useAcknowledgeOrderItemMutation();
    const [start] = useStartPreparationMutation();
    const [ready] = useMarkItemReadyMutation();
    const [cannotPrepare] = useReportCannotPrepareMutation();

    // Pending "cannot prepare" state to decide mark-sold-out
    const [cannotPrepareModal, setCannotPrepareModal] = useState(false);

    const current = SETTABLE.includes(ticket.state as (typeof SETTABLE)[number])
        ? ticket.state
        : null;
    const quickServe = isQuickServeWorkflow(workflowMode);

    if (!current) {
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
                {stationStateLabel(ticket.state)}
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
            return ticket.state === "QUEUED" || ticket.state === "ACKNOWLEDGED";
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
                reasonDetail: "Cannot prepare",
                markSoldOut,
            }).unwrap();
            toast.success(
                markSoldOut
                    ? "Cannot prepare · sold out for waiters"
                    : "Reported cannot prepare",
                label,
            );
        } catch (err) {
            toast.fromUnknown(err, "Could not update status.");
        }
    }

    async function apply(next: string) {
        if (next === ticket.state) return;
        if (!canSelect(next)) {
            toast.error(
                quickServe
                    ? "That status change is not allowed."
                    : "Mark in progress before ready on this station.",
            );
            return;
        }

        try {
            if (next === "ACKNOWLEDGED") {
                await acknowledge(body).unwrap();
                toast.success("Acknowledged", label);
            } else if (next === "IN_PREPARATION") {
                await start(body).unwrap();
                toast.success("Prep started", label);
            } else if (next === "READY") {
                await ready(body).unwrap();
                toast.success(
                    quickServe ? "Ready to serve" : "Marked ready",
                    label,
                );
            } else if (next === "CANNOT_PREPARE") {
                // Open local modal instead of window.confirm
                setCannotPrepareModal(true);
            }
        } catch (err) {
            toast.fromUnknown(err, "Could not update status.");
        }
    }

    return (
        <>
            <Select value={current} onValueChange={value => void apply(value)}>
                <SelectTrigger
                    size="sm"
                    aria-label="Status"
                    className={cn(
                        "h-7 min-w-[8.5rem] rounded-full border-0 px-2.5 text-[12px] font-medium shadow-none focus-visible:ring-1",
                        tone(ticket),
                    )}
                >
                    <SelectValue>{stationStateLabel(ticket.state)}</SelectValue>
                </SelectTrigger>
                <SelectContent align="start">
                    {SETTABLE.filter(state => canSelect(state)).map(state => (
                        <SelectItem key={state} value={state}>
                            {stationStateLabel(state)}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>

            {/* Cannot Prepare — Sold Out? Modal */}
            <Dialog
                open={cannotPrepareModal}
                onOpenChange={setCannotPrepareModal}
            >
                <DialogContent className="max-w-sm">
                    <DialogHeader>
                        <DialogTitle>
                            Cannot Prepare — Mark Sold Out?
                        </DialogTitle>
                        <DialogDescription>
                            Would you also like to mark <strong>{label}</strong>{" "}
                            as sold out so waiters cannot order it again?
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter className="flex-col gap-2 sm:flex-row">
                        <Button
                            variant="outline"
                            onClick={() => void executeCannotPrepare(false)}
                        >
                            No — just report
                        </Button>
                        <Button
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={() => void executeCannotPrepare(true)}
                        >
                            Yes — also sold out
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </>
    );
}
