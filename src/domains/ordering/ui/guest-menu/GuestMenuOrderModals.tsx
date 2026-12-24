"use client";

import { Check, Minus, Plus, Send, ShoppingBag, X } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { PublicMenuItem } from "@/context/services/qrMenuApi";
import { formatEtb } from "@/lib/money";
import type { GuestCartItem } from "./guestMenuTypes";

export function GuestItemModifierModal({
    isAm,
    item,
    selectedOptionIds,
    onToggleOption,
    comment,
    onChangeComment,
    quantity,
    onChangeQuantity,
    currentPrice,
    onClose,
    onAddToCart,
}: {
    isAm: boolean;
    item: PublicMenuItem | null;
    selectedOptionIds: string[];
    onToggleOption: (
        groupId: string,
        optionId: string,
        maxSelections: number,
    ) => void;
    comment: string;
    onChangeComment: (value: string) => void;
    quantity: number;
    onChangeQuantity: (updater: (q: number) => number) => void;
    currentPrice: number;
    onClose: () => void;
    onAddToCart: () => void;
}) {
    if (!item) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs p-0 sm:items-center sm:p-4 animate-in fade-in duration-200">
            <div className="relative flex max-h-[90vh] w-full max-w-md flex-col rounded-t-[32px] sm:rounded-[32px] bg-white p-6 shadow-2xl overflow-y-auto dark:bg-slate-900 dark:text-slate-100">
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                        <h3 className="text-lg font-black text-slate-900 dark:text-slate-50">
                            {item.name}
                        </h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {item.description ||
                                (isAm ? "ትዕዛዝዎን ያብጁ" : "Customize your order")}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {/* Modifier Groups */}
                <div className="mt-4 space-y-4 divide-y divide-slate-100 dark:divide-slate-800">
                    {item.modifierGroups.map(group => (
                        <div key={group.id} className="pt-3 first:pt-0">
                            <div className="flex items-center justify-between">
                                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                    {group.name}
                                </h4>
                                <span className="text-[10px] font-semibold text-slate-400">
                                    {group.required
                                        ? isAm
                                            ? "አስፈላጊ"
                                            : "Required"
                                        : isAm
                                          ? `አማራጭ (እስከ ${group.maxSelections})`
                                          : `Optional (Max ${group.maxSelections})`}
                                </span>
                            </div>

                            <div className="mt-2 space-y-1.5">
                                {group.options.map(option => {
                                    const isSelected =
                                        selectedOptionIds.includes(option.id);
                                    return (
                                        <div
                                            key={option.id}
                                            onClick={() =>
                                                onToggleOption(
                                                    group.id,
                                                    option.id,
                                                    group.maxSelections,
                                                )
                                            }
                                            className={`flex cursor-pointer items-center justify-between rounded-xl border p-2.5 text-xs transition-colors ${
                                                isSelected
                                                    ? "border-amber-500 bg-amber-500/10 text-amber-950 font-semibold dark:text-amber-100 dark:bg-amber-500/20"
                                                    : "border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                                            }`}
                                        >
                                            <div className="flex items-center gap-2">
                                                <span
                                                    className={`flex size-4 items-center justify-center rounded-full border ${
                                                        isSelected
                                                            ? "border-amber-600 bg-amber-600 text-white"
                                                            : "border-slate-300 dark:border-slate-600"
                                                    }`}
                                                >
                                                    {isSelected ? (
                                                        <Check className="size-2.5 stroke-[3]" />
                                                    ) : null}
                                                </span>
                                                <span>{option.name}</span>
                                            </div>
                                            {Number(option.priceDelta) > 0 ? (
                                                <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                                                    +
                                                    {formatEtb(
                                                        Number(
                                                            option.priceDelta,
                                                        ),
                                                    )}
                                                </span>
                                            ) : (
                                                <span className="text-[10px] text-slate-400">
                                                    {isAm ? "ነፃ" : "Free"}
                                                </span>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    ))}

                    {/* Special Instructions */}
                    <div className="pt-3">
                        <label className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {isAm ? "ልዩ መመሪያዎች" : "Special Instructions"}
                        </label>
                        <Input
                            value={comment}
                            onChange={e => onChangeComment(e.target.value)}
                            placeholder={
                                isAm
                                    ? "ምሳሌ፡ ሚጥሚጣ በጎን፣ በረዶ ጨምሩበት..."
                                    : "e.g. Mitmita on the side, extra ice, no onions…"
                            }
                            className="mt-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                    </div>

                    {/* Quantity Selector */}
                    <div className="pt-4 flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            {isAm ? "ብዛት" : "Quantity"}
                        </span>
                        <div className="flex items-center gap-3">
                            <button
                                onClick={() =>
                                    onChangeQuantity(q => Math.max(1, q - 1))
                                }
                                className="flex size-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                <Minus className="size-3.5" />
                            </button>
                            <span className="w-5 text-center text-sm font-black text-slate-900 dark:text-slate-100">
                                {quantity}
                            </span>
                            <button
                                onClick={() => onChangeQuantity(q => q + 1)}
                                className="flex size-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                            >
                                <Plus className="size-3.5" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Add to Cart Button */}
                <div className="mt-6">
                    <Button
                        onClick={onAddToCart}
                        className="w-full gap-2 rounded-2xl bg-amber-600 py-6 text-sm font-bold text-white hover:bg-amber-700 shadow-md"
                    >
                        <span>{isAm ? "ወደ ትዕዛዝ ጨምር" : "Add to Order"}</span>
                        <span>·</span>
                        <span>{formatEtb(currentPrice)}</span>
                    </Button>
                </div>
            </div>
        </div>
    );
}

export function GuestCartDrawerModal({
    open,
    isAm,
    tableDisplayName,
    cart,
    cartTotal,
    customerCount,
    onChangeCustomerCount,
    orderNotes,
    onChangeOrderNotes,
    isSubmittingOrder,
    onRemoveLine,
    onSendOrder,
    onClose,
}: {
    open: boolean;
    isAm: boolean;
    tableDisplayName?: string;
    cart: GuestCartItem[];
    cartTotal: number;
    customerCount: number;
    onChangeCustomerCount: (count: number) => void;
    orderNotes: string;
    onChangeOrderNotes: (notes: string) => void;
    isSubmittingOrder: boolean;
    onRemoveLine: (cartId: string) => void;
    onSendOrder: () => Promise<void>;
    onClose: () => void;
}) {
    if (!open) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs p-0 sm:items-center sm:p-4 animate-in fade-in duration-200">
            <div className="relative flex max-h-[90vh] w-full max-w-md flex-col rounded-t-[32px] sm:rounded-[32px] bg-white p-6 shadow-2xl overflow-y-auto dark:bg-slate-900 dark:text-slate-100">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                    <div>
                        <h3 className="text-lg font-black text-slate-900 flex items-center gap-2 dark:text-slate-50">
                            <ShoppingBag className="size-5 text-amber-600 dark:text-amber-400" />
                            {isAm ? "የጠረጴዛዎ ትዕዛዝ" : "Your Table Order"}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            {tableDisplayName} ·{" "}
                            {isAm
                                ? "ወደ ኩሽና ለመላክ ዝግጁ"
                                : "Ready to send to the kitchen"}
                        </p>
                    </div>
                    <button
                        onClick={onClose}
                        className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {cart.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-400">
                        {isAm ? "ትዕዛዝዎ ባዶ ነው።" : "Your cart is empty."}
                    </div>
                ) : (
                    <div className="mt-3 space-y-3 divide-y divide-slate-100 dark:divide-slate-800">
                        {cart.map(line => (
                            <div
                                key={line.cartId}
                                className="pt-3 first:pt-0 flex items-start justify-between gap-3"
                            >
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                        {line.quantity}x {line.item.name}
                                    </h4>
                                    {line.selectedOptions.length > 0 ? (
                                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                            {line.selectedOptions
                                                .map(o => o.name)
                                                .join(", ")}
                                        </p>
                                    ) : null}
                                    {line.comment ? (
                                        <p className="text-[10px] italic text-amber-700 dark:text-amber-300">
                                            {isAm ? "ማስታወሻ፡ " : "Note: "}
                                            &ldquo;{line.comment}&rdquo;
                                        </p>
                                    ) : null}
                                </div>

                                <div className="flex items-center gap-2 flex-shrink-0">
                                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">
                                        {formatEtb(line.totalPrice)}
                                    </span>
                                    <button
                                        onClick={() =>
                                            onRemoveLine(line.cartId)
                                        }
                                        className="text-slate-400 hover:text-rose-600"
                                    >
                                        <X className="size-4" />
                                    </button>
                                </div>
                            </div>
                        ))}

                        {/* Diners Count & General Note */}
                        <div className="pt-3 space-y-3">
                            <div className="flex items-center justify-between text-xs">
                                <span className="font-semibold text-slate-700 dark:text-slate-300">
                                    {isAm
                                        ? "በጠረጴዛው ያሉ እንግዶች፡"
                                        : "Guests at table:"}
                                </span>
                                <div className="flex items-center gap-2">
                                    {[1, 2, 4, 6, 8].map(count => (
                                        <button
                                            key={count}
                                            onClick={() =>
                                                onChangeCustomerCount(count)
                                            }
                                            className={`size-6 rounded-full text-[11px] font-bold ${
                                                customerCount === count
                                                    ? "bg-slate-900 text-white dark:bg-amber-500 dark:text-slate-950"
                                                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                            }`}
                                        >
                                            {count}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                    {isAm
                                        ? "የጠረጴዛ ማስታወሻ (አማራጭ)"
                                        : "Table Note (Optional)"}
                                </label>
                                <Input
                                    value={orderNotes}
                                    onChange={e =>
                                        onChangeOrderNotes(e.target.value)
                                    }
                                    placeholder={
                                        isAm
                                            ? "ምሳሌ፡ መጠጦችን መጀመሪያ አምጡ፣ ተጨማሪ ብርጭቆ..."
                                            : "e.g. Please bring drinks first, extra glasses…"
                                    }
                                    className="mt-1 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                                />
                            </div>
                        </div>

                        {/* Total & Submit Button */}
                        <div className="pt-4 space-y-3">
                            <div className="flex items-center justify-between text-sm font-black text-slate-900 dark:text-slate-50">
                                <span>
                                    {isAm ? "አጠቃላይ ድምር" : "Order Total"}
                                </span>
                                <span className="text-amber-600 text-base dark:text-amber-400">
                                    {formatEtb(cartTotal)}
                                </span>
                            </div>

                            <Button
                                onClick={onSendOrder}
                                disabled={isSubmittingOrder}
                                className="w-full gap-2 rounded-2xl bg-slate-900 py-6 text-sm font-bold text-white hover:bg-slate-800 shadow-xl dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400"
                            >
                                {isSubmittingOrder ? (
                                    <RestorchSpinner className="size-4 " />
                                ) : (
                                    <Send className="size-4 text-amber-400" />
                                )}
                                <span>
                                    {isAm
                                        ? "ትዕዛዙን ወደ ኩሽና ላክ"
                                        : "Send Order to Kitchen"}
                                </span>
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
