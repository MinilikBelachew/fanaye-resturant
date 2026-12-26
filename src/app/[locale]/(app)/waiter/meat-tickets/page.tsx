"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Search, Ticket } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useListWaiterMeatTicketsQuery } from "@/context/services/butcheryApi";
import { formatMeatWaitLabel } from "@/domains/butchery/ui/printButcherTicket";
import { cn } from "@/lib/utils";

export default function WaiterMeatTicketsPage() {
    const tExtra = useTranslations("waiterExtra");
    const polling = usePollingOptions("live");
    const { data, isLoading, isError } = useListWaiterMeatTicketsQuery(
        undefined,
        polling,
    );
    const tickets = useMemo(() => data?.data ?? [], [data?.data]);
    const [query, setQuery] = useState("");

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return tickets;
        return tickets.filter(t => {
            const num = String(t.ticketNumber);
            return (
                num.includes(q) ||
                t.tableDisplayName.toLowerCase().includes(q) ||
                t.lines?.some(line =>
                    line.itemName.toLowerCase().includes(q),
                ) ||
                t.itemName.toLowerCase().includes(q) ||
                t.waiterName.toLowerCase().includes(q)
            );
        });
    }, [tickets, query]);

    return (
        <div className="mx-auto flex w-full max-w-lg flex-col gap-3 p-3 sm:p-4">
            <div>
                <h1 className="text-[16px] font-semibold tracking-tight text-foreground">
                    {tExtra("meatTicketsTitle")}
                </h1>
                <p className="mt-0.5 text-[12px] text-muted-foreground">
                    {tExtra("meatTicketsDesc")}
                </p>
            </div>

            <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder={tExtra("meatTicketsSearch")}
                    className="h-10 pl-9"
                    inputMode="numeric"
                />
            </div>

            {isLoading ? (
                <div className="py-12 text-center text-xs text-muted-foreground">
                    {tExtra("loadingTickets")}
                </div>
            ) : isError ? (
                <div className="rounded-xl border border-dashed border-hairline py-10 text-center text-xs text-muted-foreground">
                    {tExtra("meatTicketsError")}
                </div>
            ) : filtered.length === 0 ? (
                <div className="rounded-xl border border-dashed border-hairline py-10 text-center text-xs text-muted-foreground">
                    {query.trim()
                        ? tExtra("noMatchingTickets")
                        : tExtra("noOpenMeatTickets")}
                </div>
            ) : (
                <ul className="space-y-2">
                    {filtered.map(t => (
                        <li
                            key={t.orderItemId}
                            className="rounded-xl border border-hairline bg-card p-3"
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 space-y-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span
                                            className={cn(
                                                "inline-flex items-center gap-1 rounded-md bg-foreground px-2 py-0.5 text-[13px] font-bold text-background",
                                            )}
                                        >
                                            <Ticket className="size-3.5" />
                                            {t.ticketNumber}
                                        </span>
                                        <span className="text-xs font-semibold text-foreground">
                                            {t.tableDisplayName}
                                        </span>
                                    </div>
                                    {(t.lines ?? [t]).map(line => (
                                        <div
                                            key={line.orderItemId}
                                            className="text-xs text-foreground"
                                        >
                                            <span>
                                                {line.quantity} &times;{" "}
                                                {line.itemName}
                                            </span>
                                            {line.specialInstruction && (
                                                <span>
                                                    {" "}
                                                    &middot;{" "}
                                                    {line.specialInstruction}
                                                </span>
                                            )}
                                            <span className="ml-2 text-[11px] text-muted-foreground">
                                                {line.state.replaceAll(
                                                    "_",
                                                    " ",
                                                )}
                                            </span>
                                        </div>
                                    ))}
                                    <p className="text-[11px] text-muted-foreground">
                                        {tExtra("waiterPrefix")} {t.waiterName}{" "}
                                        &middot;{" "}
                                        {formatMeatWaitLabel(t.confirmedAt)}
                                    </p>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
