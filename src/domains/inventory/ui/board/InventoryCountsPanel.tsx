"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { EmptyRow } from "@/domains/inventory/ui/board/InventoryBoardShared";
import { UnitPicker } from "@/domains/inventory/ui/materials/UnitPicker";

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
    deletingCountIsLoading: boolean;
    onSaveCountLines: () => void;
    onPostCount: () => void;
    onDeleteCount: (id: string) => void;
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
    deletingCountIsLoading,
    onSaveCountLines,
    onPostCount,
    onDeleteCount,
    isStationStore,
    countScope,
    setCountScope,
    lookupControls,
    ingredientOptions,
    selectedIngredientIds,
    setSelectedIngredientIds,
}: Props) {
    const t = useTranslations("inventory");
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

    const detailLines = countDetailData?.lines ?? [];
    const filledCount = detailLines.filter(line => {
        const raw =
            countEdits[line.ingredientId] ??
            (line.countedQty != null ? String(line.countedQty) : "");
        return raw !== "";
    }).length;

    const activeDraft = countsRows.find(r => r.status === "DRAFT");

    function triggerDelete(id: string, lineCount: number) {
        if (lineCount === 0 || confirmDeleteId === id) {
            setConfirmDeleteId(null);
            onDeleteCount(id);
            return;
        }
        setConfirmDeleteId(id);
    }

    return (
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
                                        ? "rounded-xl bg-brand px-3 py-2 text-[12px] font-semibold text-white cursor-pointer"
                                        : "rounded-xl border border-hairline px-3 py-2 text-[12px] font-medium text-foreground cursor-pointer"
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
                                        selectedIngredientIds.includes(ing.id);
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

                    {activeDraft && activeDraft.lineCount > 0 ? (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-800 dark:text-amber-300">
                            <span>{t("countActiveDraftNotice")}</span>
                            <button
                                type="button"
                                onClick={() => setActiveCountId(activeDraft.id)}
                                className="font-semibold underline cursor-pointer"
                            >
                                {t("open")}
                            </button>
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
                        className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-4 text-[13px] font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
                    >
                        {startingIsLoading ? (
                            <RestorchSpinner className="size-4" />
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
                                    <td className="px-4 py-3">{row.status}</td>
                                    <td className="px-4 py-3">
                                        {row.lineCount}
                                    </td>
                                    <td className="px-4 py-3 text-right">
                                        <div className="inline-flex items-center gap-3">
                                            <button
                                                type="button"
                                                className="font-medium text-emerald-600 hover:underline cursor-pointer"
                                                onClick={() => {
                                                    setConfirmDeleteId(null);
                                                    setActiveCountId(row.id);
                                                }}
                                            >
                                                {t("open")}
                                            </button>
                                            {row.status === "DRAFT" ? (
                                                confirmDeleteId === row.id ? (
                                                    <span className="inline-flex items-center gap-1.5 text-[12px]">
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                deletingCountIsLoading
                                                            }
                                                            onClick={() =>
                                                                triggerDelete(
                                                                    row.id,
                                                                    0,
                                                                )
                                                            }
                                                            className="font-semibold text-destructive hover:underline cursor-pointer disabled:opacity-50"
                                                        >
                                                            {t(
                                                                "confirmDeleteDraft",
                                                            )}
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                setConfirmDeleteId(
                                                                    null,
                                                                )
                                                            }
                                                            className="text-muted-foreground hover:underline cursor-pointer"
                                                        >
                                                            {t(
                                                                "cancelDeleteDraft",
                                                            )}
                                                        </button>
                                                    </span>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            deletingCountIsLoading
                                                        }
                                                        onClick={() =>
                                                            triggerDelete(
                                                                row.id,
                                                                row.lineCount,
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 text-[12px] font-medium text-destructive hover:underline cursor-pointer disabled:opacity-50"
                                                    >
                                                        <Trash2 className="size-3.5" />
                                                        {t("deleteDraft")}
                                                    </button>
                                                )
                                            ) : null}
                                        </div>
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
                                        total: detailLines.length,
                                    })}
                                </p>
                            ) : null}
                        </div>
                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                onClick={() => {
                                    setConfirmDeleteId(null);
                                    setActiveCountId(null);
                                }}
                                className="rounded-xl border border-hairline px-3 py-2 text-[12px] cursor-pointer"
                            >
                                {t("back")}
                            </button>
                            {countDetailData?.status === "DRAFT" ? (
                                <>
                                    <button
                                        type="button"
                                        disabled={deletingCountIsLoading}
                                        onClick={() =>
                                            triggerDelete(
                                                activeCountId,
                                                detailLines.length,
                                            )
                                        }
                                        className="inline-flex items-center gap-1.5 rounded-xl border border-destructive/40 px-3 py-2 text-[12px] font-medium text-destructive hover:bg-destructive/10 disabled:opacity-50 cursor-pointer"
                                    >
                                        <Trash2 className="size-3.5" />
                                        {confirmDeleteId === activeCountId
                                            ? t("confirmDeleteDraft")
                                            : t("deleteDraft")}
                                    </button>
                                    {detailLines.length > 0 ? (
                                        <>
                                            <button
                                                type="button"
                                                onClick={onSaveCountLines}
                                                disabled={savingLinesIsLoading}
                                                className="rounded-xl border border-hairline px-3 py-2 text-[12px] font-medium cursor-pointer"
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
                                                className="rounded-xl bg-brand px-3 py-2 text-[12px] font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
                                            >
                                                {t("postCount")}
                                            </button>
                                        </>
                                    ) : null}
                                </>
                            ) : null}
                        </div>
                    </div>

                    {countDetailData && detailLines.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-dashed border-hairline bg-surface-ivory/40 px-4 py-10 text-center">
                            <p className="text-[13px] font-medium text-foreground">
                                {t("countEmptyLinesTitle")}
                            </p>
                            <p className="max-w-md text-[12px] text-slate-gray">
                                {t("countEmptyLinesDesc")}
                            </p>
                            {countDetailData.status === "DRAFT" ? (
                                <button
                                    type="button"
                                    disabled={deletingCountIsLoading}
                                    onClick={() => onDeleteCount(activeCountId)}
                                    className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-destructive px-3.5 py-2 text-[12px] font-semibold text-white hover:opacity-90 disabled:opacity-60 cursor-pointer"
                                >
                                    <Trash2 className="size-3.5" />
                                    {t("deleteDraft")}
                                </button>
                            ) : null}
                        </div>
                    ) : (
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
                                {detailLines.map(line => {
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
                    )}
                </div>
            )}
        </div>
    );
}
