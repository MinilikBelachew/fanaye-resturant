import {
    Armchair,
    ChevronLeft,
    Minus,
    Plus,
    ReceiptText,
    Search,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { chairLabel, lineTotal } from "./counterCart";
import { type StationCounterState } from "./useStationCounter";

export default function CounterOrder({
    counter,
}: {
    counter: StationCounterState;
}) {
    const {
        t,
        submitting,
        requestingBill,
        search,
        setSearch,
        selectedCategory,
        setSelectedCategory,
        cart,
        selectedChair,
        sendToPrepQueue,
        setSendToPrepQueue,
        selectedChairOrder,
        clearChairSelection,
        categories,
        filteredItems,
        cartTotal,
        cartCount,
        openModifierPicker,
        updateQty,
        handleSubmitOrder,
        handleRequestBill,
    } = counter;
    if (selectedChair === null) return null;
    const openChairItems = (selectedChairOrder?.items ?? []).filter(
        it => it.state !== "CANCELLED",
    );
    const existingChairTotal = selectedChairOrder
        ? Number(selectedChairOrder.estimatedTotal)
        : 0;
    const combinedChairTotal = existingChairTotal + cartTotal;
    return (
        <div
            className={cn(
                "grid gap-5 lg:grid-cols-[minmax(0,1fr)_390px]",
                cartCount > 0 && "pb-20 lg:pb-0",
            )}
        >
            <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-hairline bg-card px-3 py-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                        <Armchair className="size-4 shrink-0 text-primary" />
                        <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-foreground">
                                {selectedChairOrder
                                    ? t("orderingOnOpenChair", {
                                          chair: chairLabel(selectedChair),
                                          total: formatEtb(
                                              Number(
                                                  selectedChairOrder.estimatedTotal,
                                              ),
                                          ),
                                      })
                                    : t("orderingOnNewChair", {
                                          chair: chairLabel(selectedChair),
                                      })}
                            </p>
                        </div>
                    </div>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 shrink-0 rounded-xl px-2.5 text-[11px]"
                        onClick={clearChairSelection}
                    >
                        <ChevronLeft className="mr-1 size-3.5" />
                        {t("changeChair")}
                    </Button>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                    <div className="relative w-full sm:min-w-[220px] sm:flex-1">
                        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-gray" />
                        <Input
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            placeholder={t("searchPlaceholder")}
                            className="h-10 rounded-xl pl-9"
                        />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                        {categories.map(cat => (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={cn(
                                    "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
                                    selectedCategory === cat
                                        ? "border-primary bg-primary-soft text-primary"
                                        : "border-hairline bg-card text-slate-gray hover:text-foreground",
                                )}
                            >
                                {cat === "ALL" ? t("allCategories") : cat}
                            </button>
                        ))}
                    </div>
                </div>

                {filteredItems.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-hairline bg-card py-12 text-center text-sm text-slate-gray">
                        {t("noMenuItems")}
                    </div>
                ) : (
                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {filteredItems.map(item => (
                            <button
                                key={item.id}
                                type="button"
                                disabled={item.soldOut}
                                onClick={() => openModifierPicker(item)}
                                className={cn(
                                    "flex flex-col justify-between rounded-2xl border p-4 text-left transition-all",
                                    item.soldOut
                                        ? "cursor-not-allowed border-hairline bg-muted/40 opacity-60"
                                        : "border-hairline bg-card hover:border-primary/50 hover:shadow-sm active:scale-[0.99]",
                                )}
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-2">
                                        <h3 className="text-[14px] font-semibold text-foreground">
                                            {item.name}
                                        </h3>
                                        <span className="shrink-0 text-[13px] font-bold text-primary">
                                            {formatEtb(Number(item.price))}
                                        </span>
                                    </div>
                                    {item.categoryName ? (
                                        <p className="mt-0.5 text-[11px] text-slate-gray">
                                            {item.categoryName}
                                        </p>
                                    ) : null}
                                </div>

                                <div className="mt-3 flex items-center justify-between text-[11px]">
                                    {item.soldOut ? (
                                        <span className="rounded-full bg-destructive-soft px-2 py-0.5 font-medium text-destructive">
                                            {t("soldOut")}
                                        </span>
                                    ) : item.remainingQty != null ? (
                                        <span className="rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                                            {t("leftCount", {
                                                count: item.remainingQty,
                                            })}
                                        </span>
                                    ) : (
                                        <span className="text-slate-gray">
                                            {item.modifierGroups.length > 0
                                                ? t("customizable")
                                                : t("tapToAdd")}
                                        </span>
                                    )}
                                    <Plus className="size-4 text-primary" />
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div
                id="counter-cart"
                className="flex h-fit flex-col gap-4 rounded-2xl border border-hairline bg-card p-4 lg:sticky lg:top-4"
            >
                {selectedChairOrder && openChairItems.length > 0 ? (
                    <div
                        data-testid="open-chair-items"
                        className="space-y-2 rounded-xl border border-amber-200/80 bg-amber-50/60 p-3 dark:border-amber-800/60 dark:bg-amber-950/30"
                    >
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-amber-950 dark:text-amber-100">
                                {t("openChairItemsHeading", {
                                    chair: chairLabel(selectedChair),
                                })}
                            </span>
                            <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                                {formatEtb(existingChairTotal)}
                            </span>
                        </div>
                        <div className="max-h-[140px] space-y-1 overflow-y-auto pr-1">
                            {openChairItems.map(it => (
                                <div
                                    key={it.id}
                                    className="flex items-start justify-between gap-2 text-[11px]"
                                >
                                    <span className="min-w-0 text-amber-950/90 dark:text-amber-100/90">
                                        {it.quantity}× {it.itemName}
                                        {it.modifiers.length > 0
                                            ? ` (${it.modifiers.join(", ")})`
                                            : ""}
                                    </span>
                                    <span className="shrink-0 font-medium text-amber-950 dark:text-amber-100">
                                        {formatEtb(Number(it.lineTotal))}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : null}

                <div className="flex items-center justify-between border-b border-hairline pb-3">
                    <h2 className="text-[15px] font-semibold text-foreground">
                        {t("cartTitle")}
                    </h2>
                    <span className="text-[13px] font-bold text-foreground">
                        {formatEtb(cartTotal)}
                    </span>
                </div>

                {cart.length === 0 ? (
                    <p className="py-6 text-center text-xs text-slate-gray">
                        {selectedChairOrder
                            ? t("openChairCartHint", {
                                  chair: chairLabel(selectedChair),
                              })
                            : t("emptyCartForChair", {
                                  chair: chairLabel(selectedChair),
                              })}
                    </p>
                ) : (
                    <div className="max-h-[260px] space-y-2.5 overflow-y-auto pr-1">
                        {cart.map(line => (
                            <div
                                key={line.key}
                                className="flex items-start justify-between gap-2 rounded-xl border border-hairline bg-surface-ivory p-2.5"
                            >
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[13px] font-medium text-foreground">
                                        {line.menuItem.name}
                                    </p>
                                    {line.modifierLabels.length > 0 ? (
                                        <p className="text-[11px] text-slate-gray">
                                            {line.modifierLabels.join(", ")}
                                        </p>
                                    ) : null}
                                    {line.specialInstruction ? (
                                        <p className="text-[11px] italic text-slate-gray">
                                            {line.specialInstruction}
                                        </p>
                                    ) : null}
                                    <p className="mt-0.5 text-[11px] font-semibold text-primary">
                                        {formatEtb(lineTotal(line))}
                                    </p>
                                </div>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        onClick={() => updateQty(line.key, -1)}
                                        className="flex size-7 items-center justify-center rounded-lg border border-hairline bg-background text-foreground hover:bg-secondary"
                                    >
                                        <Minus className="size-3" />
                                    </button>
                                    <span className="w-6 text-center text-xs font-semibold">
                                        {line.quantity}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => updateQty(line.key, 1)}
                                        className="flex size-7 items-center justify-center rounded-lg border border-hairline bg-background text-foreground hover:bg-secondary"
                                    >
                                        <Plus className="size-3" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <label className="flex cursor-pointer items-center justify-between rounded-xl border border-hairline bg-surface-ivory px-3 py-2 text-xs">
                    <span className="text-foreground">
                        {t("sendToPrepLabel")}
                    </span>
                    <input
                        type="checkbox"
                        checked={sendToPrepQueue}
                        onChange={e => setSendToPrepQueue(e.target.checked)}
                        className="size-4 accent-primary"
                    />
                </label>

                <div className="space-y-2 border-t border-hairline pt-3">
                    {selectedChairOrder ? (
                        <div className="flex items-center justify-between rounded-xl bg-secondary/50 px-3 py-2 text-xs">
                            <span className="font-medium text-foreground">
                                {t("chairBillTotalLabel")}
                            </span>
                            <span className="font-bold text-primary">
                                {formatEtb(combinedChairTotal)}
                            </span>
                        </div>
                    ) : null}
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-gray">
                        {t("directCollectHeading")}
                    </p>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {selectedChairOrder &&
                        openChairItems.length > 0 &&
                        cart.length === 0 ? (
                            <Button
                                type="button"
                                disabled={submitting || requestingBill}
                                onClick={() =>
                                    void handleRequestBill(selectedChairOrder, {
                                        navigateToTabs: true,
                                    })
                                }
                                className="h-10 rounded-xl text-xs font-semibold"
                            >
                                <ReceiptText className="mr-1.5 size-3.5" />
                                {t("requestChairBillWithTotal", {
                                    total: formatEtb(existingChairTotal),
                                })}
                            </Button>
                        ) : (
                            <Button
                                type="button"
                                disabled={
                                    submitting ||
                                    requestingBill ||
                                    cart.length === 0
                                }
                                onClick={() =>
                                    void handleSubmitOrder("self_request_bill")
                                }
                                className="h-10 rounded-xl text-xs font-semibold"
                            >
                                <ReceiptText className="mr-1.5 size-3.5" />
                                {selectedChairOrder
                                    ? t("placeAndRequestFullBill", {
                                          total: formatEtb(combinedChairTotal),
                                      })
                                    : t("placeAndRequestBill")}
                            </Button>
                        )}
                        <Button
                            type="button"
                            variant="outline"
                            disabled={
                                submitting ||
                                requestingBill ||
                                cart.length === 0
                            }
                            onClick={() => void handleSubmitOrder("self_open")}
                            className="h-10 rounded-xl text-xs font-semibold"
                        >
                            {t("keepOpenTab")}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
