"use client";

import { useState } from "react";
import { Bluetooth, Printer, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import {
    formatMeatTicketTime,
    printButcherTicketThermal,
    type ButcherPaperWidth,
} from "@/domains/butchery/ui/printButcherTicket";
import { printMeatTicketToPos } from "@/domains/butchery/ui/printMeatTicketPos";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export type ButcherTicketPreviewItem = {
    orderItemId?: string;
    ticketNumber: number;
    issuedAt: string | Date;
};

export default function ButcherTicketPreview({
    tickets,
    open,
    onClose,
    onPrinted,
    embedded = false,
}: {
    tickets: ButcherTicketPreviewItem[];
    open?: boolean;
    onClose?: () => void;
    onPrinted?: (orderItemIds: string[]) => void;
    /** Inline panel (Guest sidebar) instead of modal */
    embedded?: boolean;
}) {
    const t = useTranslations("butchery");
    const [paperWidth, setPaperWidth] = useState<ButcherPaperWidth>("58mm");
    const [printing, setPrinting] = useState(false);
    const [posPrinting, setPosPrinting] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);

    const visible = embedded || open;
    if (!visible) return null;

    const ticket =
        tickets[Math.min(activeIndex, Math.max(0, tickets.length - 1))];
    const hasTicket = Boolean(ticket);
    const timeLabel = ticket ? formatMeatTicketTime(ticket.issuedAt) : "—";

    async function handleBrowserPrint() {
        if (!ticket) return;
        setPrinting(true);
        try {
            for (let i = 0; i < tickets.length; i++) {
                const item = tickets[i];
                printButcherTicketThermal({
                    ticketNumber: item.ticketNumber,
                    issuedAt: item.issuedAt,
                    paperWidth,
                });
                if (i < tickets.length - 1) {
                    await new Promise(r => setTimeout(r, 700));
                }
            }
            onPrinted?.(
                tickets
                    .map(item => item.orderItemId)
                    .filter((id): id is string => Boolean(id)),
            );
            toast.success(t("printDialogOpened"));
        } catch (err) {
            toast.fromUnknown(err, t("couldNotPrint"));
        } finally {
            setPrinting(false);
        }
    }

    async function handlePosPrint() {
        if (!ticket) return;
        setPosPrinting(true);
        try {
            for (let i = 0; i < tickets.length; i++) {
                const item = tickets[i];
                await printMeatTicketToPos({
                    ticketNumber: item.ticketNumber,
                    issuedAt: item.issuedAt,
                    paperWidth,
                });
                if (i < tickets.length - 1) {
                    await new Promise(r => setTimeout(r, 400));
                }
            }
            onPrinted?.(
                tickets
                    .map(item => item.orderItemId)
                    .filter((id): id is string => Boolean(id)),
            );
            toast.success(t("sentToThermal"));
        } catch (err) {
            toast.fromUnknown(err, t("posPrintFailed"));
        } finally {
            setPosPrinting(false);
        }
    }

    const slip = (
        <div
            className={cn(
                "mx-auto rounded-lg bg-white text-black shadow-sm border border-slate-200",
                paperWidth === "58mm" ? "w-[180px]" : "w-[240px]",
            )}
        >
            <div className="px-3 py-4 text-center font-mono">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                    {t("meatTicket")}
                </p>
                {hasTicket ? (
                    <>
                        <p
                            className={cn(
                                "font-black leading-none tracking-tight my-3",
                                paperWidth === "58mm" ? "text-5xl" : "text-6xl",
                            )}
                        >
                            {ticket.ticketNumber}
                        </p>
                        <p className="text-[11px] text-slate-700">
                            {timeLabel}
                        </p>
                    </>
                ) : (
                    <div className="py-8 text-[11px] text-slate-400">
                        {t("ticketAppearsAfterSend")}
                    </div>
                )}
            </div>
        </div>
    );

    const controls = (
        <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center rounded-lg bg-muted p-0.5 text-[11px] font-semibold">
                <button
                    type="button"
                    onClick={() => setPaperWidth("58mm")}
                    className={cn(
                        "px-2 py-0.5 rounded-md transition-all",
                        paperWidth === "58mm"
                            ? "bg-background text-foreground shadow-xs"
                            : "text-muted-foreground",
                    )}
                >
                    58mm
                </button>
                <button
                    type="button"
                    onClick={() => setPaperWidth("80mm")}
                    className={cn(
                        "px-2 py-0.5 rounded-md transition-all",
                        paperWidth === "80mm"
                            ? "bg-background text-foreground shadow-xs"
                            : "text-muted-foreground",
                    )}
                >
                    80mm
                </button>
            </div>
            {tickets.length > 1 ? (
                <div className="flex items-center gap-1 text-[11px]">
                    {tickets.map((item, i) => (
                        <button
                            key={`${item.ticketNumber}-${i}`}
                            type="button"
                            onClick={() => setActiveIndex(i)}
                            className={cn(
                                "rounded-md px-1.5 py-0.5 font-bold",
                                i === activeIndex
                                    ? "bg-foreground text-background"
                                    : "bg-muted text-muted-foreground",
                            )}
                        >
                            {item.ticketNumber}
                        </button>
                    ))}
                </div>
            ) : null}
            <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!hasTicket || printing}
                onClick={() => void handleBrowserPrint()}
                className="h-8 text-xs gap-1.5"
            >
                {printing ? (
                    <RestorchSpinner className="size-3.5" />
                ) : (
                    <Printer className="size-3.5" />
                )}
                {t("printReceipt")}
            </Button>
            <Button
                type="button"
                size="sm"
                disabled={!hasTicket || posPrinting}
                onClick={() => void handlePosPrint()}
                className="h-8 text-xs gap-1.5"
            >
                {posPrinting ? (
                    <RestorchSpinner className="size-3.5" />
                ) : (
                    <Bluetooth className="size-3.5" />
                )}
                {t("posPrinter")}
            </Button>
        </div>
    );

    if (embedded) {
        return (
            <div className="rounded-xl border border-hairline bg-muted/20 p-3 space-y-3">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-foreground">
                        {t("ticketPreview")}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                        {t("thermalMm", { width: paperWidth })}
                    </p>
                </div>
                {slip}
                {controls}
            </div>
        );
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl space-y-4">
                <div className="flex items-center justify-between gap-2">
                    <div>
                        <h3 className="text-sm font-bold text-foreground">
                            {t("meatTicket")}
                        </h3>
                        <p className="text-[11px] text-muted-foreground">
                            {t("thermalMm", { width: paperWidth })}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
                    >
                        <X className="size-4" />
                    </button>
                </div>
                {slip}
                {controls}
            </div>
        </div>
    );
}
