import { ChefHat, Clock, Plus, Tag, UtensilsCrossed } from "lucide-react";
import { useTranslations } from "next-intl";
import WaiterMarkServedButton from "@/domains/floor/ui/WaiterMarkServedButton";
import WaiterOrderItemActions from "@/domains/floor/ui/WaiterOrderItemActions";
import { parseServingGroup } from "@/domains/fulfillment/application/servingGroup";
import { lineTotal } from "@/domains/ordering/application/mapWaiterMenu";
import { Button } from "@/components/ui/button";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { itemStateInfo } from "./itemStateInfo";
import { type TableSessionState } from "./useTableSession";

export default function TableTickets({
    session,
    table,
    canOrder,
    accentClassName,
}: {
    session: TableSessionState;
    table: NonNullable<TableSessionState["table"]>;
    canOrder: boolean;
    accentClassName?: string;
}) {
    const tFloor = useTranslations("floorUi");
    const {
        isSendingToKitchen,
        tWaiter,
        tCommon,
        setMenuOpen,
        tickets,
        allItemCount,
        onSendToKitchen,
    } = session;
    return (
        <div
            className={cn(
                "space-y-2.5 sm:space-y-4 md:col-span-7 lg:col-span-7 xl:col-span-8",
                accentClassName
                    ? cn(
                          "rounded-[16px] border p-2.5 sm:rounded-[20px] sm:p-3",
                          accentClassName,
                      )
                    : null,
            )}
        >
            <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                    <h2 className="text-[13px] font-bold text-foreground sm:text-[15px]">
                        {tWaiter("kitchenTickets")}
                    </h2>
                    <p className="text-[11px] text-muted-foreground sm:text-[12px]">
                        {allItemCount}{" "}
                        {allItemCount === 1
                            ? tCommon.has("item")
                                ? tCommon("item")
                                : "item"
                            : tCommon("items")}
                    </p>
                </div>
                {canOrder && tickets.length > 0 ? (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setMenuOpen(true)}
                        className="h-8 gap-1.5 rounded-full border-hairline text-xs font-semibold hover:border-primary-border hover:text-primary transition-all"
                    >
                        <Plus className="size-3.5 text-primary" />
                        <span>{tWaiter("addMore")}</span>
                    </Button>
                ) : null}
            </div>

            {tickets.length > 0 ? (
                <div className="space-y-2 sm:space-y-3">
                    {tickets.map((order, orderIndex) => (
                        <div
                            key={order.orderId}
                            className="overflow-hidden rounded-[12px] border border-hairline bg-card shadow-subtle sm:rounded-[16px]"
                        >
                            {/* Ticket Header */}
                            <div className="flex items-center justify-between gap-2 border-b border-hairline bg-secondary/30 px-2.5 py-1.5 text-[11px] sm:px-3.5 sm:py-2 sm:text-[12.5px]">
                                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                                    <Clock className="size-3 shrink-0 text-slate-gray sm:size-3.5" />
                                    <span className="truncate font-medium text-foreground">
                                        {tWaiter("ticket")} #{orderIndex + 1}
                                    </span>
                                    <span className="shrink-0 text-slate-gray">
                                        ·{" "}
                                        {new Date(
                                            order.confirmedAt,
                                        ).toLocaleTimeString([], {
                                            hour: "2-digit",
                                            minute: "2-digit",
                                        })}
                                    </span>
                                </div>
                                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                                    {order.items.some(
                                        i => i.state === "CONFIRMED",
                                    ) && table.mine ? (
                                        <Button
                                            size="sm"
                                            onClick={() =>
                                                onSendToKitchen(order.orderId)
                                            }
                                            disabled={isSendingToKitchen}
                                            className="h-6 gap-1 rounded-full bg-amber-600 px-2 text-[10.5px] font-bold text-white shadow-xs hover:bg-amber-700 sm:px-2.5 sm:text-[11px]"
                                        >
                                            <ChefHat className="size-3" />
                                            <span>
                                                {tWaiter("sendToKitchen")}
                                            </span>
                                        </Button>
                                    ) : null}
                                    <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-slate-gray sm:px-2 sm:text-[11px]">
                                        {order.items.length} {tCommon("items")}
                                    </span>
                                </div>
                            </div>

                            {/* Ticket Line Items */}
                            <div className="divide-y divide-hairline/60">
                                {order.items.map(item => {
                                    const stateInfo = itemStateInfo(
                                        item.state,
                                        tWaiter,
                                        (
                                            item as {
                                                delayed?: boolean;
                                            }
                                        ).delayed,
                                        {
                                            cannotPrepare:
                                                tFloor("cannotPrepare"),
                                            overdueLabel:
                                                tFloor("overdueLabel"),
                                        },
                                    );
                                    const {
                                        trayLabel,
                                        isSharedTray,
                                        cleanInstruction,
                                    } = parseServingGroup(
                                        item.specialInstruction,
                                        {
                                            trayNumber: number =>
                                                tFloor("trayNumber", {
                                                    number,
                                                }),
                                            sharedTray: tFloor("sharedTray"),
                                        },
                                    );
                                    const extras = [
                                        item.modifiers
                                            .map(entry => entry.name)
                                            .join(" · "),
                                        cleanInstruction,
                                    ]
                                        .filter(Boolean)
                                        .join(" · ");

                                    return (
                                        <div
                                            key={item.orderItemId}
                                            className="space-y-1.5 px-2.5 py-2 sm:space-y-2 sm:px-3.5 sm:py-2.5"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="min-w-0 flex-1">
                                                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                                                        <span className="flex size-4 shrink-0 items-center justify-center rounded bg-brand-soft text-[10.5px] font-semibold text-brand sm:size-5 sm:text-[11px]">
                                                            {item.quantity}×
                                                        </span>
                                                        <span className="text-[13px] font-medium text-foreground sm:text-[14px]">
                                                            {item.itemName}
                                                        </span>
                                                        {isSharedTray ? (
                                                            <span className="inline-flex items-center gap-1 rounded border border-amber-500/40 bg-amber-500/20 px-1.5 py-0.2 text-[9.5px] font-bold tracking-wider text-amber-950 uppercase dark:text-amber-200">
                                                                🍱 {trayLabel}
                                                            </span>
                                                        ) : (
                                                            <span className="inline-flex items-center gap-1 rounded border border-hairline bg-secondary px-1.5 py-0.2 text-[9px] font-medium tracking-wider text-slate-gray uppercase">
                                                                {tFloor(
                                                                    "separatePlateBadge",
                                                                )}
                                                            </span>
                                                        )}
                                                    </div>

                                                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] sm:gap-2 sm:text-[12px]">
                                                        <span className="inline-flex items-center gap-1 rounded-md bg-secondary px-1.5 py-0.5 font-medium text-slate-gray sm:px-2">
                                                            {item.stationName}
                                                        </span>

                                                        <span
                                                            className={cn(
                                                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-semibold sm:px-2.5",
                                                                stateInfo.badgeClass,
                                                            )}
                                                        >
                                                            {stateInfo.icon}
                                                            <span>
                                                                {
                                                                    stateInfo.label
                                                                }
                                                            </span>
                                                        </span>

                                                        {extras ? (
                                                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 font-medium text-amber-700 dark:text-amber-300 sm:px-2">
                                                                <Tag className="size-3" />
                                                                {extras}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                </div>

                                                <div className="flex shrink-0 flex-col items-end gap-1">
                                                    <span
                                                        className={cn(
                                                            "text-[12.5px] font-semibold sm:text-[14px]",
                                                            item.state ===
                                                                "CANNOT_PREPARE" ||
                                                                item.state ===
                                                                    "CANCELLED" ||
                                                                item.state ===
                                                                    "VOIDED"
                                                                ? "text-muted-foreground line-through"
                                                                : "text-foreground",
                                                        )}
                                                    >
                                                        {formatEtb(
                                                            lineTotal(
                                                                item.unitPrice,
                                                                item.quantity,
                                                                item.modifiers,
                                                            ),
                                                        )}
                                                    </span>
                                                    <div className="flex items-center gap-1.5">
                                                        {item.state ===
                                                            "CONFIRMED" &&
                                                        table.mine ? (
                                                            <Button
                                                                size="sm"
                                                                onClick={() =>
                                                                    onSendToKitchen(
                                                                        order.orderId,
                                                                    )
                                                                }
                                                                disabled={
                                                                    isSendingToKitchen
                                                                }
                                                                className="h-6 gap-1 rounded-full bg-amber-600 px-2 text-[10.5px] font-bold text-white shadow-xs hover:bg-amber-700"
                                                            >
                                                                <ChefHat className="size-3" />
                                                                <span>
                                                                    {tWaiter(
                                                                        "sendToKitchen",
                                                                    )}
                                                                </span>
                                                            </Button>
                                                        ) : null}
                                                        {table.tableSessionId ? (
                                                            <WaiterMarkServedButton
                                                                item={item}
                                                                tableSessionId={
                                                                    table.tableSessionId
                                                                }
                                                            />
                                                        ) : null}
                                                    </div>
                                                </div>
                                            </div>

                                            {table.tableSessionId ? (
                                                <WaiterOrderItemActions
                                                    item={item}
                                                    tableSessionId={
                                                        table.tableSessionId
                                                    }
                                                    billPaid={
                                                        session.bill?.status ===
                                                            "PAID" ||
                                                        session.bill?.status ===
                                                            "CLOSED"
                                                    }
                                                    className="pt-0.5"
                                                />
                                            ) : null}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="relative flex flex-col items-center justify-center gap-2 overflow-hidden rounded-[14px] border border-dashed border-hairline bg-card/60 px-3 py-4 text-center text-slate-gray sm:gap-2.5 sm:rounded-[18px] sm:px-5 sm:py-5">
                    <div className="flex size-9 items-center justify-center rounded-xl border border-primary-border bg-primary-soft text-primary shadow-xs sm:size-10">
                        <UtensilsCrossed className="size-4" />
                    </div>
                    <div className="max-w-sm space-y-0.5">
                        <p className="text-[13px] font-bold text-foreground sm:text-[14px]">
                            {tWaiter("noOrders")}
                        </p>
                        <p className="text-[11px] leading-snug text-muted-foreground sm:text-[12px]">
                            {tWaiter("openMenuToOrder")}
                        </p>
                    </div>
                    {canOrder ? (
                        <Button
                            onClick={() => setMenuOpen(true)}
                            className="h-8 gap-1.5 rounded-xl bg-primary px-3.5 text-[12px] font-semibold text-primary-foreground shadow-sm shadow-primary/20 transition-all hover:bg-primary-deep active:scale-95 sm:h-9 sm:px-4 sm:text-[12.5px]"
                        >
                            <Plus className="size-3.5" />
                            <span>{tWaiter("addFirstOrder")}</span>
                        </Button>
                    ) : null}
                </div>
            )}
        </div>
    );
}
