import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { type StationCounterState } from "./useStationCounter";

export default function CounterModifiers({
    counter,
}: {
    counter: StationCounterState;
}) {
    const {
        t,
        configuringItem,
        setConfiguringItem,
        pickedModifiers,
        itemNote,
        setItemNote,
        toggleOption,
        confirmModifierItem,
    } = counter;
    return (
        <>
            {configuringItem ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
                    <div className="w-full max-w-md rounded-2xl border border-hairline bg-card p-5 shadow-xl">
                        <div className="flex items-start justify-between gap-2 border-b border-hairline pb-3">
                            <div>
                                <h3 className="text-[15px] font-semibold text-foreground">
                                    {configuringItem.name}
                                </h3>
                                <p className="text-xs text-primary font-semibold">
                                    {formatEtb(Number(configuringItem.price))}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setConfiguringItem(null)}
                                className="rounded-lg p-1 text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="mt-4 max-h-[55vh] space-y-4 overflow-y-auto pr-1">
                            {configuringItem.modifierGroups.map(group => {
                                const selected =
                                    pickedModifiers[group.id] ?? [];
                                return (
                                    <div key={group.id} className="space-y-1.5">
                                        <div className="flex items-center justify-between text-xs">
                                            <span className="font-semibold text-foreground">
                                                {group.name}
                                            </span>
                                            {group.required ? (
                                                <span className="text-[11px] font-medium text-amber-600">
                                                    {t("requiredBadge")}
                                                </span>
                                            ) : null}
                                        </div>
                                        <div className="grid grid-cols-2 gap-1.5">
                                            {group.options.map(opt => {
                                                const active =
                                                    selected.includes(opt.id);
                                                return (
                                                    <button
                                                        key={opt.id}
                                                        type="button"
                                                        onClick={() =>
                                                            toggleOption(
                                                                group.id,
                                                                opt.id,
                                                                group.maxSelections,
                                                            )
                                                        }
                                                        className={cn(
                                                            "flex items-center justify-between rounded-xl border px-3 py-2 text-xs transition-colors",
                                                            active
                                                                ? "border-primary bg-primary-soft text-primary font-medium"
                                                                : "border-hairline bg-background text-foreground",
                                                        )}
                                                    >
                                                        <span className="truncate">
                                                            {opt.name}
                                                        </span>
                                                        {Number(
                                                            opt.priceDelta,
                                                        ) > 0 ? (
                                                            <span className="ml-1 shrink-0 text-[10px]">
                                                                +
                                                                {formatEtb(
                                                                    Number(
                                                                        opt.priceDelta,
                                                                    ),
                                                                )}
                                                            </span>
                                                        ) : null}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}

                            <Input
                                value={itemNote}
                                onChange={e => setItemNote(e.target.value)}
                                placeholder={t("itemNotePlaceholder")}
                                className="h-9 rounded-xl text-xs"
                            />
                        </div>

                        <div className="mt-4 flex justify-end gap-2 border-t border-hairline pt-3">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setConfiguringItem(null)}
                            >
                                {t("cancel")}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={confirmModifierItem}
                            >
                                {t("addToCart")}
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
        </>
    );
}
