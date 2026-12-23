import { Armchair, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { MAX_CHAIR_COUNT } from "./counterCart";
import { type StationCounterState } from "./useStationCounter";

export default function ChairPicker({
    counter,
}: {
    counter: StationCounterState;
}) {
    const { t, chairCount, orderByChair, chairNumbers, selectChair, addChair } =
        counter;
    return (
        <div className="space-y-4 rounded-2xl border border-hairline bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="text-[15px] font-semibold text-foreground">
                        {t("chairPickTitle")}
                    </h2>
                    <p className="mt-0.5 text-[13px] text-slate-gray">
                        {t("chairPickHint")}
                    </p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 rounded-xl px-3 text-xs"
                    disabled={chairCount >= MAX_CHAIR_COUNT}
                    onClick={addChair}
                >
                    <Plus className="mr-1.5 size-3.5" />
                    {t("addChair")}
                </Button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-4">
                {chairNumbers.map(n => {
                    const occupied = orderByChair.get(n);
                    return (
                        <button
                            key={n}
                            type="button"
                            onClick={() => selectChair(n)}
                            className={cn(
                                "flex min-h-[96px] flex-col items-center justify-center rounded-2xl border px-3 py-4 text-center transition-colors",
                                occupied
                                    ? "border-amber-300 bg-amber-50 text-amber-950 hover:border-amber-400 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-100"
                                    : "border-hairline bg-background text-foreground hover:border-primary/40 hover:bg-secondary",
                            )}
                        >
                            <Armchair className="mb-1.5 size-6 opacity-70" />
                            <span className="text-sm font-semibold">
                                {t("chairShort", { n })}
                            </span>
                            <span
                                className={cn(
                                    "mt-1 text-[11px] font-medium",
                                    occupied
                                        ? "text-amber-800 dark:text-amber-200"
                                        : "text-slate-gray",
                                )}
                            >
                                {occupied
                                    ? formatEtb(Number(occupied.estimatedTotal))
                                    : t("chairFree")}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
