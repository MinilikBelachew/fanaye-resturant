import { useTranslations } from "next-intl";
import { Check, Edit2, Plus, X } from "lucide-react";
import {
    formatDietaryTagLabel,
    normalizeDietaryTag,
} from "@/domains/catalog/application/dietaryTags";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { type MenuItemEditorState } from "./useMenuItemEditor";

export default function DietaryTags({
    editor,
}: {
    editor: MenuItemEditorState;
}) {
    const {
        t,
        badge,
        setBadge,
        newDietaryTag,
        setNewDietaryTag,
        editingTag,
        setEditingTag,
        editingTagDraft,
        setEditingTagDraft,
        dietaryTags,
        addDietaryTagFromSheet,
        handleSaveTagName,
        handleDeleteDietaryTag,
    } = editor;
    const tDietary = useTranslations("dietaryTags");
    const dietaryLabels = {
        FASTING: tDietary("FASTING"),
        VEGETARIAN: tDietary("VEGETARIAN"),
        SPICY: tDietary("SPICY"),
        CHEF_PICK: tDietary("CHEF_PICK"),
    };
    return (
        <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
                <label className="text-[13px] font-medium text-foreground">
                    {t("dietaryTag")}
                </label>
                <span className="text-[11px] text-slate-gray">
                    {t("dietaryTagHint")}
                </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
                <button
                    type="button"
                    onClick={() => setBadge(null)}
                    className={cn(
                        "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                        !badge
                            ? "border-brand bg-brand text-white"
                            : "border-hairline bg-secondary text-slate-gray hover:text-foreground",
                    )}
                >
                    {t("dietaryTagNone")}
                </button>
                {dietaryTags.map(tag => (
                    <div
                        key={tag}
                        className={cn(
                            "group relative flex items-center overflow-hidden rounded-full border transition-colors",
                            badge === tag
                                ? "border-brand bg-brand text-white"
                                : "border-hairline bg-secondary text-slate-gray hover:text-foreground",
                        )}
                    >
                        {editingTag === tag ? (
                            <div
                                className="flex items-center gap-1 px-2 py-0.5"
                                onClick={e => e.stopPropagation()}
                            >
                                <input
                                    type="text"
                                    value={editingTagDraft}
                                    onChange={e =>
                                        setEditingTagDraft(e.target.value)
                                    }
                                    onKeyDown={e => {
                                        if (e.key === "Enter") {
                                            e.preventDefault();
                                            void handleSaveTagName(tag);
                                        } else if (e.key === "Escape") {
                                            setEditingTag(null);
                                        }
                                    }}
                                    className="w-24 rounded border border-brand bg-background px-1.5 py-0.5 text-[11px] text-foreground focus:outline-none"
                                    autoFocus
                                />
                                <button
                                    type="button"
                                    onClick={() => void handleSaveTagName(tag)}
                                    className="rounded p-0.5 hover:bg-black/10 text-emerald-600 dark:text-emerald-400"
                                    title={t("saveChanges")}
                                >
                                    <Check className="size-3" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setEditingTag(null)}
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
                                    onClick={() => setBadge(tag)}
                                    className="px-2.5 py-1 text-[11px] font-medium"
                                >
                                    {formatDietaryTagLabel(tag, dietaryLabels)}
                                </button>
                                <div className="flex h-full items-center">
                                    <button
                                        type="button"
                                        onClick={e => {
                                            e.stopPropagation();
                                            setEditingTag(tag);
                                            setEditingTagDraft(tag);
                                        }}
                                        className={cn(
                                            "flex h-full w-0 items-center justify-center bg-black/10 transition-all group-hover:w-5",
                                            badge === tag
                                                ? "text-white/80 hover:text-white"
                                                : "text-slate-gray hover:text-foreground",
                                        )}
                                        title={t("renameTag")}
                                    >
                                        <Edit2 className="size-2.5" />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={e => {
                                            e.stopPropagation();
                                            void handleDeleteDietaryTag(tag);
                                        }}
                                        className={cn(
                                            "flex h-full w-0 items-center justify-center bg-black/10 transition-all group-hover:w-5",
                                            badge === tag
                                                ? "text-white/80 hover:text-white"
                                                : "text-slate-gray hover:text-destructive",
                                        )}
                                        title={t("deleteTag")}
                                    >
                                        <X className="size-2.5" />
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                ))}
            </div>
            <div className="flex gap-2">
                <Input
                    value={newDietaryTag}
                    onChange={e => setNewDietaryTag(e.target.value)}
                    onKeyDown={e => {
                        if (e.key === "Enter") {
                            e.preventDefault();
                            void addDietaryTagFromSheet();
                        }
                    }}
                    placeholder={t("dietaryTagAddPlaceholder")}
                    maxLength={40}
                    className="h-9 flex-1 rounded-[10px] bg-card text-[12px]"
                />
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!normalizeDietaryTag(newDietaryTag)}
                    onClick={() => void addDietaryTagFromSheet()}
                    className="h-9 shrink-0 gap-1 shadow-none"
                >
                    <Plus className="size-3.5" />
                    {t("dietaryTagAdd")}
                </Button>
            </div>
        </div>
    );
}
