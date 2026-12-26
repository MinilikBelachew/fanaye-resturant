"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { AdminMenuItem } from "../domain/menuApi";
import {
    previewItemPrice,
    validAdjustment,
    type MenuPriceAdjustmentKind,
} from "../domain/timedPricing";

type Props = {
    items: AdminMenuItem[];
    kind: MenuPriceAdjustmentKind;
    ids: string[];
    onSelect: (ids: string[]) => void;
    values: Record<string, string>;
    onChange: (values: Record<string, string>) => void;
};

export default function ItemAdjustmentTable({
    items,
    kind,
    ids,
    onSelect,
    values,
    onChange,
}: Props) {
    const t = useTranslations("managerTimedPricing");
    const tCommon = useTranslations("common");
    const [query, setQuery] = useState("");
    const [bulk, setBulk] = useState("");
    const selected = new Set(ids);
    const search = query.trim().toLowerCase();
    const visible = items.filter(item =>
        item.name.toLowerCase().includes(search),
    );
    const allVisible =
        visible.length > 0 && visible.every(item => selected.has(item.id));
    const fixed = kind === "FIXED_PRICE";
    const unit = kind.startsWith("PERCENT") ? "%" : tCommon("currency");
    const label = t(
        (
            {
                PERCENT_ON: "adjPercentOn",
                PERCENT_OFF: "adjPercentOff",
                AMOUNT_ON: "adjAmountOn",
                AMOUNT_OFF: "adjAmountOff",
                FIXED_PRICE: "newItemPrice",
            } as const
        )[kind],
    );
    function toggleVisible() {
        const next = new Set(ids);
        for (const item of visible) {
            if (allVisible) next.delete(item.id);
            else next.add(item.id);
        }
        onSelect([...next]);
    }
    function apply() {
        const next = { ...values };
        for (const id of ids) next[id] = bulk;
        onChange(next);
    }
    return (
        <section className="min-w-0 space-y-3">
            <div className="flex items-center gap-2">
                <Input
                    type="search"
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                    placeholder={t("searchPriceItems")}
                    aria-label={t("searchPriceItems")}
                />
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!visible.length}
                    onClick={toggleVisible}
                >
                    {t(allVisible ? "clearPriceItems" : "selectPriceItems")}
                </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/50 p-2">
                <span className="mr-auto text-xs font-medium">
                    {t("selectedCount")} ({ids.length})
                </span>
                <Input
                    className="w-24 bg-card text-right"
                    type="text"
                    inputMode="decimal"
                    aria-label={label}
                    placeholder={unit}
                    value={bulk}
                    onChange={e => setBulk(e.target.value.replace(",", "."))}
                    aria-invalid={!!bulk && !validAdjustment(bulk, kind)}
                />
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={!ids.length || !validAdjustment(bulk, kind)}
                    onClick={apply}
                >
                    {t("applySelected")}
                </Button>
            </div>
            <div className="max-h-96 overflow-auto rounded-xl border border-hairline">
                <table className="w-full border-separate border-spacing-0 text-right text-xs tabular-nums sm:text-sm">
                    <thead className="sticky top-0 z-10 bg-card text-xs text-muted-foreground">
                        <tr>
                            <th scope="col" className="px-2 py-3 text-left">
                                {t("priceItem")}
                            </th>
                            <th scope="col" className="px-2">
                                {t("normalPrice")} ({tCommon("currency")})
                            </th>
                            <th scope="col" className="px-2">
                                {label}
                                {fixed ? ` (${tCommon("currency")})` : ""}
                            </th>
                            {!fixed && (
                                <th scope="col" className="px-2">
                                    {t("newItemPrice")} ({tCommon("currency")})
                                </th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {visible.map(item => {
                            const checked = selected.has(item.id);
                            const value = checked
                                ? (values[item.id] ?? "")
                                : "";
                            const preview = previewItemPrice(
                                item.price,
                                kind,
                                value,
                            );
                            return (
                                <tr
                                    key={item.id}
                                    className={
                                        checked
                                            ? "bg-orange-500/5"
                                            : "hover:bg-muted/40"
                                    }
                                >
                                    <th
                                        scope="row"
                                        className="border-t border-hairline px-2 py-2 text-left font-medium"
                                    >
                                        <label className="flex cursor-pointer items-center gap-2">
                                            <input
                                                className="size-4 shrink-0 accent-orange-600"
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() =>
                                                    onSelect(
                                                        checked
                                                            ? ids.filter(
                                                                  id =>
                                                                      id !==
                                                                      item.id,
                                                              )
                                                            : [...ids, item.id],
                                                    )
                                                }
                                            />
                                            <span className="min-w-16 break-words">
                                                {item.name}
                                            </span>
                                        </label>
                                    </th>
                                    <td className="border-t border-hairline px-2 text-muted-foreground">
                                        {item.price}
                                    </td>
                                    <td className="border-t border-hairline px-2 py-2">
                                        <Input
                                            type="text"
                                            inputMode="decimal"
                                            className="ml-auto w-20 bg-card px-2 text-right sm:w-28"
                                            aria-label={item.name + " " + label}
                                            value={value}
                                            disabled={!checked}
                                            required={checked}
                                            placeholder={unit}
                                            aria-invalid={
                                                !!value && preview === null
                                            }
                                            onChange={e =>
                                                onChange({
                                                    ...values,
                                                    [item.id]:
                                                        e.target.value.replace(
                                                            ",",
                                                            ".",
                                                        ),
                                                })
                                            }
                                        />
                                    </td>
                                    {!fixed && (
                                        <td className="border-t border-hairline px-2 font-semibold">
                                            {preview ?? "\u2014"}
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
                {!visible.length && (
                    <p className="p-5 text-center text-sm text-muted-foreground">
                        {t("noPriceItems")}
                    </p>
                )}
            </div>
        </section>
    );
}
