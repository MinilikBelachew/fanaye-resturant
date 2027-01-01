"use client";

import {
    Clock,
    Coffee,
    CookingPot,
    CupSoda,
    Edit3,
    Trash2,
    UtensilsCrossed,
    X,
} from "lucide-react";
import { useState } from "react";
import { useAppSelector } from "@/context/hooks";
import type { MenuItem } from "@/domains/catalog/domain/menu";
import {
    STATION_IDS,
    type StationId,
} from "@/domains/fulfillment/domain/station";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

interface MenuItemDetailSheetProps {
    item: MenuItem | null;
    isOpen: boolean;
    onClose: () => void;
    onEdit: (item: MenuItem) => void;
    onDelete?: (item: MenuItem) => void;
    onToggleAvailability?: (item: MenuItem) => void;
}

type ConfirmDialogState = {
    title: string;
    body: string;
    confirmLabel: string;
    onConfirm: () => void | Promise<void>;
    danger?: boolean;
};

const STATION_META: Record<
    StationId,
    {
        labelKey:
            | "kitchenName"
            | "baristaName"
            | "cakesName"
            | "softDrinksName";
        icon: typeof CookingPot;
        color: string;
    }
> = {
    [STATION_IDS.kitchen]: {
        labelKey: "kitchenName",
        icon: CookingPot,
        color: "text-amber-600 bg-amber-500/10 border-amber-500/20",
    },
    [STATION_IDS.barista]: {
        labelKey: "baristaName",
        icon: Coffee,
        color: "text-amber-800 bg-amber-800/10 border-amber-800/20",
    },
    [STATION_IDS.cakes]: {
        labelKey: "cakesName",
        icon: UtensilsCrossed,
        color: "text-pink-600 bg-pink-500/10 border-pink-500/20",
    },
    [STATION_IDS.soft_drinks]: {
        labelKey: "softDrinksName",
        icon: CupSoda,
        color: "text-blue-600 bg-blue-500/10 border-blue-500/20",
    },
};

export default function MenuItemDetailSheet({
    item,
    isOpen,
    onClose,
    onEdit,
    onDelete,
    onToggleAvailability,
}: MenuItemDetailSheetProps) {
    const t = useTranslations("manager");
    const tSheets = useTranslations("menuSheets");
    const tCommon = useTranslations("common");
    const tStations = useTranslations("stationDefaults");
    const stations = useAppSelector(state => state.station.stations);
    const [confirmDialog, setConfirmDialog] =
        useState<ConfirmDialogState | null>(null);

    if (!isOpen || !item) return null;

    const matchingStation = stations.find(s => s.id === item.stationId);
    const stationMeta = STATION_META[item.stationId];
    const stationLabel =
        item.requiresPreparation === false
            ? t("packagingStation")
            : matchingStation?.name ||
              (stationMeta ? tStations(stationMeta.labelKey) : "") ||
              item.category ||
              tStations("kitchenName");
    const StationIcon = stationMeta?.icon || CookingPot;
    const stationColorClass =
        stationMeta?.color ||
        "text-amber-600 bg-amber-500/10 border-amber-500/20";

    function handleToggleStatus() {
        if (!item) return;
        if (onToggleAvailability) {
            onToggleAvailability(item);
            return;
        }
    }

    function handleDelete() {
        if (!item || !onDelete) return;
        setConfirmDialog({
            title: t("deleteMenuItem"),
            body: t("deleteConfirmBody", { name: item.name }),
            confirmLabel: t("delete"),
            danger: true,
            onConfirm: () => {
                onDelete(item);
                setConfirmDialog(null);
                onClose();
            },
        });
    }

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
            {/* Backdrop click */}
            <div className="flex-1" onClick={onClose} aria-hidden="true" />

            {/* Slide-over panel */}
            <div className="relative flex h-full w-full max-w-lg flex-col border-l border-hairline bg-card animate-in slide-in-from-right duration-200">
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between border-b border-hairline bg-surface-ivory px-5 py-3.5">
                    <h2 className="text-[16px] font-semibold text-foreground">
                        {tSheets("detail.title")}
                    </h2>
                    <div className="flex items-center gap-1.5">
                        <button
                            type="button"
                            onClick={() => {
                                onEdit(item);
                            }}
                            className="flex size-8 items-center justify-center rounded-full border border-hairline bg-card text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                            title={tSheets("detail.editAria")}
                        >
                            <Edit3 className="size-4" />
                        </button>
                        {onDelete && (
                            <button
                                type="button"
                                onClick={handleDelete}
                                className="flex size-8 items-center justify-center rounded-full border border-hairline bg-card text-slate-gray transition-colors hover:bg-red-50 hover:text-destructive"
                                title={tSheets("detail.deleteAria")}
                            >
                                <Trash2 className="size-4" />
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label={tCommon("close")}
                            className="flex size-8 items-center justify-center rounded-full border border-hairline bg-card text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>

                {/* Content Body */}
                <div className="sidebar-scroll flex-1 space-y-5 overflow-y-auto p-5">
                    {/* Image presentation */}
                    {item.image ? (
                        <div className="relative h-56 w-full overflow-hidden rounded-[14px] border border-hairline bg-secondary">
                            <img
                                src={item.image}
                                alt={item.name}
                                className="size-full object-cover"
                            />
                            <div className="absolute top-3 right-3">
                                <button
                                    type="button"
                                    onClick={handleToggleStatus}
                                    className={cn(
                                        "rounded-full px-3 py-1 text-[12px] font-semibold backdrop-blur-md transition-colors",
                                        item.available
                                            ? "bg-white/95 text-emerald-800 hover:bg-emerald-100"
                                            : "bg-red-600/95 text-white hover:bg-red-700",
                                    )}
                                >
                                    {item.available
                                        ? tSheets("detail.activeBadge")
                                        : tSheets("detail.soldOutBadge")}
                                </button>
                            </div>
                        </div>
                    ) : null}

                    {/* Title & Price Header */}
                    <div>
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h1 className="text-[22px] font-semibold text-foreground">
                                    {item.name}
                                </h1>
                                <p className="mt-1 text-[14px] text-slate-gray">
                                    {item.description}
                                </p>
                            </div>
                            <div className="text-right shrink-0">
                                <p className="text-[20px] font-semibold text-foreground">
                                    {formatEtb(item.price)}
                                </p>
                                {item.requiresPreparation === false ? null : (
                                    <div className="mt-0.5 flex items-center justify-end gap-1 text-[12px] text-slate-gray">
                                        <Clock className="size-3.5" />
                                        <span>
                                            {tSheets("detail.prepMinutes", {
                                                minutes:
                                                    item.expectedPreparationMinutes,
                                            })}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    <hr className="border-hairline" />

                    {/* Routing & Station */}
                    <div className="space-y-3">
                        <h3 className="text-[13px] font-medium text-slate-gray uppercase tracking-wider">
                            {tSheets("detail.stationClassification")}
                        </h3>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-[12px] border border-hairline bg-surface-ivory p-3">
                                <p className="text-[11px] text-slate-gray">
                                    {tSheets("detail.fulfillmentStation")}
                                </p>
                                <div className="mt-1 flex items-center gap-2">
                                    <div
                                        className={cn(
                                            "flex size-7 items-center justify-center rounded-full border",
                                            stationColorClass,
                                        )}
                                    >
                                        <StationIcon className="size-3.5" />
                                    </div>
                                    <span className="text-[14px] font-medium text-foreground">
                                        {stationLabel}
                                    </span>
                                </div>
                            </div>

                            <div className="rounded-[12px] border border-hairline bg-surface-ivory p-3">
                                <p className="text-[11px] text-slate-gray">
                                    {tSheets("detail.menuCategory")}
                                </p>
                                <p className="mt-1 text-[14px] font-medium text-foreground">
                                    {item.category}
                                </p>
                            </div>
                        </div>
                    </div>

                    <hr className="border-hairline" />

                    {/* Modifier Groups */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-[13px] font-medium text-slate-gray uppercase tracking-wider">
                                {tSheets("optionsModifiers")}
                            </h3>
                            <Badge variant="secondary">
                                {tSheets("detail.groupCount", {
                                    count: item.modifierGroups.length,
                                })}
                            </Badge>
                        </div>

                        {item.modifierGroups.length > 0 ? (
                            <div className="space-y-3">
                                {item.modifierGroups.map(group => (
                                    <div
                                        key={group.id}
                                        className="rounded-[12px] border border-hairline bg-surface-ivory p-3.5"
                                    >
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground">
                                                    {group.kind === "included"
                                                        ? tSheets("typeHold")
                                                        : group.kind === "extra"
                                                          ? tSheets("typeExtra")
                                                          : tSheets(
                                                                "typeChoice",
                                                            )}
                                                </span>
                                                <span className="text-[13px] font-semibold text-foreground">
                                                    {group.name}
                                                </span>
                                            </div>
                                            <span className="text-[11px] text-slate-gray">
                                                {tSheets("detail.optionCount", {
                                                    count: group.options.length,
                                                })}
                                            </span>
                                        </div>

                                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                                            {group.options.map(opt => (
                                                <span
                                                    key={opt.id}
                                                    className="flex items-center gap-1.5 rounded-full border border-hairline bg-card px-2.5 py-1 text-[12px]"
                                                >
                                                    <span className="text-foreground">
                                                        {opt.name}
                                                    </span>
                                                    {opt.priceDelta > 0 ? (
                                                        <span className="font-semibold text-brand">
                                                            +
                                                            {tCommon(
                                                                "currency",
                                                            )}{" "}
                                                            {opt.priceDelta}
                                                        </span>
                                                    ) : (
                                                        <span className="text-[10px] text-slate-gray">
                                                            {tSheets(
                                                                "detail.freeOption",
                                                            )}
                                                        </span>
                                                    )}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="rounded-[12px] border border-dashed border-hairline bg-surface-ivory p-3.5 text-[13px] text-slate-gray">
                                {tSheets("detail.noModifiersDesc")}
                            </p>
                        )}
                    </div>
                </div>

                {/* Footer */}
                <div className="flex shrink-0 items-center justify-between border-t border-hairline bg-surface-ivory px-5 py-3.5">
                    <Button
                        type="button"
                        variant={item.available ? "outline" : "default"}
                        onClick={handleToggleStatus}
                        className={cn(
                            "h-9 rounded-full px-4 text-[13px]",
                            !item.available &&
                                "bg-emerald-600 text-white hover:bg-emerald-700",
                        )}
                    >
                        {item.available
                            ? tSheets("detail.markSoldOutBtn")
                            : tSheets("detail.markAvailableBtn")}
                    </Button>

                    <Button
                        type="button"
                        onClick={() => onEdit(item)}
                        className="h-9 flex items-center gap-1.5 rounded-full bg-brand px-5 text-[13px] text-white hover:bg-brand-deep"
                    >
                        <Edit3 className="size-3.5" />
                        {tSheets("detail.editDishBtn")}
                    </Button>
                    {onDelete && (
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={handleDelete}
                            className="h-9 flex items-center gap-1.5 rounded-full px-3 text-[13px] text-destructive hover:bg-red-50 hover:text-destructive"
                        >
                            <Trash2 className="size-3.5" />
                            {t("delete")}
                        </Button>
                    )}
                </div>

                {/* Confirm Dialog */}
                {confirmDialog ? (
                    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                        <div className="w-full max-w-sm space-y-4 rounded-2xl border border-hairline bg-card p-5 shadow-xl animate-in fade-in zoom-in duration-200">
                            <div>
                                <h3 className="text-[15px] font-semibold text-foreground">
                                    {confirmDialog.title}
                                </h3>
                                <p className="mt-2 text-[13px] leading-relaxed text-slate-gray">
                                    {confirmDialog.body}
                                </p>
                            </div>
                            <div className="flex justify-end gap-2 pt-2">
                                <Button
                                    variant="ghost"
                                    onClick={() => setConfirmDialog(null)}
                                    className="h-9 rounded-lg text-[13px]"
                                >
                                    {t("cancel")}
                                </Button>
                                <Button
                                    onClick={() =>
                                        void confirmDialog.onConfirm()
                                    }
                                    className={cn(
                                        "h-9 rounded-lg px-5 text-[13px] text-white",
                                        confirmDialog.danger
                                            ? "bg-rose-600 hover:bg-rose-700"
                                            : "bg-brand hover:bg-brand-deep",
                                    )}
                                >
                                    {confirmDialog.confirmLabel}
                                </Button>
                            </div>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
