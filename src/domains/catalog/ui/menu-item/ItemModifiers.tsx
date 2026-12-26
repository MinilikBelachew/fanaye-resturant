import { Plus, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ModifierGroupKind } from "@/domains/catalog/domain/modifiers";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import RecipeEditor from "./RecipeEditor";
import { type MenuItemEditorState } from "./useMenuItemEditor";

export default function ItemModifiers({
    editor,
}: {
    editor: MenuItemEditorState;
}) {
    const tCommon = useTranslations("common");
    const {
        t,
        libraryGroups,
        selectedLibraryIds,
        modifierGroups,
        newGroupName,
        setNewGroupName,
        newGroupKind,
        setNewGroupKind,
        targetGroupId,
        setTargetGroupId,
        optionName,
        setOptionName,
        optionDelta,
        setOptionDelta,
        handleAddGroup,
        handleRemoveGroup,
        handleAddOption,
        handleRemoveOption,
        toggleLibraryGroup,
    } = editor;
    return (
        <div className="space-y-3">
            <div>
                <label className="text-[13px] font-medium text-foreground">
                    {t("optionsModifiers")}
                </label>
                <p className="text-[12px] text-slate-gray">
                    {t("optionsModifiersHint")}
                </p>
            </div>

            {libraryGroups.length > 0 ? (
                <div className="space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-gray">
                        {t("savedGroups")}
                    </p>
                    <div className="space-y-1.5">
                        {libraryGroups.map(group => {
                            const selected = selectedLibraryIds.includes(
                                group.id,
                            );
                            return (
                                <button
                                    key={group.id}
                                    type="button"
                                    onClick={() => toggleLibraryGroup(group.id)}
                                    className={cn(
                                        "flex w-full items-start gap-3 rounded-[12px] border px-3 py-2.5 text-left transition-colors",
                                        selected
                                            ? "border-brand bg-brand-soft"
                                            : "border-hairline bg-card hover:bg-secondary/40",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border text-[10px]",
                                            selected
                                                ? "border-brand bg-brand text-white"
                                                : "border-input bg-card",
                                        )}
                                    >
                                        {selected ? "✓" : ""}
                                    </span>
                                    <span className="min-w-0 flex-1">
                                        <span className="flex flex-wrap items-center gap-2">
                                            <span className="text-[13px] font-semibold">
                                                {group.name}
                                            </span>
                                            <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-slate-gray">
                                                {group.kind === "extra"
                                                    ? t("typeExtra")
                                                    : group.kind === "choice"
                                                      ? t("typeChoice")
                                                      : t("typeHold")}
                                            </span>
                                        </span>
                                        <span className="mt-0.5 block text-[11px] text-slate-gray">
                                            {group.options
                                                .map(o => o.name)
                                                .join(" · ") || t("noOptions")}
                                        </span>
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            ) : (
                <p className="rounded-[12px] border border-dashed border-hairline bg-secondary/20 px-3 py-2 text-[12px] text-slate-gray">
                    {t("noSavedGroups")}
                </p>
            )}

            <RecipeEditor editor={editor} />

            {modifierGroups.length > 0 ? (
                <div className="space-y-2.5">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-slate-gray">
                        {t("newForThisDish")}
                    </p>
                    {modifierGroups.map(group => (
                        <div
                            key={group.id}
                            className="rounded-[12px] border border-hairline bg-surface-ivory p-3"
                        >
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-medium text-accent-foreground capitalize">
                                        {group.kind}
                                    </span>
                                    <h4 className="text-[13px] font-semibold text-foreground">
                                        {group.name}
                                    </h4>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => handleRemoveGroup(group.id)}
                                    className="text-slate-gray hover:text-destructive"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                            </div>

                            <div className="mt-2 flex flex-wrap gap-1.5">
                                {group.options.map(opt => (
                                    <span
                                        key={opt.id}
                                        className="flex items-center gap-1.5 rounded-full border border-hairline bg-card px-2.5 py-0.5 text-[11px]"
                                    >
                                        <span>{opt.name}</span>
                                        {opt.priceDelta > 0 ? (
                                            <span className="font-semibold text-brand">
                                                +{tCommon("currency")}{" "}
                                                {opt.priceDelta}
                                            </span>
                                        ) : null}
                                        <button
                                            type="button"
                                            onClick={() =>
                                                handleRemoveOption(
                                                    group.id,
                                                    opt.id,
                                                )
                                            }
                                            className="text-slate-gray hover:text-destructive"
                                        >
                                            <X className="size-3" />
                                        </button>
                                    </span>
                                ))}
                            </div>

                            <div className="mt-2.5 flex items-center gap-2 border-t border-hairline pt-2">
                                <Input
                                    placeholder={t("optionNamePlaceholder")}
                                    value={
                                        targetGroupId === group.id
                                            ? optionName
                                            : ""
                                    }
                                    onFocus={() => setTargetGroupId(group.id)}
                                    onChange={e => {
                                        setTargetGroupId(group.id);
                                        setOptionName(e.target.value);
                                    }}
                                    className="h-8 rounded-[8px] bg-card text-[12px]"
                                />
                                {group.kind === "extra" ? (
                                    <div className="relative w-24 shrink-0">
                                        <span className="absolute inset-y-0 left-2 flex items-center text-[10px] text-slate-gray">
                                            +{tCommon("currency")}
                                        </span>
                                        <Input
                                            type="number"
                                            min="0"
                                            placeholder="0"
                                            value={
                                                targetGroupId === group.id
                                                    ? optionDelta
                                                    : "0"
                                            }
                                            onChange={e =>
                                                setOptionDelta(e.target.value)
                                            }
                                            className="h-8 rounded-[8px] bg-card pl-9 text-[12px]"
                                        />
                                    </div>
                                ) : null}
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => handleAddOption(group.id)}
                                    className="h-8 shrink-0 rounded-full px-3 text-[11px]"
                                >
                                    <Plus className="size-3" />
                                    {t("add")}
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            ) : null}

            <div className="rounded-[12px] border border-dashed border-hairline bg-secondary/30 p-2.5">
                <p className="mb-2 text-[11px] text-slate-gray">
                    {t("createGroupForDish")}
                </p>
                <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <Input
                        placeholder={t("groupNameExample")}
                        value={newGroupName}
                        onChange={e => setNewGroupName(e.target.value)}
                        className="h-8 rounded-[8px] bg-card text-[12px]"
                    />
                    <select
                        value={newGroupKind}
                        onChange={e =>
                            setNewGroupKind(e.target.value as ModifierGroupKind)
                        }
                        className="h-8 rounded-[8px] border border-input bg-card px-2 text-[11px]"
                    >
                        <option value="included">{t("includedHold")}</option>
                        <option value="extra">{t("extraPrice")}</option>
                        <option value="choice">{t("singleChoice")}</option>
                    </select>
                    <Button
                        type="button"
                        size="sm"
                        onClick={handleAddGroup}
                        disabled={!newGroupName.trim()}
                        className="h-8 shrink-0 rounded-full px-3 text-[11px]"
                    >
                        {t("createGroup")}
                    </Button>
                </div>
            </div>
        </div>
    );
}
