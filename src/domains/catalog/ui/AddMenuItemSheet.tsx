"use client";

import type { AddMenuItemSheetProps } from "./menu-item/menuItemEditor";
import { Plus, Save, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { useMenuItemEditor } from "./menu-item/useMenuItemEditor";
import ItemDetails from "./menu-item/ItemDetails";
import DietaryTags from "./menu-item/DietaryTags";
import CategoryPicker from "./menu-item/CategoryPicker";
import StationPicker from "./menu-item/StationPicker";
import MenuItemImage from "./menu-item/MenuItemImage";
import ItemModifiers from "./menu-item/ItemModifiers";

export default function AddMenuItemSheet(props: AddMenuItemSheetProps) {
    const editor = useMenuItemEditor(props);
    const {
        isOpen,
        onClose,
        initialItem,
        t,
        name,
        price,
        stationId,
        requiresPreparation,
        setRequiresPreparation,
        available,
        setAvailable,
        submitError,
        confirmDialog,
        setConfirmDialog,
        handleDeleteItem,
        handleSubmit,
        saving,
        stationLabel,
        StationIcon,
    } = editor;
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
            {/* Click outside to close */}
            <div className="flex-1" onClick={onClose} aria-hidden="true" />

            {/* Slide-over panel */}
            <div className="relative flex h-full w-full max-w-xl flex-col border-l border-hairline bg-card animate-in slide-in-from-right duration-200">
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between border-b border-hairline bg-surface-ivory px-5 py-3.5">
                    <h2 className="text-[16px] font-semibold text-foreground">
                        {initialItem ? t("editMenuItem") : t("addMenuItem")}
                    </h2>
                    <div className="flex items-center gap-1.5">
                        {initialItem ? (
                            <button
                                type="button"
                                onClick={handleDeleteItem}
                                className="flex size-8 items-center justify-center rounded-full border border-hairline bg-card text-slate-gray transition-colors hover:bg-red-50 hover:text-destructive"
                                title={t("deleteItem")}
                            >
                                <Trash2 className="size-4" />
                            </button>
                        ) : null}
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex size-8 items-center justify-center rounded-full border border-hairline bg-card text-slate-gray transition-colors hover:bg-secondary hover:text-foreground"
                        >
                            <X className="size-4" />
                        </button>
                    </div>
                </div>

                {/* Form Body */}
                <form
                    id="add-menu-item-form"
                    noValidate
                    onSubmit={handleSubmit}
                    className="sidebar-scroll flex-1 space-y-5 overflow-y-auto p-5"
                >
                    {/* Item Details */}
                    <ItemDetails editor={editor} />

                    <hr className="border-hairline" />

                    {/* Dietary tag */}
                    <DietaryTags editor={editor} />

                    <hr className="border-hairline" />

                    {/* Category */}
                    <CategoryPicker editor={editor} />

                    <hr className="border-hairline" />

                    <div className="flex items-center justify-between rounded-[12px] border border-hairline bg-surface-ivory p-3">
                        <div>
                            <p className="text-[13px] font-medium text-foreground">
                                {t("packagingItem")}
                            </p>
                            <p className="text-[11px] text-slate-gray">
                                {t("packagingItemHint")}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() =>
                                setRequiresPreparation(!requiresPreparation)
                            }
                            className={cn(
                                "flex h-6 w-11 items-center rounded-full p-0.5 transition-colors",
                                !requiresPreparation
                                    ? "bg-emerald-600"
                                    : "bg-slate-300",
                            )}
                            aria-pressed={!requiresPreparation}
                        >
                            <div
                                className={cn(
                                    "size-5 rounded-full bg-white shadow-sm transition-transform",
                                    !requiresPreparation
                                        ? "translate-x-5"
                                        : "translate-x-0",
                                )}
                            />
                        </button>
                    </div>

                    {requiresPreparation ? (
                        <StationPicker editor={editor} />
                    ) : (
                        <p className="text-[12px] text-slate-gray">
                            {t("packagingNoStation")}
                        </p>
                    )}

                    <hr className="border-hairline" />

                    {/* Image upload */}
                    <MenuItemImage editor={editor} />

                    <hr className="border-hairline" />

                    {/* Modifiers & Customizations */}
                    <ItemModifiers editor={editor} />

                    <hr className="border-hairline" />

                    {/* Availability toggle */}
                    <div className="flex items-center justify-between rounded-[12px] border border-hairline bg-surface-ivory p-3">
                        <div>
                            <p className="text-[13px] font-medium text-foreground">
                                {t("activeOnFloor")}
                            </p>
                            <p className="text-[11px] text-slate-gray">
                                {available
                                    ? t("waitersCanOrder")
                                    : t("markedSoldOut")}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => setAvailable(!available)}
                            className={cn(
                                "flex h-6 w-11 items-center rounded-full transition-colors p-0.5",
                                available ? "bg-emerald-600" : "bg-slate-300",
                            )}
                        >
                            <div
                                className={cn(
                                    "size-5 rounded-full bg-white shadow-xs transition-transform",
                                    available
                                        ? "translate-x-5"
                                        : "translate-x-0",
                                )}
                            />
                        </button>
                    </div>
                </form>

                {/* Footer */}
                <div className="flex shrink-0 items-center justify-between border-t border-hairline bg-surface-ivory px-5 py-3.5">
                    <div className="flex items-center gap-2">
                        <Badge
                            variant="secondary"
                            className="flex items-center gap-1 text-[11px]"
                        >
                            <StationIcon className="size-3 text-brand" />
                            {stationLabel}
                        </Badge>
                        <span className="text-[13px] font-semibold text-foreground">
                            {formatEtb(Number(price) || 0)}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="h-9 rounded-full px-4 text-[13px]"
                        >
                            {t("cancel")}
                        </Button>
                        <Button
                            type="submit"
                            form="add-menu-item-form"
                            disabled={
                                !name.trim() ||
                                (requiresPreparation && !stationId) ||
                                saving
                            }
                            className="h-9 flex items-center gap-1.5 rounded-full bg-brand px-5 text-[13px] text-white hover:bg-brand-deep"
                        >
                            {saving ? (
                                t("saving")
                            ) : initialItem ? (
                                <>
                                    <Save className="size-3.5" />
                                    {t("saveChanges")}
                                </>
                            ) : (
                                <>
                                    <Plus className="size-3.5" />
                                    {t("addMenuItem")}
                                </>
                            )}
                        </Button>
                    </div>
                </div>
                {submitError ? (
                    <p className="border-t border-hairline px-5 py-2 text-[12px] text-red-600">
                        {submitError}
                    </p>
                ) : null}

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
