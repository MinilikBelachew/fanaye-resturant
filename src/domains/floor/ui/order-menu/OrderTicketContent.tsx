import { useState } from "react";
import {
    ChevronDown,
    ChevronUp,
    Minus,
    Plus,
    Receipt,
    SlidersHorizontal,
    Trash2,
    X,
} from "lucide-react";
import { unitPriceFor, type MenuItem } from "@/domains/catalog/domain/menu";
import { formatModifiers } from "@/domains/catalog/domain/modifiers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEtb } from "@/lib/money";
import { ServingGroupType } from "@/domains/fulfillment/application/servingGroup";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";
import { type BasketLine } from "./basket";

/**
 * Reusable Ticket Content Component (shared by Desktop Sidebar and Mobile Drawer)
 */
export default function OrderTicketContent({
    tableLabel,
    variant = "waiter",
    isVip = false,
    lines,
    menuItems,
    pieceCount,
    basketTotal,
    sending,
    error,
    onChangeQty,
    onRemoveLine,
    onClearAll,
    onEditLine,
    onInstructionChange,
    onServingGroupChange,
    onPieceInstructionChange,
    onPieceServingGroupChange,
    onSetAllServingGroup,
    onCloseMobile,
    onSubmit,
}: {
    tableLabel: string;
    variant?: "waiter" | "dispatcher";
    isVip?: boolean;
    lines: BasketLine[];
    menuItems: MenuItem[];
    pieceCount: number;
    basketTotal: number;
    sending: boolean;
    error: string;
    onChangeQty: (lineId: string, delta: number) => void;
    onRemoveLine: (lineId: string) => void;
    onClearAll: () => void;
    onEditLine: (line: BasketLine) => void;
    onInstructionChange: (lineId: string, instruction: string) => void;
    onServingGroupChange: (lineId: string, group: ServingGroupType) => void;
    onPieceInstructionChange: (
        lineId: string,
        index: number,
        instruction: string,
    ) => void;
    onPieceServingGroupChange: (
        lineId: string,
        index: number,
        group: ServingGroupType,
    ) => void;
    onSetAllServingGroup: (group: ServingGroupType) => void;
    onCloseMobile?: () => void;
    onSubmit: () => void;
}) {
    const t = useTranslations("waiter");
    const tExtra = useTranslations("waiterExtra");
    const tCommon = useTranslations("common");
    const isDispatcher = variant === "dispatcher";
    const [expandedNotes, setExpandedNotes] = useState<Record<string, boolean>>(
        {},
    );
    return (
        <div className="flex h-full min-h-0 flex-1 flex-col">
            {/* Header */}
            <div className="shrink-0 border-b border-hairline bg-secondary/30">
                <div className="flex items-center justify-between gap-2 px-5 py-3.5">
                    <div className="flex items-center gap-2 min-w-0">
                        <Receipt className="size-4 shrink-0 text-primary" />
                        <h3 className="truncate text-[14px] font-semibold text-foreground">
                            {isDispatcher
                                ? tExtra("ticketTitleCall", {
                                      table: tableLabel,
                                  })
                                : tExtra("ticketTitleTable", {
                                      table: tableLabel,
                                  })}
                        </h3>
                        {isVip ? (
                            <span className="rounded-full border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-amber-700 dark:text-amber-400 shrink-0">
                                VIP
                            </span>
                        ) : null}
                        <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                            {tExtra("itemCountText", { count: pieceCount })}
                        </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                        {lines.length > 0 ? (
                            <button
                                type="button"
                                onClick={onClearAll}
                                className="text-[12px] font-medium text-slate-gray hover:text-destructive transition-colors cursor-pointer"
                            >
                                {tExtra("clearBtn")}
                            </button>
                        ) : null}
                        {onCloseMobile ? (
                            <button
                                type="button"
                                onClick={onCloseMobile}
                                className="p-1 text-slate-gray hover:text-foreground lg:hidden"
                            >
                                <X className="size-5" />
                            </button>
                        ) : null}
                    </div>
                </div>

                {/* Sub-toolbar for whole table batch plating (only when 2+ items) */}
                {lines.length > 1 && !isDispatcher ? (
                    <div className="flex items-center justify-between border-t border-hairline/60 bg-secondary/40 px-5 py-2">
                        <span className="text-[11px] font-medium text-slate-gray">
                            {tExtra("tableServingLabel")}
                        </span>
                        <div className="inline-flex rounded-lg border border-hairline bg-card p-0.5 shadow-2xs">
                            <button
                                type="button"
                                onClick={() => onSetAllServingGroup("separate")}
                                className={cn(
                                    "rounded-md px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer",
                                    lines.every(
                                        l =>
                                            !l.servingGroup ||
                                            l.servingGroup === "separate",
                                    )
                                        ? "bg-secondary text-foreground font-semibold shadow-2xs border border-hairline"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                🍽️ {tExtra("allSeparate")}
                            </button>
                            <button
                                type="button"
                                onClick={() => onSetAllServingGroup("tray1")}
                                className={cn(
                                    "rounded-md px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer",
                                    lines.every(l => l.servingGroup === "tray1")
                                        ? "bg-amber-500/20 text-amber-950 dark:text-amber-200 border border-amber-500/40 font-semibold shadow-2xs"
                                        : "text-slate-gray hover:text-foreground",
                                )}
                            >
                                🍱 {tExtra("sharedPlatter")}
                            </button>
                        </div>
                    </div>
                ) : null}
            </div>

            {/* Ticket line items list */}
            <div className="min-h-0 flex-1 overflow-y-auto p-4 space-y-3 sidebar-scroll">
                {lines.length === 0 ? (
                    <div className="flex h-64 flex-col items-center justify-center gap-2 px-6 text-center text-slate-gray">
                        <div className="flex size-14 items-center justify-center rounded-full bg-secondary/60">
                            <Receipt className="size-6 text-slate-gray/60" />
                        </div>
                        <p className="text-[15px] font-semibold text-foreground">
                            {isDispatcher
                                ? tExtra("orderEmptyTitle")
                                : tExtra("ticketEmptyTitle")}
                        </p>
                        <p className="text-[13px] leading-relaxed text-slate-gray">
                            {isDispatcher
                                ? tExtra("orderEmptyDesc")
                                : tExtra("ticketEmptyDesc")}
                        </p>
                    </div>
                ) : (
                    lines.map(line => {
                        const item = menuItems.find(
                            entry => entry.id === line.menuItemId,
                        );
                        if (!item) return null;
                        const modifierText = formatModifiers(line.modifiers);
                        const linePrice =
                            unitPriceFor(item, line.modifiers) * line.quantity;

                        return (
                            <div
                                key={line.id}
                                className="relative flex flex-col justify-between gap-2.5 rounded-[16px] border border-hairline bg-card p-3.5 shadow-2xs transition-colors hover:border-brand-border"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 flex-1">
                                        <h4 className="text-[13.5px] font-medium text-foreground">
                                            {item.name}
                                        </h4>
                                        {modifierText ? (
                                            <p className="mt-0.5 text-[11.5px] text-slate-gray">
                                                {modifierText}
                                            </p>
                                        ) : null}
                                    </div>
                                    <span className="text-[13.5px] font-semibold text-foreground shrink-0">
                                        {formatEtb(linePrice)}
                                    </span>
                                </div>

                                {line.quantity === 1 ? (
                                    <>
                                        {/* Plating Selector (Subtle Segmented Pill) */}
                                        {!isDispatcher ? (
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[11px] font-medium text-slate-gray">
                                                    {tExtra("platingLabel")}
                                                </span>
                                                <div className="inline-flex rounded-md border border-hairline bg-secondary/30 p-0.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onServingGroupChange(
                                                                line.id,
                                                                "separate",
                                                            )
                                                        }
                                                        className={cn(
                                                            "rounded px-2.5 py-0.5 text-[10.5px] font-medium transition-all cursor-pointer",
                                                            !line.servingGroup ||
                                                                line.servingGroup ===
                                                                    "separate"
                                                                ? "bg-card text-foreground shadow-2xs border border-hairline font-semibold"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍽️{" "}
                                                        {tExtra(
                                                            "separateOption",
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onServingGroupChange(
                                                                line.id,
                                                                "tray1",
                                                            )
                                                        }
                                                        className={cn(
                                                            "rounded px-2.5 py-0.5 text-[10.5px] font-medium transition-all cursor-pointer",
                                                            line.servingGroup ===
                                                                "tray1"
                                                                ? "bg-amber-500/20 text-amber-950 dark:text-amber-200 border border-amber-500/40 shadow-2xs font-semibold"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍱{" "}
                                                        {tExtra("tray1Option")}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            onServingGroupChange(
                                                                line.id,
                                                                "tray2",
                                                            )
                                                        }
                                                        className={cn(
                                                            "rounded px-2.5 py-0.5 text-[10.5px] font-medium transition-all cursor-pointer",
                                                            line.servingGroup ===
                                                                "tray2"
                                                                ? "bg-orange-500/20 text-orange-950 dark:text-orange-200 border border-orange-500/40 shadow-2xs font-semibold"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍱{" "}
                                                        {tExtra("tray2Option")}
                                                    </button>
                                                </div>
                                            </div>
                                        ) : null}

                                        <Input
                                            value={line.instruction}
                                            onChange={e =>
                                                onInstructionChange(
                                                    line.id,
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                "stationNotePlaceholder",
                                            )}
                                            maxLength={240}
                                            className="h-8 rounded-lg border-hairline bg-secondary/30 px-2.5 text-[12px] placeholder:text-slate-gray/70"
                                        />
                                    </>
                                ) : (
                                    <div className="space-y-2 rounded-xl bg-secondary/20 p-2.5 border border-hairline/60">
                                        <div className="flex items-center justify-between gap-1.5 px-0.5">
                                            {/* Line-Wide Plating Pills */}
                                            {!isDispatcher ? (
                                                <div className="inline-flex rounded-md border border-hairline bg-card p-0.5 shadow-2xs">
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            onServingGroupChange(
                                                                line.id,
                                                                "separate",
                                                            );
                                                            for (
                                                                let i = 0;
                                                                i <
                                                                line.quantity;
                                                                i++
                                                            ) {
                                                                onPieceServingGroupChange(
                                                                    line.id,
                                                                    i,
                                                                    "separate",
                                                                );
                                                            }
                                                        }}
                                                        className={cn(
                                                            "rounded px-2 py-0.5 text-[10px] font-medium transition-all cursor-pointer",
                                                            !line.servingGroup ||
                                                                line.servingGroup ===
                                                                    "separate"
                                                                ? "bg-secondary text-foreground font-semibold shadow-2xs border border-hairline"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍽️{" "}
                                                        {tExtra(
                                                            "separateOption",
                                                        )}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            onServingGroupChange(
                                                                line.id,
                                                                "tray1",
                                                            );
                                                            for (
                                                                let i = 0;
                                                                i <
                                                                line.quantity;
                                                                i++
                                                            ) {
                                                                onPieceServingGroupChange(
                                                                    line.id,
                                                                    i,
                                                                    "tray1",
                                                                );
                                                            }
                                                        }}
                                                        className={cn(
                                                            "rounded px-2 py-0.5 text-[10px] font-medium transition-all cursor-pointer",
                                                            line.servingGroup ===
                                                                "tray1"
                                                                ? "bg-amber-500/20 text-amber-950 dark:text-amber-200 border border-amber-500/40 shadow-2xs font-semibold"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍱{" "}
                                                        {tExtra("tray1Option")}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            onServingGroupChange(
                                                                line.id,
                                                                "tray2",
                                                            );
                                                            for (
                                                                let i = 0;
                                                                i <
                                                                line.quantity;
                                                                i++
                                                            ) {
                                                                onPieceServingGroupChange(
                                                                    line.id,
                                                                    i,
                                                                    "tray2",
                                                                );
                                                            }
                                                        }}
                                                        className={cn(
                                                            "rounded px-2 py-0.5 text-[10px] font-medium transition-all cursor-pointer",
                                                            line.servingGroup ===
                                                                "tray2"
                                                                ? "bg-orange-500/20 text-orange-950 dark:text-orange-200 border border-orange-500/40 shadow-2xs font-semibold"
                                                                : "text-slate-gray hover:text-foreground",
                                                        )}
                                                    >
                                                        🍱{" "}
                                                        {tExtra("tray2Option")}
                                                    </button>
                                                </div>
                                            ) : null}

                                            {/* Expand/Collapse Custom Notes Trigger */}
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setExpandedNotes(prev => ({
                                                        ...prev,
                                                        [line.id]:
                                                            !prev[line.id],
                                                    }))
                                                }
                                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer ml-auto"
                                            >
                                                <span>
                                                    {expandedNotes[line.id] ||
                                                    line.itemInstructions?.some(
                                                        n =>
                                                            Boolean(
                                                                n && n.trim(),
                                                            ),
                                                    ) ||
                                                    line.itemServingGroups?.some(
                                                        sg =>
                                                            Boolean(
                                                                sg &&
                                                                    sg !==
                                                                        (line.servingGroup ||
                                                                            "separate"),
                                                            ),
                                                    )
                                                        ? tExtra("hideDetails")
                                                        : tExtra("notesCount", {
                                                              count: line.quantity,
                                                          })}
                                                </span>
                                                {expandedNotes[line.id] ||
                                                line.itemInstructions?.some(n =>
                                                    Boolean(n && n.trim()),
                                                ) ||
                                                line.itemServingGroups?.some(
                                                    sg =>
                                                        Boolean(
                                                            sg &&
                                                                sg !==
                                                                    (line.servingGroup ||
                                                                        "separate"),
                                                        ),
                                                ) ? (
                                                    <ChevronUp className="size-3" />
                                                ) : (
                                                    <ChevronDown className="size-3" />
                                                )}
                                            </button>
                                        </div>

                                        {expandedNotes[line.id] ||
                                        line.itemInstructions?.some(n =>
                                            Boolean(n && n.trim()),
                                        ) ||
                                        line.itemServingGroups?.some(sg =>
                                            Boolean(
                                                sg &&
                                                    sg !==
                                                        (line.servingGroup ||
                                                            "separate"),
                                            ),
                                        ) ? (
                                            <div className="space-y-1.5 pt-1 animate-in fade-in slide-in-from-top-1 duration-150">
                                                {Array.from({
                                                    length: line.quantity,
                                                }).map((_, idx) => {
                                                    const pieceNote =
                                                        line.itemInstructions?.[
                                                            idx
                                                        ] ??
                                                        (idx === 0
                                                            ? line.instruction
                                                            : "");
                                                    const pieceServing =
                                                        line
                                                            .itemServingGroups?.[
                                                            idx
                                                        ] ??
                                                        line.servingGroup ??
                                                        "separate";
                                                    return (
                                                        <div
                                                            key={idx}
                                                            className="flex flex-col gap-1.5 rounded-lg bg-card p-2 border border-hairline shadow-2xs"
                                                        >
                                                            <div className="flex items-center justify-between gap-1.5">
                                                                <span className="text-[11px] font-bold text-foreground">
                                                                    #{idx + 1}
                                                                </span>
                                                                {!isDispatcher ? (
                                                                    <div className="inline-flex rounded border border-hairline bg-secondary/40 p-0.5">
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                onPieceServingGroupChange(
                                                                                    line.id,
                                                                                    idx,
                                                                                    "separate",
                                                                                )
                                                                            }
                                                                            className={cn(
                                                                                "rounded px-2 py-0.5 text-[9.5px] font-medium transition-all cursor-pointer",
                                                                                pieceServing ===
                                                                                    "separate"
                                                                                    ? "bg-card text-foreground shadow-2xs border border-hairline font-semibold"
                                                                                    : "text-slate-gray hover:text-foreground",
                                                                            )}
                                                                        >
                                                                            🍽️{" "}
                                                                            {tExtra(
                                                                                "plateOption",
                                                                            )}
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                onPieceServingGroupChange(
                                                                                    line.id,
                                                                                    idx,
                                                                                    "tray1",
                                                                                )
                                                                            }
                                                                            className={cn(
                                                                                "rounded px-2 py-0.5 text-[9.5px] font-medium transition-all cursor-pointer",
                                                                                pieceServing ===
                                                                                    "tray1"
                                                                                    ? "bg-amber-500/20 text-amber-950 dark:text-amber-200 border border-amber-500/40 shadow-2xs font-semibold"
                                                                                    : "text-slate-gray hover:text-foreground",
                                                                            )}
                                                                        >
                                                                            🍱{" "}
                                                                            {tExtra(
                                                                                "tray1Option",
                                                                            )}
                                                                        </button>
                                                                        <button
                                                                            type="button"
                                                                            onClick={() =>
                                                                                onPieceServingGroupChange(
                                                                                    line.id,
                                                                                    idx,
                                                                                    "tray2",
                                                                                )
                                                                            }
                                                                            className={cn(
                                                                                "rounded px-2 py-0.5 text-[9.5px] font-medium transition-all cursor-pointer",
                                                                                pieceServing ===
                                                                                    "tray2"
                                                                                    ? "bg-orange-500/20 text-orange-950 dark:text-orange-200 border border-orange-500/40 shadow-2xs font-semibold"
                                                                                    : "text-slate-gray hover:text-foreground",
                                                                            )}
                                                                        >
                                                                            🍱{" "}
                                                                            {tExtra(
                                                                                "tray2Option",
                                                                            )}
                                                                        </button>
                                                                    </div>
                                                                ) : null}
                                                            </div>
                                                            <Input
                                                                value={
                                                                    pieceNote
                                                                }
                                                                onChange={e =>
                                                                    onPieceInstructionChange(
                                                                        line.id,
                                                                        idx,
                                                                        e.target
                                                                            .value,
                                                                    )
                                                                }
                                                                placeholder={tExtra(
                                                                    "noteForPiecePlaceholder",
                                                                    {
                                                                        index:
                                                                            idx +
                                                                            1,
                                                                    },
                                                                )}
                                                                maxLength={240}
                                                                className="h-7 rounded-md border-hairline bg-secondary/20 px-2 text-[11.5px] placeholder:text-slate-gray/60"
                                                            />
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        ) : null}
                                    </div>
                                )}

                                <div className="flex items-center justify-between pt-0.5">
                                    {/* Stepper */}
                                    <div className="flex items-center gap-1 rounded-full border border-hairline bg-secondary/40 px-1 py-0.5">
                                        <button
                                            type="button"
                                            className="flex size-6 items-center justify-center rounded-full text-foreground transition-colors hover:bg-card"
                                            onClick={() =>
                                                onChangeQty(line.id, -1)
                                            }
                                            aria-label={tExtra(
                                                "decreaseItemQtyAria",
                                            )}
                                        >
                                            <Minus className="size-3" />
                                        </button>
                                        <span className="w-5 text-center text-[12px] font-medium text-foreground">
                                            {line.quantity}
                                        </span>
                                        <button
                                            type="button"
                                            className="flex size-6 items-center justify-center rounded-full text-foreground transition-colors hover:bg-card"
                                            onClick={() =>
                                                onChangeQty(line.id, 1)
                                            }
                                            aria-label={tExtra(
                                                "increaseItemQtyAria",
                                            )}
                                        >
                                            <Plus className="size-3" />
                                        </button>
                                    </div>

                                    {/* Options & Remove */}
                                    <div className="flex items-center gap-2">
                                        {item.modifierGroups.length > 0 ? (
                                            <button
                                                type="button"
                                                className="flex items-center gap-1 text-[12px] font-medium text-brand hover:underline"
                                                onClick={() => onEditLine(line)}
                                            >
                                                <SlidersHorizontal className="size-3" />
                                                <span>
                                                    {tExtra("optionsBtn")}
                                                </span>
                                            </button>
                                        ) : null}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                onRemoveLine(line.id)
                                            }
                                            className="rounded-md p-1 text-slate-gray transition-colors hover:bg-destructive-soft-hover hover:text-destructive"
                                            aria-label={tExtra(
                                                "removeItemAria",
                                            )}
                                        >
                                            <Trash2 className="size-3.5" />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {/* Summary & send to stations */}
            <div className="shrink-0 border-t border-hairline bg-secondary/20 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between text-[13px] text-slate-gray">
                    <span>{tCommon("subtotal")}</span>
                    <span className="font-semibold text-foreground">
                        {formatEtb(basketTotal)}
                    </span>
                </div>
                <div className="flex items-center justify-between text-[14.5px] font-semibold text-foreground">
                    <span>{t("totalTab")}</span>
                    <span>{formatEtb(basketTotal)}</span>
                </div>

                {error ? (
                    <p className="rounded-lg bg-destructive-soft px-3 py-1.5 text-[12.5px] font-medium text-destructive">
                        {error}
                    </p>
                ) : null}

                <Button
                    className="h-11 w-full rounded-[14px] bg-primary text-[13.5px] font-medium text-white shadow-xs hover:bg-primary-deep disabled:opacity-50"
                    disabled={lines.length === 0 || sending}
                    onClick={onSubmit}
                >
                    {sending
                        ? t("sendingToStations")
                        : pieceCount === 0
                          ? t("sendOrder")
                          : isDispatcher
                            ? `${t("sendOrder")} · ${pieceCount} · ${formatEtb(basketTotal)}`
                            : t("sendToStationsDetail", {
                                  count: pieceCount,
                                  amount: formatEtb(basketTotal),
                              })}
                </Button>
            </div>
        </div>
    );
}
