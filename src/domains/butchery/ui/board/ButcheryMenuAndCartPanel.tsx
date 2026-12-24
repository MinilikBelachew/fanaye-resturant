"use client";

import type React from "react";
import { Beef, Minus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { ButcheryMenuItem } from "@/context/services/butcheryApi";
import BankTransferCapture from "@/domains/payments/ui/BankTransferCapture";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import {
    resolveButcheryItemImage,
    type ButcheryCartLine,
    type ButcheryChannel,
    type ButcheryTab,
    type TButchery,
    type TransferCaptureValue,
} from "./butcheryBoardTypes";

export function ButcheryCategoryPills({
    t,
    categories,
    selectedCategory,
    onSelectCategory,
}: {
    t: TButchery;
    categories: string[];
    selectedCategory: string;
    onSelectCategory: (category: string) => void;
}) {
    if (categories.length === 0) return null;

    return (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
                type="button"
                onClick={() => onSelectCategory("ALL")}
                className={cn(
                    "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border transition",
                    selectedCategory === "ALL"
                        ? "border-foreground bg-foreground text-background"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
            >
                {t("allCategories")}
            </button>
            {categories.map(cat => (
                <button
                    key={cat}
                    type="button"
                    onClick={() => onSelectCategory(cat)}
                    className={cn(
                        "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border transition",
                        selectedCategory === cat
                            ? "border-foreground bg-foreground text-background"
                            : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                >
                    {cat}
                </button>
            ))}
        </div>
    );
}

export function ButcheryMenuGrid({
    t,
    filteredMenuItems,
    cart,
    busy,
    portions,
    total,
    panelRef,
    onToggleItem,
}: {
    t: TButchery;
    filteredMenuItems: ButcheryMenuItem[];
    cart: ButcheryCartLine[];
    busy: boolean;
    portions: number;
    total: number;
    panelRef: React.RefObject<HTMLFormElement | null>;
    onToggleItem: (item: ButcheryMenuItem) => void;
}) {
    return (
        <div className="lg:col-span-7 order-1 space-y-3">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2">
                {filteredMenuItems.map(item => {
                    const img = resolveButcheryItemImage(item);
                    const selected = cart.find(
                        line => line.item.id === item.id,
                    );
                    return (
                        <button
                            key={item.id}
                            type="button"
                            disabled={busy}
                            onClick={() => onToggleItem(item)}
                            className={cn(
                                "group text-left rounded-xl border bg-card overflow-hidden transition-all active:scale-[0.98]",
                                selected
                                    ? "border-primary ring-2 ring-primary/30"
                                    : "border-hairline hover:border-border",
                            )}
                        >
                            <div className="relative h-16 sm:h-20 w-full bg-muted/40 overflow-hidden flex items-center justify-center">
                                {img ? (
                                    <img
                                        src={img}
                                        alt={item.name}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <Beef className="size-6 text-muted-foreground/40" />
                                )}
                                {selected && (
                                    <span className="absolute right-1.5 top-1.5 rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                                        {selected.quantity}
                                    </span>
                                )}
                            </div>
                            <div className="p-1.5 space-y-0.5">
                                <div className="text-[11px] font-semibold text-foreground line-clamp-1">
                                    {item.name}
                                </div>
                                <div className="text-[10px] font-bold text-primary">
                                    {formatEtb(item.price)}
                                </div>
                            </div>
                        </button>
                    );
                })}
            </div>
            {cart.length > 0 && (
                <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-between lg:hidden"
                    onClick={() =>
                        panelRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "start",
                        })
                    }
                >
                    <span>
                        {t("orderTotal")} ({portions})
                    </span>
                    {formatEtb(total)}
                </Button>
            )}
        </div>
    );
}

export function ButcheryOrderPanel({
    t,
    panelRef,
    activeTab,
    channel,
    cart,
    busy,
    creatingTakeaway,
    creatingKitchen,
    paymentMethod,
    onChangePaymentMethod,
    transferCapture,
    onChangeTransferCapture,
    portions,
    total,
    onChangeCart,
    onChangeLine,
    onSubmitTakeaway,
    onSubmitKitchen,
}: {
    t: TButchery;
    panelRef: React.RefObject<HTMLFormElement | null>;
    activeTab: ButcheryTab;
    channel: ButcheryChannel;
    cart: ButcheryCartLine[];
    busy: boolean;
    creatingTakeaway: boolean;
    creatingKitchen: boolean;
    paymentMethod: "CASH" | "TRANSFER";
    onChangePaymentMethod: (method: "CASH" | "TRANSFER") => void;
    transferCapture: TransferCaptureValue;
    onChangeTransferCapture: (val: TransferCaptureValue) => void;
    portions: number;
    total: number;
    onChangeCart: (
        update: (current: ButcheryCartLine[]) => ButcheryCartLine[],
    ) => void;
    onChangeLine: (
        id: string,
        update: (line: ButcheryCartLine) => ButcheryCartLine,
    ) => void;
    onSubmitTakeaway: (e: React.FormEvent) => Promise<void>;
    onSubmitKitchen: (e: React.FormEvent) => Promise<void>;
}) {
    return (
        <form
            ref={panelRef}
            onSubmit={
                activeTab === "takeaway" ? onSubmitTakeaway : onSubmitKitchen
            }
            className="scroll-mt-20 lg:col-span-5 lg:row-span-2 order-2 lg:sticky lg:top-20 rounded-2xl border border-hairline bg-card p-3 sm:p-4 shadow-subtle space-y-3"
        >
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Beef className="size-4 text-rose-500" />
                    <h2 className="text-sm font-bold text-foreground">
                        {activeTab === "takeaway"
                            ? t("takeawaySale")
                            : t("guestToKitchen")}
                    </h2>
                </div>
                {cart.length > 0 && (
                    <button
                        type="button"
                        disabled={busy}
                        onClick={() => onChangeCart(() => [])}
                        className="text-[11px] text-muted-foreground hover:text-foreground"
                    >
                        {t("clearCart")}
                    </button>
                )}
            </div>

            {cart.length ? (
                <div className="max-h-[45dvh] space-y-2 overflow-y-auto">
                    {cart.map(({ item, quantity, note }) => (
                        <div
                            key={item.id}
                            className="space-y-2 rounded-xl border border-hairline p-3"
                        >
                            <div className="flex items-start justify-between gap-2 text-sm font-semibold">
                                <span className="min-w-0 break-words">
                                    {item.name}
                                </span>
                                <span className="shrink-0 tabular-nums">
                                    {formatEtb(
                                        (Math.round(item.price * 100) *
                                            quantity) /
                                            100,
                                    )}
                                </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs text-muted-foreground">
                                    {formatEtb(item.price)} &times; {quantity}
                                </span>
                                <div className="flex items-center gap-1">
                                    <div
                                        role="group"
                                        aria-label={
                                            t("quantity") + " " + item.name
                                        }
                                        className="flex items-center rounded-xl border border-hairline"
                                    >
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            aria-label={item.name + " -1"}
                                            disabled={busy || quantity <= 1}
                                            onClick={() =>
                                                onChangeLine(item.id, line => ({
                                                    ...line,
                                                    quantity: Math.max(
                                                        1,
                                                        line.quantity - 1,
                                                    ),
                                                }))
                                            }
                                        >
                                            <Minus className="size-4" />
                                        </Button>
                                        <output className="min-w-8 text-center text-sm font-semibold tabular-nums">
                                            {quantity}
                                        </output>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            aria-label={item.name + " +1"}
                                            disabled={busy}
                                            onClick={() =>
                                                onChangeLine(item.id, line => ({
                                                    ...line,
                                                    quantity: line.quantity + 1,
                                                }))
                                            }
                                        >
                                            <Plus className="size-4" />
                                        </Button>
                                    </div>
                                    <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        aria-label={
                                            t("removeItem") + " " + item.name
                                        }
                                        disabled={busy}
                                        onClick={() =>
                                            onChangeCart(lines =>
                                                lines.filter(
                                                    line =>
                                                        line.item.id !==
                                                        item.id,
                                                ),
                                            )
                                        }
                                    >
                                        <Trash2 className="size-4 text-rose-500" />
                                    </Button>
                                </div>
                            </div>
                            <Input
                                type="text"
                                disabled={busy}
                                aria-label={item.name + " " + t("noteOptional")}
                                value={note}
                                placeholder={t(
                                    channel === "kitchen"
                                        ? "kitchenNote"
                                        : "noteOptional",
                                )}
                                onChange={e => {
                                    const value = e.target.value;
                                    onChangeLine(item.id, line => ({
                                        ...line,
                                        note: value,
                                    }));
                                }}
                                className="h-9 text-xs"
                            />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="rounded-xl border border-dashed border-border p-3 text-center text-xs text-muted-foreground">
                    {t("tapMeatItem")}
                </div>
            )}

            {/* Payment (Takeaway) */}
            {activeTab === "takeaway" && (
                <>
                    <div className="space-y-1.5">
                        <label className="text-xs font-medium text-foreground">
                            {t("paymentMethod")}
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                            {(["CASH", "TRANSFER"] as const).map(m => (
                                <button
                                    key={m}
                                    type="button"
                                    onClick={() => onChangePaymentMethod(m)}
                                    className={cn(
                                        "h-9 rounded-lg border text-xs font-semibold transition",
                                        paymentMethod === m
                                            ? "border-foreground bg-foreground text-background"
                                            : "border-border bg-background text-foreground",
                                    )}
                                >
                                    {m === "CASH"
                                        ? t("payCash")
                                        : t("payTransfer")}
                                </button>
                            ))}
                        </div>
                    </div>

                    {paymentMethod === "TRANSFER" ? (
                        <BankTransferCapture
                            compact
                            value={transferCapture}
                            onChange={onChangeTransferCapture}
                        />
                    ) : null}
                </>
            )}

            <div className="rounded-xl bg-muted/50 border border-border/60 px-3.5 py-2.5 flex items-center justify-between">
                <div className="text-xs font-medium text-muted-foreground">
                    {t("orderTotal")} ({portions})
                </div>
                <span className="text-base font-bold text-foreground">
                    {formatEtb(total)}
                </span>
            </div>

            <Button
                type="submit"
                disabled={creatingTakeaway || creatingKitchen || !cart.length}
                className="w-full h-10 text-xs font-semibold"
            >
                {creatingTakeaway || creatingKitchen
                    ? t("submitting")
                    : activeTab === "takeaway"
                      ? t("recordSale")
                      : t("guestToKitchen")}
            </Button>
        </form>
    );
}
