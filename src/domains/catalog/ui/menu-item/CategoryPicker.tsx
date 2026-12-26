import { Check, Edit2, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { type MenuItemEditorState } from "./useMenuItemEditor";

export default function CategoryPicker({
    editor,
}: {
    editor: MenuItemEditorState;
}) {
    const {
        t,
        editingCategory,
        setEditingCategory,
        editingCategoryDraft,
        setEditingCategoryDraft,
        category,
        setCategory,
        newCategoryName,
        setNewCategoryName,
        categoryOptions,
        handleAddCategory,
        handleSaveCategoryName,
        handleDeleteCategory,
    } = editor;
    return (
        <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
                <label className="text-[13px] font-medium text-foreground">
                    {t("category")}
                </label>
                <span className="text-[11px] text-slate-gray">
                    {t("categoryHint")}
                </span>
            </div>

            {categoryOptions.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                    {categoryOptions.map(cat => (
                        <div
                            key={cat.id}
                            className={cn(
                                "group relative flex items-center overflow-hidden rounded-full border transition-colors",
                                category === cat.name
                                    ? "border-brand bg-brand text-white"
                                    : "border-hairline bg-secondary text-slate-gray hover:text-foreground",
                            )}
                        >
                            {editingCategory?.id === cat.id ? (
                                <div
                                    className="flex items-center gap-1 px-2 py-0.5"
                                    onClick={e => e.stopPropagation()}
                                >
                                    <input
                                        type="text"
                                        value={editingCategoryDraft}
                                        onChange={e =>
                                            setEditingCategoryDraft(
                                                e.target.value,
                                            )
                                        }
                                        onKeyDown={e => {
                                            if (e.key === "Enter") {
                                                e.preventDefault();
                                                void handleSaveCategoryName(
                                                    cat.id,
                                                );
                                            } else if (e.key === "Escape") {
                                                setEditingCategory(null);
                                            }
                                        }}
                                        className="w-24 rounded border border-brand bg-background px-1.5 py-0.5 text-[11px] text-foreground focus:outline-none"
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void handleSaveCategoryName(cat.id)
                                        }
                                        className="rounded p-0.5 hover:bg-black/10 text-emerald-600 dark:text-emerald-400"
                                        title={t("saveChanges")}
                                    >
                                        <Check className="size-3" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditingCategory(null)}
                                        className="rounded p-0.5 hover:bg-black/10 text-muted-foreground"
                                        title={t("cancel")}
                                    >
                                        <X className="size-3" />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    <button
                                        type="button"
                                        onClick={() => setCategory(cat.name)}
                                        className="px-2.5 py-1 text-[11px] font-medium"
                                    >
                                        {cat.name}
                                    </button>
                                    {cat.id !== "__new__" && (
                                        <div className="flex h-full items-center">
                                            <button
                                                type="button"
                                                onClick={e => {
                                                    e.stopPropagation();
                                                    setEditingCategory({
                                                        id: cat.id,
                                                        name: cat.name,
                                                    });
                                                    setEditingCategoryDraft(
                                                        cat.name,
                                                    );
                                                }}
                                                className={cn(
                                                    "flex h-full w-0 items-center justify-center bg-black/10 transition-all group-hover:w-5",
                                                    category === cat.name
                                                        ? "text-white/80 hover:text-white"
                                                        : "text-slate-gray hover:text-foreground",
                                                )}
                                                title={t("renameCategory")}
                                            >
                                                <Edit2 className="size-2.5" />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={e => {
                                                    e.stopPropagation();
                                                    void handleDeleteCategory(
                                                        cat.id,
                                                        cat.name,
                                                    );
                                                }}
                                                className={cn(
                                                    "flex h-full w-0 items-center justify-center bg-black/10 transition-all group-hover:w-5",
                                                    category === cat.name
                                                        ? "text-white/80 hover:text-white"
                                                        : "text-slate-gray hover:text-destructive",
                                                )}
                                                title={t("deleteCategory")}
                                            >
                                                <X className="size-3" />
                                            </button>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <p className="text-[12px] text-slate-gray">
                    {t("categoryEmpty")}
                </p>
            )}

            <div className="flex gap-2">
                <Input
                    value={newCategoryName}
                    onChange={e => setNewCategoryName(e.target.value)}
                    onKeyDown={e => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            handleAddCategory();
                        }
                    }}
                    placeholder={t("categoryAddPlaceholder")}
                    maxLength={120}
                    className="h-9 flex-1 rounded-[10px] bg-card text-[12px]"
                />
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!newCategoryName.trim()}
                    onClick={handleAddCategory}
                    className="h-9 shrink-0 gap-1 shadow-none"
                >
                    <Plus className="size-3.5" />
                    {t("categoryAdd")}
                </Button>
            </div>
        </div>
    );
}
