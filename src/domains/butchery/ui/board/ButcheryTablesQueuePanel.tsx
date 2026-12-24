"use client";

import { CheckCircle2, Printer, Ticket, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TableMeatJob } from "@/context/services/butcheryApi";
import { formatMeatWaitLabel } from "@/domains/butchery/ui/printButcherTicket";
import type { TButchery } from "./butcheryBoardTypes";

export function ButcheryTablesQueuePanel({
    t,
    meatJobs,
    loadingMeatJobs,
    issuingTicket,
    markingReady,
    markingCant,
    onOpenOrIssueTicket,
    onMarkReady,
    onMarkCantFulfill,
}: {
    t: TButchery;
    meatJobs: TableMeatJob[];
    loadingMeatJobs: boolean;
    issuingTicket: boolean;
    markingReady: boolean;
    markingCant: boolean;
    onOpenOrIssueTicket: (params: {
        orderItemId: string;
        ticketNumber?: number | null;
        ticketIssuedAt?: string | null;
    }) => void;
    onMarkReady: (orderItemId: string) => void;
    onMarkCantFulfill: (orderItemId: string) => void;
}) {
    return (
        <div className="rounded-2xl border border-hairline bg-card p-3 sm:p-4 shadow-subtle space-y-3">
            <h3 className="text-sm font-bold text-foreground">
                {t("meatForTables")}
            </h3>
            {loadingMeatJobs ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                    {t("loadingMeatJobs")}
                </div>
            ) : meatJobs.length === 0 ? (
                <div className="py-10 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                    {t("noTableMeat")}
                </div>
            ) : (
                <div className="space-y-2">
                    {meatJobs.map(job => (
                        <div
                            key={job.orderItemId}
                            className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 flex flex-wrap items-center justify-between gap-3"
                        >
                            <div className="min-w-0 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                                    {job.ticketNumber != null ? (
                                        <span className="inline-flex items-center gap-1 rounded-md bg-foreground px-2 py-0.5 text-[12px] font-bold text-background">
                                            <Ticket className="size-3.5" />
                                            {job.ticketNumber}
                                        </span>
                                    ) : null}
                                    <span>{job.tableDisplayName}</span>
                                    <span>·</span>
                                    <span>
                                        {job.quantity}× {job.itemName}
                                    </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground">
                                    {t("waiter")}: {job.waiterName}
                                    {job.specialInstruction
                                        ? ` · ${job.specialInstruction}`
                                        : ""}
                                    {` · → ${job.stationName}`}
                                    {` · ${formatMeatWaitLabel(job.confirmedAt)}`}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={
                                        issuingTicket ||
                                        markingReady ||
                                        markingCant
                                    }
                                    onClick={() =>
                                        onOpenOrIssueTicket({
                                            orderItemId: job.orderItemId,
                                            ticketNumber: job.ticketNumber,
                                            ticketIssuedAt: job.ticketIssuedAt,
                                        })
                                    }
                                    className="h-8 text-xs gap-1"
                                >
                                    <Printer className="size-3.5" />
                                    {job.ticketNumber != null
                                        ? t("reprint")
                                        : t("ticket")}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    disabled={markingReady || markingCant}
                                    onClick={() => onMarkReady(job.orderItemId)}
                                    className="h-8 text-xs gap-1"
                                >
                                    <CheckCircle2 className="size-3.5" />
                                    {t("meatReady")}
                                </Button>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={markingReady || markingCant}
                                    onClick={() =>
                                        onMarkCantFulfill(job.orderItemId)
                                    }
                                    className="h-8 text-xs gap-1 text-rose-600 border-rose-500/30"
                                >
                                    <XCircle className="size-3.5" />
                                    {t("cantFulfill")}
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
