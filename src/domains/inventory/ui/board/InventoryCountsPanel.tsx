"use client";

import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { EmptyRow } from "@/domains/inventory/ui/board/InventoryBoardShared";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";
import { useTranslations } from "next-intl";
import type { Dispatch, SetStateAction } from "react";

type CountLine = {
    id: string;
    ingredientId: string;
    name: string;
    unit: string;
    bookQty: number;
    countedQty?: number | null;
    countedUnit?: string | null;
};

type CountDetailData =
    | {
          status: string;
          lines: CountLine[];
      }
    | null
    | undefined;

type CountRow = {
    id: string;
    status: string;
    createdAt: string;
    lineCount: number;
};

export type CountScope = "ALL" | "WITH_STOCK" | "STATION_RECIPES" | "SELECTED";

type IngredientOption = {
    id: string;
    name: string;
    unit: string;
};

type Props = {
    startingIsLoading: boolean;
    onStartCount: () => void;
    activeCountId: string | null;
    setActiveCountId: (id: string | null) => void;
    countsRows: CountRow[];
    countDetailData: CountDetailData;
    countEdits: Record<string, string>;
    setCountEdits: Dispatch<SetStateAction<Record<string, string>>>;
    countUnits: Record<string, string>;
    setCountUnits: Dispatch<SetStateAction<Record<string, string>>>;
    savingLinesIsLoading: boolean;
    postingIsLoading: boolean;
    onSaveCountLines: () => void;
    onPostCount: () => void;
    isStationStore: boolean;
    countScope: CountScope;
    setCountScope: (scope: CountScope) => void;
    lookupControls: React.ReactNode;
    ingredientOptions: IngredientOption[];
    selectedIngredientIds: string[];
    setSelectedIngredientIds: Dispatch<SetStateAction<string[]>>;
};

export default function InventoryCountsPanel({
    startingIsLoading,
    onStartCount,
    activeCountId,
    setActiveCountId,
    countsRows,
    countDetailData,
    countEdits,
    setCountEdits,
    countUnits,
    setCountUnits,
    savingLinesIsLoading,
    postingIsLoading,
    onSaveCountLines,
    onPostCount,
    isStationStore,
    countScope,
    setCountScope,
    lookupControls,
    ingredientOptions,
    selectedIngredientIds,
    setSelectedIngredientIds,
}: Props) {
    const t = useTranslations("inventory");
    const filledCount = (countDetailData?.lines ?? []).filter(line => {
        const raw =
            countEdits[line.ingredientId] ??
            (line.countedQty != null ? String(line.countedQty) : "");
        return raw !== "";
    }).length;

    return (
        <>
            <div className="space-y-4">
                {!activeCountId ? (
                    <div className="space-y-3 rounded-2xl border border-hairline p-4">
                        <div>
                            <p className="text-[13px] font-semibold text-foreground">
                                {t("countScopeTitle")}
                            </p>
                            <p className="mt-0.5 text-[12px] text-slate-gray">
                                {t("countScopeHint")}
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {(
                                [
                                    ...(isStationStore
                                        ? (["STATION_RECIPES"] as const)
                                        : []),
                                    "WITH_STOCK",
                                    "SELECTED",
                                    "ALL",
                                ] as CountScope[]
                            ).map(scope => (
                                <button
                                    key={scope}
                                    type="button"
                                    onClick={() => setCountScope(scope)}
                                    className={
                                        countScope === scope
                                            ? "rounded-xl bg-brand px-3 py-2 text-[12px] font-semibold text-white"
                                            : "rounded-xl border border-hairline px-3 py-2 text-[12px] font-medium text-foreground"
                                    }
                                >
                                    {t(`countScope_${scope}`)}
                                </button>
                            ))}
                        </div>
                        {countScope === "SELECTED" ? (
                            <div className="max-h-48 space-y-1 overflow-y-auto rounded-xl border border-hairline p-2">
                                {lookupControls}
                                {ingredientOptions.length === 0 ? (
                                    <p className="px-2 py-3 text-[12px] text-slate-gray">
                                        {t("countScopeNoItems")}
                                    </p>
                                ) : (
                                    ingredientOptions.map(ing => {
                                        const checked =
                                            selectedIngredientIds.includes(
                                                ing.id,
                                            );
                                        return (
                                            <label
                                                key={ing.id}
                                                className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-[12px] hover:bg-surface-ivory"
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={() =>
                                                        setSelectedIngredientIds(
                                                            prev =>
                                                                checked
                                                                    ? prev.filter(
                                                                          id =>
                                                                              id !==
                                                                              ing.id,
                                                                      )
                                                                    : [
                                                                          ...prev,
                                                                          ing.id,
                                                                      ],
                                                        )
                                                    }
                                                />
                                                <span className="font-medium">
                                                    {ing.name}
                                                </span>
                                                <span className="text-slate-gray">
                                                    ({ing.unit})
                                                </span>
                                            </label>
                                        );
                                    })
                                )}
                            </div>
                        ) : null}
                        <button
                            type="button"
                            onClick={onStartCount}
                            disabled={
                                startingIsLoading ||
                                (countScope === "SELECTED" &&
                                    selectedIngredientIds.length === 0)
                            }
                            className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-60"
                        >
                            {startingIsLoading ? (
                                <RestorchSpinner className="size-4 " />
                            ) : null}
                            {t("startCount")}
                        </button>
                    </div>
                ) : null}

                {!activeCountId ? (
                    <div className="overflow-hidden rounded-2xl border border-hairline">
                        <table className="w-full text-left text-[13px]">
                            <thead className="bg-surface-ivory text-slate-gray">
                                <tr>
                                    <th className="px-4 py-3 font-medium">
                                        {t("colCreated")}
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        {t("colStatus")}
                                    </th>
                                    <th className="px-4 py-3 font-medium">
                                        {t("colLines")}
                                    </th>
                                    <th className="px-4 py-3 font-medium" />
                                </tr>
                            </thead>
                            <tbody>
                                {countsRows.map(row => (
                                    <tr
                                        key={row.id}
                                        className="border-t border-hairline"
                                    >
                                        <td className="px-4 py-3">
                                            {new Date(
                                                row.createdAt,
                                            ).toLocaleString()}
                                        </td>
                                        <td className="px-4 py-3">
                                            {row.status}
                                        </td>
                                        <td className="px-4 py-3">
                                            {row.lineCount}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <button
                                                type="button"
                                                className="font-medium text-emerald-600 hover:underline"
                                                onClick={() =>
                                                    setActiveCountId(row.id)
                                                }
                                            >
                                                {t("open")}
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                                {countsRows.length === 0 ? (
                                    <EmptyRow text={t("emptyCounts")} />
                                ) : null}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="space-y-3 rounded-2xl border border-hairline p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <h3 className="text-[14px] font-semibold">
                                    {t("countLabel", {
                                        status: countDetailData?.status ?? "…",
                                    })}
                                </h3>
                                {countDetailData?.status === "DRAFT" ? (
                                    <p className="mt-0.5 text-[12px] text-slate-gray">
                                        {t("countPartialHint", {
                                            filled: filledCount,
                                            total:
                                                countDetailData?.lines
                                                    ?.length ?? 0,
                                        })}
                                    </p>
                                ) : null}
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => setActiveCountId(null)}
                                    className="rounded-xl border border-hairline px-3 py-2 text-[12px]"
                                >
                                    {t("back")}
                                </button>
                                {countDetailData?.status === "DRAFT" ? (
                                    <>
                                        <button
                                            type="button"
                                            onClick={onSaveCountLines}
                                            disabled={savingLinesIsLoading}
                                            className="rounded-xl border border-hairline px-3 py-2 text-[12px] font-medium"
                                        >
                                            {t("saveLines")}
                                        </button>
                                        <button
                                            type="button"
                                            onClick={onPostCount}
                                            disabled={
                                                postingIsLoading ||
                                                filledCount === 0
                                            }
                                            className="rounded-xl bg-brand px-3 py-2 text-[12px] font-semibold text-white hover:opacity-90 disabled:opacity-60"
                                        >
                                            {t("postCount")}
                                        </button>
                                    </>
                                ) : null}
                            </div>
                        </div>
                        <table className="w-full text-left text-[13px]">
                            <thead className="text-slate-gray">
                                <tr>
                                    <th className="py-2 font-medium">
                                        {t("colIngredient")}
                                    </th>
                                    <th className="py-2 font-medium">
                                        {t("colBook")}
                                    </th>
                                    <th className="py-2 font-medium">
                                        {t("colCounted")}
                                    </th>
                                    <th className="py-2 font-medium">
                                        {t("colVariance")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {(countDetailData?.lines ?? []).map(line => {
                                    const countedRaw =
                                        countEdits[line.ingredientId] ??
                                        (line.countedQty != null
                                            ? String(line.countedQty)
                                            : "");
                                    const countedNum =
                                        countedRaw === ""
                                            ? null
                                            : Number(countedRaw);
                                    const variance =
                                        countedNum == null
                                            ? null
                                            : countedNum - line.bookQty;
                                    return (
                                        <tr
                                            key={line.id}
                                            className="border-t border-hairline"
                                        >
                                            <td className="py-2">
                                                {line.name}
                                            </td>
                                            <td className="py-2">
                                                {line.bookQty} {line.unit}
                                            </td>
                                            <td className="py-2">
                                                {countDetailData?.status ===
                                                "DRAFT" ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <input
                                                            type="number"
                                                            className="h-9 w-24 rounded-lg border border-hairline px-2"
                                                            value={countedRaw}
                                                            onChange={e =>
                                                                setCountEdits(
                                                                    s => ({
                                                                        ...s,
                                                                        [line.ingredientId]:
                                                                            e
                                                                                .target
                                                                                .value,
                                                                    }),
                                                                )
                                                            }
                                                        />
                                                        <UnitPicker
                                                            compact
                                                            baseUnit={line.unit}
                                                            value={
                                                                countUnits[
                                                                    line
                                                                        .ingredientId
                                                                ] ??
                                                                line.countedUnit ??
                                                                line.unit
                                                            }
                                                            onChange={v =>
                                                                setCountUnits(
                                                                    s => ({
                                                                        ...s,
                                                                        [line.ingredientId]:
                                                                            v,
                                                                    }),
                                                                )
                                                            }
                                                        />
                                                    </div>
                                                ) : (
                                                    <>
                                                        {line.countedQty}{" "}
                                                        {line.countedUnit ??
                                                            line.unit}
                                                    </>
                                                )}
                                            </td>
                                            <td className="py-2">
                                                {variance == null
                                                    ? "—"
                                                    : variance}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </>
    );
}
