import { Check, Plus, Trash2 } from "lucide-react";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { type MenuItemEditorState } from "./useMenuItemEditor";

export default function RecipeEditor({
    editor,
}: {
    editor: MenuItemEditorState;
}) {
    const {
        initialItem,
        t,
        tCommon,
        ingredientOptions,
        ingredientControls,
        searchingIngredients,
        recipeLines,
        setRecipeLines,
        recipePickerOpen,
        setRecipePickerOpen,
        filteredRecipeIngredients,
        toggleRecipeIngredient,
        updateRecipeLine,
    } = editor;
    return (
        <div className="space-y-2.5 rounded-[14px] border border-hairline p-3.5">
            <div className="flex items-start justify-between gap-2">
                <div>
                    <p className="text-[13px] font-semibold">
                        {t("recipeTitle")}
                    </p>
                    <p className="text-[11px] text-slate-gray">
                        {t("recipeSubtitle")}
                    </p>
                </div>
                <Button
                    type="button"
                    variant={recipePickerOpen ? "secondary" : "outline"}
                    size="sm"
                    onClick={() => setRecipePickerOpen(v => !v)}
                >
                    <Plus className="size-3.5" />
                    {recipePickerOpen
                        ? t("recipeDone")
                        : recipeLines.length > 0
                          ? t("recipeAddEditCount", {
                                count: recipeLines.length,
                            })
                          : t("recipeAddIngredients")}
                </Button>
            </div>

            {recipePickerOpen ? (
                <div className="overflow-hidden rounded-[12px] border border-hairline bg-card">
                    <div className="relative border-b border-hairline">
                        {ingredientControls}
                    </div>
                    <div className="max-h-56 overflow-y-auto p-1.5">
                        {filteredRecipeIngredients.length === 0 ? (
                            <p className="px-2 py-3 text-[12px] text-slate-gray">
                                {searchingIngredients
                                    ? tCommon("loading")
                                    : t("noIngredientsMatch")}
                            </p>
                        ) : (
                            filteredRecipeIngredients.map(ing => {
                                const checked = recipeLines.some(
                                    r => r.ingredientId === ing.id,
                                );
                                return (
                                    <div
                                        key={ing.id}
                                        role="button"
                                        tabIndex={0}
                                        onClick={() =>
                                            toggleRecipeIngredient(
                                                ing.id,
                                                ing.unit,
                                                ing.name,
                                            )
                                        }
                                        onKeyDown={e => {
                                            if (
                                                e.key === "Enter" ||
                                                e.key === " "
                                            ) {
                                                e.preventDefault();
                                                toggleRecipeIngredient(
                                                    ing.id,
                                                    ing.unit,
                                                    ing.name,
                                                );
                                            }
                                        }}
                                        className={cn(
                                            "flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-secondary",
                                            checked && "bg-brand-soft",
                                        )}
                                    >
                                        <span
                                            className={cn(
                                                "flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
                                                checked
                                                    ? "border-primary bg-primary text-primary-foreground"
                                                    : "border-hairline bg-background",
                                            )}
                                        >
                                            {checked ? (
                                                <Check
                                                    className="size-3"
                                                    strokeWidth={3}
                                                />
                                            ) : null}
                                        </span>
                                        <span className="min-w-0 flex-1 truncate text-[12px] font-medium">
                                            {ing.name}
                                        </span>
                                        <span className="rounded-full bg-secondary px-2 py-0.5 text-[10px] text-slate-gray">
                                            {ing.unit}
                                        </span>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            ) : null}

            {recipeLines.length === 0 ? (
                <p className="text-[12px] text-slate-gray">
                    {t("recipeEmpty")}
                </p>
            ) : (
                <div className="space-y-2">
                    {recipeLines.map((line, index) => {
                        const ingredient = ingredientOptions.find(
                            i => i.id === line.ingredientId,
                        );
                        const initialLine = initialItem?.recipeLines?.find(
                            i => i.ingredientId === line.ingredientId,
                        );
                        const displayName =
                            ingredient?.name ??
                            line.ingredientName ??
                            initialLine?.ingredientName ??
                            t("recipeIngredientFallback");
                        const resolvedBaseUnit =
                            ingredient?.unit ||
                            line.baseUnit ||
                            initialLine?.ingredientUnit ||
                            initialLine?.unit ||
                            line.unit ||
                            "";
                        const activeUnit = line.unit || resolvedBaseUnit;
                        return (
                            <div
                                key={line.ingredientId}
                                className="flex flex-wrap items-center gap-2 rounded-lg border border-hairline bg-card px-2.5 py-1.5"
                            >
                                <div className="min-w-[8rem] flex-1">
                                    <p className="truncate text-[12px] font-medium">
                                        {displayName}
                                    </p>
                                    {resolvedBaseUnit &&
                                    activeUnit &&
                                    resolvedBaseUnit !== activeUnit ? (
                                        <p className="text-[10px] text-slate-gray">
                                            Stock: {resolvedBaseUnit}
                                        </p>
                                    ) : null}
                                </div>
                                <input
                                    type="number"
                                    min={0.0001}
                                    step="any"
                                    aria-label={`${displayName} ${tCommon("qty")}`}
                                    value={line.quantityPerServing}
                                    onChange={e =>
                                        updateRecipeLine(index, {
                                            quantityPerServing: e.target.value,
                                        })
                                    }
                                    className="h-9 w-24 rounded-lg border border-hairline bg-background px-2 text-[12px]"
                                />
                                <UnitPicker
                                    compact
                                    baseUnit={resolvedBaseUnit}
                                    value={activeUnit}
                                    onChange={v =>
                                        updateRecipeLine(index, { unit: v })
                                    }
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        setRecipeLines(rows =>
                                            rows.filter((_, i) => i !== index),
                                        )
                                    }
                                    className="rounded-lg p-2 text-slate-gray hover:bg-secondary"
                                >
                                    <Trash2 className="size-3.5" />
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
