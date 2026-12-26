"use client";

import { useMemo, useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useLocale, useTranslations } from "next-intl";
import {
    AlertTriangle,
    FolderPlus,
    Pencil,
    Plus,
    Search,
    Sparkles,
    Tag,
    Trash2,
    X,
} from "lucide-react";
import {
    useCreateInventoryCategoryMutation,
    useDeleteInventoryCategoryMutation,
    useListInventoryCategoriesQuery,
    useUpdateInventoryCategoryMutation,
    type InventoryCategoryItem,
} from "@/context/services/inventoryApi";
import { PresetCategoryImportModal } from "@/domains/inventory/ui/materials/PresetCategoryImportModal";
import { useAppAbility } from "@/domains/identity/domain/ability";
import { toast } from "@/lib/toast";

export function InventoryCategoriesPanel() {
    const locale = useLocale();
    const isAm = locale === "am";
    const t = useTranslations("inventory.categoriesPanel");
    const tInv = useTranslations("inventory");
    const { can } = useAppAbility();
    const canManageInventory = can("catalog", "Inventory");

    const { data: categoriesRes, isLoading } =
        useListInventoryCategoriesQuery();
    const categoriesData = categoriesRes?.data;
    const categories = useMemo(() => categoriesData ?? [], [categoriesData]);

    const [createCategory, { isLoading: isCreating }] =
        useCreateInventoryCategoryMutation();
    const [updateCategory, { isLoading: isUpdating }] =
        useUpdateInventoryCategoryMutation();
    const [deleteCategory, { isLoading: isDeleting }] =
        useDeleteInventoryCategoryMutation();

    const [searchQuery, setSearchQuery] = useState("");
    const [editingCategory, setEditingCategory] =
        useState<InventoryCategoryItem | null>(null);
    const [isSideSheetOpen, setIsSideSheetOpen] = useState(false);
    const [presetImportOpen, setPresetImportOpen] = useState(false);
    const [deletingCategory, setDeletingCategory] =
        useState<InventoryCategoryItem | null>(null);

    const [formData, setFormData] = useState({
        name: "",
        amharicName: "",
        code: "",
        description: "",
        sortOrder: 0,
    });

    const filteredCategories = useMemo(() => {
        if (!searchQuery.trim()) return categories;
        const q = searchQuery.toLowerCase();
        return categories.filter(
            c =>
                c.name.toLowerCase().includes(q) ||
                (c.amharicName && c.amharicName.toLowerCase().includes(q)) ||
                c.code.toLowerCase().includes(q) ||
                (c.description && c.description.toLowerCase().includes(q)),
        );
    }, [categories, searchQuery]);

    function openCreate() {
        setEditingCategory(null);
        setFormData({
            name: "",
            amharicName: "",
            code: "",
            description: "",
            sortOrder: categories.length + 1,
        });
        setIsSideSheetOpen(true);
    }

    function openEdit(category: InventoryCategoryItem) {
        setEditingCategory(category);
        setFormData({
            name: category.name,
            amharicName: category.amharicName ?? "",
            code: category.code,
            description: category.description ?? "",
            sortOrder: category.sortOrder,
        });
        setIsSideSheetOpen(true);
    }

    function closeSideSheet() {
        setIsSideSheetOpen(false);
        setEditingCategory(null);
    }

    async function handleSave(e: React.FormEvent) {
        e.preventDefault();
        const trimmedName = formData.name.trim();
        if (!trimmedName) {
            toast.error(t("nameRequired"));
            return;
        }

        try {
            if (editingCategory) {
                await updateCategory({
                    id: editingCategory.id,
                    body: {
                        name: trimmedName,
                        amharicName: formData.amharicName.trim() || undefined,
                        code: formData.code.trim().toUpperCase() || undefined,
                        description: formData.description.trim() || undefined,
                        sortOrder: Number(formData.sortOrder) || 0,
                    },
                }).unwrap();
                toast.success(t("toastUpdated", { name: trimmedName }));
            } else {
                await createCategory({
                    name: trimmedName,
                    amharicName: formData.amharicName.trim() || undefined,
                    code: formData.code.trim().toUpperCase() || undefined,
                    description: formData.description.trim() || undefined,
                    sortOrder: Number(formData.sortOrder) || 0,
                }).unwrap();
                toast.success(t("toastCreated", { name: trimmedName }));
            }
            closeSideSheet();
        } catch (err) {
            toast.fromUnknown(err, t("toastSaveFailed"));
        }
    }

    async function confirmDelete() {
        if (!deletingCategory) return;
        try {
            await deleteCategory(deletingCategory.id).unwrap();
            toast.success(t("toastDeleted", { name: deletingCategory.name }));
            setDeletingCategory(null);
        } catch (err) {
            toast.fromUnknown(err, t("toastDeleteFailed"));
        }
    }

    return (
        <div className="space-y-4">
            {/* Top Action Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                    <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        placeholder={t("searchPlaceholder")}
                        className="h-10 w-full rounded-xl border border-hairline bg-card pl-9 pr-3 text-[13px] text-foreground placeholder:text-slate-gray focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-xs"
                    />
                </div>

                {canManageInventory ? (
                    <div className="flex items-center gap-2 shrink-0">
                        <button
                            type="button"
                            onClick={() => setPresetImportOpen(true)}
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-amber-600/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-700 dark:text-amber-400 px-3.5 text-[13px] font-semibold shadow-xs transition-colors shrink-0"
                        >
                            <Sparkles className="size-4" />
                            <span>{t("standardCategories")}</span>
                        </button>
                        <button
                            type="button"
                            onClick={openCreate}
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand hover:opacity-90 text-white px-4 text-[13px] font-semibold shadow-xs transition-colors shrink-0"
                        >
                            <Plus className="size-4 stroke-[2.5]" />
                            <span>{t("addCategory")}</span>
                        </button>
                    </div>
                ) : null}
            </div>

            {/* Table */}
            <div className="overflow-hidden rounded-2xl border border-hairline bg-card shadow-xs">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-[13px]">
                        <thead>
                            <tr className="border-b border-hairline bg-secondary/50 text-[12px] font-medium uppercase tracking-wide text-slate-gray">
                                <th className="px-5 py-3">
                                    {t("colCategory")}
                                </th>
                                <th className="px-4 py-3">{t("colCode")}</th>
                                <th className="px-4 py-3">
                                    {t("colDescription")}
                                </th>
                                <th className="px-4 py-3">{t("colItems")}</th>
                                <th className="px-4 py-3">{t("colSort")}</th>
                                {canManageInventory ? (
                                    <th className="px-5 py-3 text-right">
                                        {t("colActions")}
                                    </th>
                                ) : null}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-hairline">
                            {isLoading ? (
                                <tr>
                                    <td
                                        colSpan={canManageInventory ? 6 : 5}
                                        className="py-12 text-center text-slate-gray"
                                    >
                                        <RestorchSpinner className="mx-auto size-6 text-amber-600 mb-2" />
                                        <span>{t("loading")}</span>
                                    </td>
                                </tr>
                            ) : filteredCategories.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={canManageInventory ? 6 : 5}
                                        className="py-12 text-center text-slate-gray"
                                    >
                                        <Tag className="mx-auto size-10 stroke-[1.2] opacity-30 text-amber-600 mb-2" />
                                        <p className="font-semibold text-foreground text-[14px]">
                                            {searchQuery
                                                ? t("noneFound")
                                                : t("emptyTitle")}
                                        </p>
                                        <p className="text-[12px] text-slate-gray mt-0.5 max-w-sm mx-auto">
                                            {searchQuery
                                                ? t("tryDifferent")
                                                : t("emptyDesc")}
                                        </p>
                                        {!searchQuery && canManageInventory && (
                                            <div className="flex items-center justify-center gap-2.5 mt-4">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setPresetImportOpen(
                                                            true,
                                                        )
                                                    }
                                                    className="inline-flex items-center gap-2 rounded-xl bg-brand hover:opacity-90 text-white px-4 py-2 text-[13px] font-medium shadow-xs transition-colors"
                                                >
                                                    <Sparkles className="size-3.5" />
                                                    <span>
                                                        {t("selectStandard")}
                                                    </span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={openCreate}
                                                    className="inline-flex items-center gap-1.5 rounded-xl border border-hairline bg-card hover:bg-secondary px-3.5 py-2 text-[12px] font-medium text-foreground shadow-xs transition-colors"
                                                >
                                                    <Plus className="size-3.5" />
                                                    <span>
                                                        {t("customCategory")}
                                                    </span>
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ) : (
                                filteredCategories.map(cat => (
                                    <tr
                                        key={cat.id}
                                        className="hover:bg-secondary/40 transition-colors group"
                                    >
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-2.5">
                                                <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold shrink-0">
                                                    <Tag className="size-4" />
                                                </div>
                                                <div>
                                                    <span className="font-semibold text-foreground">
                                                        {isAm
                                                            ? cat.amharicName ||
                                                              cat.name
                                                            : cat.name}
                                                    </span>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span className="inline-flex items-center rounded-md bg-secondary px-2 py-0.5 text-[11px] font-mono font-medium text-slate-gray border border-hairline">
                                                {cat.code}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 max-w-xs truncate text-slate-gray">
                                            {cat.description || "—"}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span className="inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-500/20 px-2.5 py-0.5 text-[11px] font-semibold tabular-nums">
                                                {cat.itemCount}{" "}
                                                {t("itemsSuffix")}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 text-slate-gray tabular-nums">
                                            {cat.sortOrder}
                                        </td>
                                        {canManageInventory ? (
                                            <td className="px-5 py-3.5 text-right">
                                                <div className="flex items-center justify-end gap-1">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            openEdit(cat)
                                                        }
                                                        className="p-1.5 rounded-lg text-slate-gray hover:text-foreground hover:bg-secondary transition-colors"
                                                        title={t("editTooltip")}
                                                    >
                                                        <Pencil className="size-4" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setDeletingCategory(
                                                                cat,
                                                            )
                                                        }
                                                        className="p-1.5 rounded-lg text-slate-gray hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
                                                        title={t(
                                                            "deleteTooltip",
                                                        )}
                                                    >
                                                        <Trash2 className="size-4" />
                                                    </button>
                                                </div>
                                            </td>
                                        ) : null}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Slide-Over Side Sheet for Add / Edit */}
            {isSideSheetOpen && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-[2px] animate-in fade-in duration-200">
                    <div className="flex-1" onClick={closeSideSheet} />
                    <aside className="relative flex h-full w-full max-w-md flex-col bg-card border-l border-hairline shadow-2xl animate-in slide-in-from-right duration-300">
                        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
                            <div className="flex items-center gap-2.5">
                                <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                    <FolderPlus className="size-4.5" />
                                </div>
                                <h3 className="text-[16px] font-bold text-foreground">
                                    {editingCategory
                                        ? t("editCategory")
                                        : t("addCategory")}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={closeSideSheet}
                                className="rounded-full p-1.5 text-slate-gray hover:bg-secondary hover:text-foreground transition-colors"
                            >
                                <X className="size-5" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleSave}
                            className="flex-1 overflow-y-auto p-6 space-y-4"
                        >
                            <label className="block space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground">
                                    {t("nameEnLabel")}{" "}
                                    <span className="text-rose-500">*</span>
                                </span>
                                <input
                                    type="text"
                                    value={formData.name}
                                    onChange={e =>
                                        setFormData(s => ({
                                            ...s,
                                            name: e.target.value,
                                        }))
                                    }
                                    placeholder={t("nameEnPlaceholder")}
                                    required
                                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-amber-500"
                                />
                            </label>

                            <label className="block space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground">
                                    {t("amharicNameLabel")}
                                </span>
                                <input
                                    type="text"
                                    value={formData.amharicName}
                                    onChange={e =>
                                        setFormData(s => ({
                                            ...s,
                                            amharicName: e.target.value,
                                        }))
                                    }
                                    placeholder={t("amharicNamePlaceholder")}
                                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-amber-500"
                                />
                            </label>

                            <label className="block space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground">
                                    {t("codeLabel")}
                                </span>
                                <input
                                    type="text"
                                    value={formData.code}
                                    onChange={e =>
                                        setFormData(s => ({
                                            ...s,
                                            code: e.target.value.toUpperCase(),
                                        }))
                                    }
                                    placeholder={tInv(
                                        "categoriesCodePlaceholder",
                                    )}
                                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 font-mono text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-amber-500"
                                />
                            </label>

                            <label className="block space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground">
                                    {t("sortOrderLabel")}
                                </span>
                                <input
                                    type="number"
                                    value={formData.sortOrder}
                                    onChange={e =>
                                        setFormData(s => ({
                                            ...s,
                                            sortOrder:
                                                Number(e.target.value) || 0,
                                        }))
                                    }
                                    className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-amber-500"
                                />
                            </label>

                            <label className="block space-y-1.5 text-[12px]">
                                <span className="font-semibold text-foreground">
                                    {t("descLabel")}
                                </span>
                                <textarea
                                    rows={3}
                                    value={formData.description}
                                    onChange={e =>
                                        setFormData(s => ({
                                            ...s,
                                            description: e.target.value,
                                        }))
                                    }
                                    placeholder={t("descPlaceholder")}
                                    className="w-full rounded-xl border border-hairline bg-background p-3 text-[13px] text-foreground focus:outline-none focus:ring-1 focus:ring-amber-500"
                                />
                            </label>

                            <div className="pt-4 flex justify-end gap-2 border-t border-hairline">
                                <button
                                    type="button"
                                    onClick={closeSideSheet}
                                    className="h-10 rounded-xl border border-hairline px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary hover:text-foreground transition-colors"
                                >
                                    {t("cancel")}
                                </button>
                                <button
                                    type="submit"
                                    disabled={isCreating || isUpdating}
                                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-brand hover:opacity-90 text-white px-5 text-[13px] font-semibold shadow-xs disabled:opacity-60 transition-colors"
                                >
                                    {(isCreating || isUpdating) && (
                                        <RestorchSpinner className="size-4 " />
                                    )}
                                    <span>
                                        {editingCategory
                                            ? t("updateCategory")
                                            : t("saveCategory")}
                                    </span>
                                </button>
                            </div>
                        </form>
                    </aside>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deletingCategory && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="relative w-full max-w-md rounded-2xl border border-hairline bg-card p-6 shadow-2xl space-y-4">
                        <div className="flex items-center gap-3">
                            <div className="flex size-10 items-center justify-center rounded-full bg-rose-500/10 text-rose-600 shrink-0">
                                <AlertTriangle className="size-5" />
                            </div>
                            <div>
                                <h3 className="text-[16px] font-bold text-foreground">
                                    {t("deleteTitle")}
                                </h3>
                                <p className="text-[12px] text-slate-gray mt-0.5">
                                    {t("deleteConfirmMsg", {
                                        name: isAm
                                            ? deletingCategory.amharicName ||
                                              deletingCategory.name
                                            : deletingCategory.name,
                                    })}
                                </p>
                            </div>
                        </div>

                        {deletingCategory.itemCount > 0 && (
                            <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 p-3 text-[12px] text-amber-800 dark:text-amber-200">
                                {t("deleteItemsWarning", {
                                    count: deletingCategory.itemCount,
                                })}
                            </div>
                        )}

                        <div className="flex justify-end gap-2 pt-2 border-t border-hairline">
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={() => setDeletingCategory(null)}
                                className="h-10 rounded-xl border border-hairline px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary hover:text-foreground transition-colors"
                            >
                                {t("keepAction")}
                            </button>
                            <button
                                type="button"
                                disabled={isDeleting}
                                onClick={confirmDelete}
                                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white px-5 text-[13px] font-semibold shadow-xs disabled:opacity-60 transition-colors"
                            >
                                {isDeleting && (
                                    <RestorchSpinner className="size-4 " />
                                )}
                                <span>{t("deleteAction")}</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Standard Categories Preset Selector Modal */}
            <PresetCategoryImportModal
                open={presetImportOpen}
                onClose={() => setPresetImportOpen(false)}
            />
        </div>
    );
}
