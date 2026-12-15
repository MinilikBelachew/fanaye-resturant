"use client";

import { useState } from "react";
import { Beef, Check, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
    useClaimMeatOrderToTableMutation,
    useGetButcherySettingsQuery,
    useListUnclaimedMeatOrdersQuery,
} from "@/context/services/butcheryApi";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";

export default function ClaimMeatOrderButton({
    tableSessionId,
    onClaimed,
}: {
    tableSessionId: string;
    onClaimed?: () => void;
}) {
    const t = useTranslations("waiter");
    const { data: settings } = useGetButcherySettingsQuery();
    const enabled = settings?.butcheryEnabled ?? false;

    const [open, setOpen] = useState(false);
    const { data: unclaimedRes, isFetching } = useListUnclaimedMeatOrdersQuery(
        undefined,
        { skip: !enabled, pollingInterval: 10000 },
    );
    const [claimOrder, { isLoading: claiming }] =
        useClaimMeatOrderToTableMutation();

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
                {orders.length > 0 ? (
                    <span className="ml-0.5 rounded-full bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white leading-none">
                        {orders.length}
                    </span>
                ) : null}
            </Button>

            {open ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 backdrop-blur-sm p-4">
                    <div className="w-full max-w-md rounded-2xl border border-border bg-card p-5 shadow-xl space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Beef className="size-4 text-rose-500" />
                                <h3 className="text-sm font-bold text-foreground">
                                    {t("attachButcherTitle")}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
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
                            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                                {orders.map(ord => (
                                    <div
                                        key={ord.orderId}
                                        className="rounded-xl border border-border/60 p-3 flex items-center justify-between gap-3"
                                    >
                                        <div className="space-y-1">
                                            <div className="text-xs font-semibold text-foreground">
                                                {ord.ticketNumbers &&
                                                ord.ticketNumbers.length > 0
                                                    ? `Ticket ${ord.ticketNumbers.join(", ")}`
                                                    : ord.shortCode}{" "}
                                                ·{" "}
                                                {ord.items
                                                    .map(i => i.itemName)
                                                    .join(", ")}
                                            </div>
                                            <div className="text-[11px] text-muted-foreground">
                                                {formatEtb(ord.totalAmount)} ·{" "}
                                                {ord.createdByName} ·{" "}
                                                {ord.items[0]?.state ??
                                                    "QUEUED"}
                                            </div>
                                        </div>
                                        <Button
                                            type="button"
                                            size="sm"
                                            disabled={claiming}
                                            onClick={() =>
                                                void handleClaim(ord.orderId)
                                            }
                                            className="h-8 text-xs shrink-0"
                                        >
                                            <Check className="mr-1 size-3.5" />
                                            {t("attachButcherLink")}
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            ) : null}
        </>
    );
}
