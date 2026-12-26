"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useEffect, useState } from "react";
import { Beef, Check, Ticket, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
    useClaimMeatOrderToTableMutation,
    useGetButcherySettingsQuery,
    useListUnclaimedMeatOrdersQuery,
} from "@/context/services/butcheryApi";
import { formatEtb } from "@/lib/money";
import { formatMeatTicketTime } from "./printButcherTicket";
import { toast } from "@/lib/toast";

function meatItemStateLabel(
    state: string,
    tClaim: ReturnType<typeof useTranslations<"claimMeat">>,
) {
    switch (state.toUpperCase()) {
        case "QUEUED":
        case "PENDING":
            return tClaim("stateQueued");
        case "PREPARING":
        case "IN_PROGRESS":
            return tClaim("stateInProgress");
        case "READY":
            return tClaim("stateReady");
        case "SERVED":
        case "COMPLETED":
            return tClaim("stateServed");
        case "CANCELLED":
            return tClaim("stateCancelled");
        default:
            return state.replaceAll("_", " ").toLowerCase();
    }
}

export default function ClaimMeatOrderButton({
    tableSessionId,
    onClaimed,
}: {
    tableSessionId: string;
    onClaimed?: () => void;
}) {
    const tClaim = useTranslations("claimMeat");
    const t = useTranslations("waiter");
    const labels = useTranslations("butchery");
    const { data: settings } = useGetButcherySettingsQuery();
    const enabled = settings?.butcheryEnabled ?? false;

    const [open, setOpen] = useState(false);
    const [page, setPage] = useState(1);
    const polling = usePollingOptions("live");
    const { currentData: unclaimedRes, isFetching } =
        useListUnclaimedMeatOrdersQuery(
            { page, limit: 10 },
            { skip: !enabled, ...polling },
        );
    const [claimOrder, { isLoading: claiming }] =
        useClaimMeatOrderToTableMutation();

    const pages = unclaimedRes?.meta?.totalPages ?? 1;
    const total = unclaimedRes?.meta?.total ?? unclaimedRes?.data.length ?? 0;
    useEffect(() => {
        if (!open) setPage(1);
        else if (unclaimedRes && page > pages) setPage(pages);
    }, [open, page, pages, unclaimedRes]);

    if (!enabled) return null;

    const orders = unclaimedRes?.data ?? [];

    async function handleClaim(orderId: string) {
        try {
            const res = await claimOrder({ orderId, tableSessionId }).unwrap();
            toast.success(
                t("attachButcherSuccess"),
                t("attachButcherSuccessBody", {
                    table: res.data.tableDisplayName,
                }),
            );
            setOpen(false);
            onClaimed?.();
        } catch (err) {
            toast.fromUnknown(err, t("attachButcherError"));
        }
    }

    return (
        <>
            <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setOpen(true)}
                className="h-9 gap-1.5 text-xs border-rose-500/30 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10"
            >
                <Beef className="size-3.5" />
                <span>{t("attachButcherOrder")}</span>
                {total > 0 ? (
                    <span className="ml-0.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                        {total}
                    </span>
                ) : null}
            </Button>

            {open ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-label={t("attachButcherTitle")}
                        className="flex max-h-[90dvh] w-full max-w-lg flex-col gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xl"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Beef className="size-5 text-rose-500" />
                                <h3 className="text-base font-bold text-foreground">
                                    {t("attachButcherTitle")}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                aria-label={tClaim("closeAria")}
                                className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        {isFetching && orders.length === 0 ? (
                            <p className="py-8 text-center text-xs text-muted-foreground">
                                {t("attachButcherLoading")}
                            </p>
                        ) : orders.length === 0 ? (
                            <p className="py-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                                {t("attachButcherEmpty")}
                            </p>
                        ) : (
                            <div
                                key={page}
                                className="min-h-0 space-y-3 overflow-y-auto overscroll-contain"
                            >
                                {orders.map(ord => {
                                    const ticketEntries = ord.items.filter(
                                        item => item.ticketNumber != null,
                                    );
                                    const uniqueTickets = Array.from(
                                        new Map(
                                            ticketEntries.map(item => [
                                                item.ticketNumber!,
                                                item.ticketIssuedAt,
                                            ]),
                                        ).entries(),
                                    );
                                    const issuedAt =
                                        uniqueTickets.find(([, ts]) =>
                                            Boolean(ts),
                                        )?.[1] ?? null;

                                    return (
                                        <article
                                            key={ord.orderId}
                                            className="overflow-hidden rounded-xl border border-border bg-card"
                                        >
                                            {uniqueTickets.length > 0 && (
                                                <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 bg-orange-50/50 px-3.5 py-2.5 dark:bg-orange-950/20">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        {uniqueTickets.map(
                                                            ([num]) => (
                                                                <div
                                                                    key={num}
                                                                    className="inline-flex items-center gap-2 rounded-lg border border-dashed border-orange-300 bg-orange-50 px-2.5 py-1 text-orange-900 dark:border-orange-700 dark:bg-orange-950/40 dark:text-orange-200"
                                                                >
                                                                    <Ticket
                                                                        className="size-4"
                                                                        aria-hidden="true"
                                                                    />
                                                                    <span className="text-xs font-semibold">
                                                                        {labels(
                                                                            "ticket",
                                                                        )}
                                                                    </span>
                                                                    <strong className="border-l border-dashed border-orange-300 pl-2 text-lg leading-6 tabular-nums dark:border-orange-700">
                                                                        {num}
                                                                    </strong>
                                                                </div>
                                                            ),
                                                        )}
                                                    </div>
                                                    {issuedAt && (
                                                        <time
                                                            dateTime={issuedAt}
                                                            className="text-xs tabular-nums text-muted-foreground"
                                                        >
                                                            {formatMeatTicketTime(
                                                                issuedAt,
                                                            )}
                                                        </time>
                                                    )}
                                                </header>
                                            )}
                                            <ul className="divide-y divide-border/60">
                                                {ord.items.map(item => (
                                                    <li
                                                        key={item.orderItemId}
                                                        className="px-3.5 py-2.5"
                                                    >
                                                        <div className="flex items-start justify-between gap-3">
                                                            <div className="min-w-0 break-words">
                                                                <h4 className="text-sm font-semibold text-foreground">
                                                                    <span className="mr-1.5 inline-flex items-center rounded bg-muted px-1.5 py-0.5 text-xs font-bold tabular-nums text-foreground">
                                                                        {item.quantity ??
                                                                            1}
                                                                        &times;
                                                                    </span>
                                                                    {
                                                                        item.itemName
                                                                    }
                                                                </h4>
                                                                {item.specialInstruction && (
                                                                    <p className="mt-1 text-xs text-muted-foreground">
                                                                        {
                                                                            item.specialInstruction
                                                                        }
                                                                    </p>
                                                                )}
                                                            </div>
                                                            <span className="shrink-0 rounded-full bg-muted px-2 py-1 text-[11px] font-medium capitalize text-muted-foreground">
                                                                {meatItemStateLabel(
                                                                    item.state,
                                                                    tClaim,
                                                                )}
                                                            </span>
                                                        </div>
                                                    </li>
                                                ))}
                                            </ul>
                                            <footer className="flex items-center justify-between gap-3 border-t border-border/60 bg-muted/30 px-3.5 py-2.5">
                                                <div className="min-w-0">
                                                    <div className="text-sm font-bold tabular-nums">
                                                        {formatEtb(
                                                            ord.totalAmount,
                                                        )}
                                                    </div>
                                                    <div className="truncate text-xs text-muted-foreground">
                                                        {ord.createdByName}
                                                        {uniqueTickets.length ===
                                                            0 && (
                                                            <>
                                                                {" "}
                                                                &middot;{" "}
                                                                {ord.shortCode}
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                                <Button
                                                    type="button"
                                                    disabled={claiming}
                                                    onClick={() =>
                                                        void handleClaim(
                                                            ord.orderId,
                                                        )
                                                    }
                                                    className="h-10 shrink-0 gap-1.5 rounded-xl px-4 text-sm"
                                                >
                                                    <Check className="size-4" />
                                                    {t("attachButcherLink")}
                                                </Button>
                                            </footer>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                        {pages > 1 && (
                            <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={page <= 1 || claiming}
                                    onClick={() => setPage(page - 1)}
                                >
                                    {tClaim("prevBtn")}
                                </Button>
                                <span className="tabular-nums">
                                    {page} / {pages}
                                </span>
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={page >= pages || claiming}
                                    onClick={() => setPage(page + 1)}
                                >
                                    {tClaim("nextBtn")}
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            ) : null}
        </>
    );
}
