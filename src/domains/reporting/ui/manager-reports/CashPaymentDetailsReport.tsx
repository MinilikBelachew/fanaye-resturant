"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    usePaymentDetailsQuery,
    type ManagerReportsData,
    type ReportsPeriod,
} from "@/context/services/managerReportsApi";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

export function CashReport({
    data,
    period,
    from,
    to,
}: {
    data: NonNullable<ManagerReportsData["cash"]>;
    period?: ReportsPeriod;
    from?: string;
    to?: string;
}) {
    const [selectedChannel, setSelectedChannel] = useState<string>("all");
    const [selectedWaiterId, setSelectedWaiterId] = useState<string>("");
    const [onlyExtra, setOnlyExtra] = useState<boolean>(false);
    const [search, setSearch] = useState<string>("");
    const [page, setPage] = useState<number>(1);

    const { data: detailsRes, isFetching: loadingDetails } =
        usePaymentDetailsQuery({
            period,
            from,
            to,
            channel: selectedChannel,
            waiterId: selectedWaiterId || undefined,
            onlyExtra,
            search: search.trim() || undefined,
            page,
            limit: 15,
        });

    const details = detailsRes?.data;

    return (
        <>
            {data.collectionsByChannel?.length ? (
                <section className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-[13px] font-medium text-slate-gray">
                            Collections by Channel (click a card to view waiters
                            &amp; details)
                        </h3>
                        {selectedChannel !== "all" ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setSelectedChannel("all");
                                    setPage(1);
                                }}
                                className="rounded-full border border-hairline bg-card px-3 py-1 text-[12px] font-medium text-foreground hover:bg-secondary/60"
                            >
                                Show all channels
                            </button>
                        ) : null}
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        {data.collectionsByChannel.map(ch => {
                            const active = selectedChannel === ch.channel;
                            return (
                                <button
                                    key={ch.channel}
                                    type="button"
                                    onClick={() => {
                                        setSelectedChannel(prev =>
                                            prev === ch.channel
                                                ? "all"
                                                : ch.channel,
                                        );
                                        setPage(1);
                                    }}
                                    className={cn(
                                        "rounded-2xl border p-4 text-left transition-all",
                                        active
                                            ? "border-primary bg-primary/5 ring-2 ring-primary/30"
                                            : "border-hairline bg-card hover:border-foreground/25 hover:bg-secondary/30",
                                    )}
                                >
                                    <p className="text-[10px] font-normal uppercase tracking-wider text-slate-gray sm:text-[11px] sm:font-medium">
                                        {ch.label}
                                    </p>
                                    <p
                                        className={cn(
                                            "mt-0.5 text-[15px] font-normal tabular-nums sm:mt-1 sm:text-[20px] sm:font-semibold",
                                            active || ch.channel === "cash"
                                                ? "text-[#e85d04]"
                                                : "text-foreground",
                                        )}
                                    >
                                        {formatEtb(Number(ch.amount))}
                                    </p>
                                    <p className="mt-0.5 text-[10px] font-normal text-slate-gray sm:mt-1 sm:text-[12px]">
                                        {ch.count} payment
                                        {ch.count === 1 ? "" : "s"}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </section>
            ) : null}

            <section className="overflow-hidden rounded-2xl border border-hairline bg-card">
                <div className="flex flex-col gap-3 border-b border-hairline px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h3 className="text-[12px] font-normal sm:text-[14px] sm:font-medium">
                            {selectedChannel === "all"
                                ? "All Payment Details"
                                : `${
                                      data.collectionsByChannel?.find(
                                          c => c.channel === selectedChannel,
                                      )?.label ?? selectedChannel.toUpperCase()
                                  } — Waiters & Transactions`}
                        </h3>
                        {details ? (
                            <p className="text-[11px] font-normal text-slate-gray sm:text-[12px]">
                                {details.totalCount} payment
                                {details.totalCount === 1 ? "" : "s"} · Total{" "}
                                <span className="font-normal text-foreground sm:font-medium">
                                    {formatEtb(Number(details.totalAmount))}
                                </span>
                                {Number(details.totalExtraGap ?? 0) > 0 ? (
                                    <>
                                        {" · Extra / Gap "}
                                        <span className="font-semibold text-[#e85d04]">
                                            +
                                            {formatEtb(
                                                Number(details.totalExtraGap),
                                            )}
                                        </span>
                                    </>
                                ) : null}
                            </p>
                        ) : null}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <select
                            value={selectedWaiterId}
                            onChange={e => {
                                setSelectedWaiterId(e.target.value);
                                setPage(1);
                            }}
                            className="h-9 rounded-lg border border-hairline bg-background px-2.5 text-[12.5px] outline-none focus:border-primary"
                            aria-label="Filter by waiter"
                        >
                            <option value="">All Waiters</option>
                            {(details?.waiterSummary ?? []).map(w => (
                                <option
                                    key={w.waiterMembershipId}
                                    value={w.waiterMembershipId}
                                >
                                    {w.waiterName}
                                    {Number(w.extraGap ?? 0) > 0
                                        ? ` (+${formatEtb(Number(w.extraGap))} extra)`
                                        : ""}
                                </option>
                            ))}
                        </select>
                        <button
                            type="button"
                            onClick={() => {
                                setOnlyExtra(v => !v);
                                setPage(1);
                            }}
                            className={cn(
                                "h-9 rounded-lg border px-3 text-[12px] font-medium transition-colors cursor-pointer",
                                onlyExtra
                                    ? "border-[#e85d04] bg-[#e85d04]/10 text-[#e85d04]"
                                    : "border-hairline bg-background text-slate-gray hover:text-foreground",
                            )}
                        >
                            With Extra Only
                        </button>
                        <div className="relative w-full sm:w-64">
                            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-gray" />
                            <input
                                type="text"
                                value={search}
                                onChange={e => {
                                    setSearch(e.target.value);
                                    setPage(1);
                                }}
                                placeholder="Search waiter, bill #, table, ref..."
                                className="h-9 w-full rounded-lg border border-hairline bg-background pl-9 pr-3 text-[13px] outline-none focus:border-primary"
                            />
                        </div>
                    </div>
                </div>

                <div className="border-b border-hairline bg-secondary/20 px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { channel: "all", label: "All Channels" },
                            ...(data.collectionsByChannel ?? []).map(c => ({
                                channel: c.channel,
                                label: c.label,
                            })),
                        ].map(opt => {
                            const active = selectedChannel === opt.channel;
                            return (
                                <button
                                    key={opt.channel}
                                    type="button"
                                    onClick={() => {
                                        setSelectedChannel(opt.channel);
                                        setPage(1);
                                    }}
                                    className={cn(
                                        "rounded-full border px-3 py-1 text-[12px] font-medium transition-colors cursor-pointer",
                                        active
                                            ? "border-foreground bg-foreground text-background"
                                            : "border-hairline bg-card text-slate-gray hover:text-foreground",
                                    )}
                                >
                                    {opt.label}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {selectedChannel !== "all" && details?.waiterSummary?.length ? (
                    <div className="border-b border-hairline bg-secondary/10 px-4 py-2.5">
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                            Waiters Using{" "}
                            {data.collectionsByChannel?.find(
                                c => c.channel === selectedChannel,
                            )?.label ?? selectedChannel.toUpperCase()}
                        </p>
                        <div className="flex flex-wrap gap-2">
                            {details.waiterSummary.map(w => (
                                <button
                                    key={w.waiterMembershipId}
                                    type="button"
                                    onClick={() => {
                                        setSearch(prev =>
                                            prev === w.waiterName
                                                ? ""
                                                : w.waiterName,
                                        );
                                        setPage(1);
                                    }}
                                    className={cn(
                                        "inline-flex items-center gap-2 rounded-xl border px-3 py-1 text-[12px] transition-colors",
                                        search === w.waiterName
                                            ? "border-primary bg-primary/10 text-foreground"
                                            : "border-hairline bg-card hover:bg-secondary/50",
                                    )}
                                >
                                    <span className="font-medium">
                                        {w.waiterName}
                                    </span>
                                    <span className="text-slate-gray">
                                        {w.paymentCount}×
                                    </span>
                                    <span className="font-semibold text-[#e85d04]">
                                        {formatEtb(Number(w.totalAmount))}
                                    </span>
                                </button>
                            ))}
                        </div>
                    </div>
                ) : null}

                {loadingDetails && !details ? (
                    <div className="flex items-center justify-center py-10 text-[13px] text-slate-gray">
                        Loading payments...
                    </div>
                ) : !details?.items?.length ? (
                    <p className="px-4 py-8 text-center text-[11px] font-normal text-slate-gray sm:py-10 sm:text-[13px]">
                        No payments match this filter.
                    </p>
                ) : (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-[13px]">
                                <thead className="border-b border-hairline bg-secondary/30 text-[11px] uppercase tracking-wider text-slate-gray">
                                    <tr>
                                        <th className="px-4 py-2.5">Time</th>
                                        <th className="px-4 py-2.5">Waiter</th>
                                        <th className="px-4 py-2.5">Table</th>
                                        <th className="px-4 py-2.5">Bill #</th>
                                        <th className="px-4 py-2.5">Channel</th>
                                        <th className="px-4 py-2.5">
                                            Reference
                                        </th>
                                        <th className="px-4 py-2.5 text-right">
                                            Bill Paid
                                        </th>
                                        <th className="px-4 py-2.5 text-right">
                                            Bank Received
                                        </th>
                                        <th className="px-4 py-2.5 text-right">
                                            Extra / Gap
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {details.items.map(item => {
                                        const gap = Number(item.extraGap ?? 0);
                                        return (
                                            <tr
                                                key={item.id}
                                                className="hover:bg-secondary/20"
                                            >
                                                <td className="whitespace-nowrap px-4 py-2.5 text-[12px] text-slate-gray">
                                                    {new Date(
                                                        item.paidAt,
                                                    ).toLocaleString()}
                                                </td>
                                                <td className="px-4 py-2.5 font-medium">
                                                    {item.waiterName}
                                                </td>
                                                <td className="px-4 py-2.5 text-slate-gray">
                                                    {item.tableName}
                                                </td>
                                                <td className="px-4 py-2.5 font-mono text-[12px]">
                                                    {item.billNumber}
                                                </td>
                                                <td className="px-4 py-2.5">
                                                    <Badge variant="outline">
                                                        {item.channelLabel}
                                                    </Badge>
                                                </td>
                                                <td className="px-4 py-2.5 font-mono text-[12px] text-slate-gray">
                                                    {item.reference || "—"}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums">
                                                    {formatEtb(
                                                        Number(item.amount),
                                                    )}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-right tabular-nums text-slate-gray">
                                                    {item.verifiedAmount != null
                                                        ? formatEtb(
                                                              Number(
                                                                  item.verifiedAmount,
                                                              ),
                                                          )
                                                        : "—"}
                                                </td>
                                                <td className="whitespace-nowrap px-4 py-2.5 text-right font-semibold tabular-nums">
                                                    {gap > 0 ? (
                                                        <span className="text-[#e85d04]">
                                                            +{formatEtb(gap)}
                                                        </span>
                                                    ) : (
                                                        <span className="text-slate-gray">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                        <div className="flex items-center justify-between border-t border-hairline px-4 py-2.5 text-[12px] text-slate-gray">
                            <span>
                                Page {details.pagination.page} of{" "}
                                {details.pagination.totalPages} (
                                {details.pagination.total} total)
                            </span>
                            <div className="flex items-center gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        details.pagination.page <= 1 ||
                                        loadingDetails
                                    }
                                    onClick={() =>
                                        setPage(p => Math.max(1, p - 1))
                                    }
                                >
                                    Previous
                                </Button>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    disabled={
                                        details.pagination.page >=
                                            details.pagination.totalPages ||
                                        loadingDetails
                                    }
                                    onClick={() => setPage(p => p + 1)}
                                >
                                    Next
                                </Button>
                            </div>
                        </div>
                    </>
                )}
            </section>
        </>
    );
}
