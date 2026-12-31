"use client";

import { useEffect, useMemo } from "react";
import { ShoppingBag } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { type OrderMenuState } from "./useOrderMenu";

export default function CategoryBar({ order }: { order: OrderMenuState }) {
    const {
        t,
        menuItems,
        lines,
        selectedCategory,
        setSelectedCategory,
        counts,
        categories,
    } = order;

    const visibleCategories = useMemo(() => {
        return categories
            .map(cat => ({
                ...cat,
                count: menuItems.filter(
                    item =>
                        item.category.toLowerCase() === cat.name.toLowerCase(),
                ).length,
            }))
            .filter(cat => cat.count > 0)
            .sort((a, b) =>
                a.name.localeCompare(b.name, undefined, {
                    sensitivity: "base",
                }),
            );
    }, [categories, menuItems]);

    useEffect(() => {
        if (selectedCategory === "ALL") return;
        if (selectedCategory === "__IN_ORDER__") {
            if (lines.length === 0) setSelectedCategory("ALL");
            return;
        }
        const stillVisible = visibleCategories.some(
            cat => cat.name.toLowerCase() === selectedCategory.toLowerCase(),
        );
        if (!stillVisible) setSelectedCategory("ALL");
    }, [
        lines.length,
        selectedCategory,
        setSelectedCategory,
        visibleCategories,
    ]);

    const selectedLabel = (() => {
        if (selectedCategory === "__IN_ORDER__") {
            return { name: t("inOrder"), count: counts.size, inOrder: true };
        }
        if (selectedCategory === "ALL") {
            return {
                name: t("allItems"),
                count: menuItems.length,
                inOrder: false,
            };
        }
        const match = visibleCategories.find(
            cat => cat.name.toLowerCase() === selectedCategory.toLowerCase(),
        );
        return {
            name: match?.name ?? t("allItems"),
            count: match?.count ?? menuItems.length,
            inOrder: false,
        };
    })();

    return (
        <div className="relative shrink-0 border-b border-hairline bg-card/75 px-3 py-2 backdrop-blur-sm sm:px-4 md:px-6 sm:py-2.5">
            <Select
                value={selectedCategory}
                onValueChange={setSelectedCategory}
            >
                <SelectTrigger
                    aria-label={selectedLabel.name}
                    className={cn(
                        "h-9 w-full max-w-[280px] rounded-full border-hairline bg-card px-3.5 text-[13px] font-semibold shadow-xs",
                        "hover:bg-secondary/70 focus-visible:border-primary focus-visible:ring-primary/20",
                        selectedCategory === "__IN_ORDER__" &&
                            "border-amber-500/35 bg-amber-500/10 text-amber-800 dark:text-amber-300",
                        selectedCategory !== "ALL" &&
                            selectedCategory !== "__IN_ORDER__" &&
                            "border-primary/30 bg-primary text-white hover:bg-primary [&_svg]:text-white",
                    )}
                >
                    <span className="flex min-w-0 items-center gap-2">
                        {selectedLabel.inOrder ? (
                            <ShoppingBag className="size-3.5 shrink-0" />
                        ) : null}
                        <span className="truncate">{selectedLabel.name}</span>
                        <span
                            className={cn(
                                "rounded-full px-1.5 py-0.5 text-[11px] font-bold",
                                selectedCategory !== "ALL" &&
                                    selectedCategory !== "__IN_ORDER__"
                                    ? "bg-white/25 text-white"
                                    : selectedCategory === "__IN_ORDER__"
                                      ? "bg-black/10 text-amber-800 dark:text-amber-200"
                                      : "bg-secondary text-slate-gray",
                            )}
                        >
                            {selectedLabel.count}
                        </span>
                    </span>
                </SelectTrigger>
                <SelectContent
                    align="start"
                    className="z-[70] max-h-80 min-w-[240px] rounded-2xl border-hairline p-1.5 shadow-lg"
                >
                    <CategoryOption
                        value="ALL"
                        label={t("allItems")}
                        count={menuItems.length}
                        active={selectedCategory === "ALL"}
                    />
                    {lines.length > 0 ? (
                        <CategoryOption
                            value="__IN_ORDER__"
                            label={t("inOrder")}
                            count={counts.size}
                            active={selectedCategory === "__IN_ORDER__"}
                            inOrder
                        />
                    ) : null}
                    {visibleCategories.map(cat => (
                        <CategoryOption
                            key={cat.id}
                            value={cat.name}
                            label={cat.name}
                            count={cat.count}
                            active={
                                selectedCategory.toLowerCase() ===
                                cat.name.toLowerCase()
                            }
                        />
                    ))}
                </SelectContent>
            </Select>
        </div>
    );
}

function CategoryOption({
    value,
    label,
    count,
    active,
    inOrder = false,
}: {
    value: string;
    label: string;
    count: number;
    active: boolean;
    inOrder?: boolean;
}) {
    return (
        <SelectItem
            value={value}
            className={cn(
                "rounded-xl py-2 pr-8 pl-3 text-[13px] font-medium",
                "focus:bg-secondary data-[state=checked]:bg-primary/10",
                "[&>span:last-child]:min-w-0 [&>span:last-child]:flex-1",
                inOrder && "text-amber-800 dark:text-amber-300",
            )}
        >
            <span className="flex w-full items-center justify-between gap-4">
                <span className="flex min-w-0 items-center gap-2">
                    {inOrder ? (
                        <ShoppingBag className="size-3.5 shrink-0" />
                    ) : null}
                    <span className="truncate">{label}</span>
                </span>
                <span
                    className={cn(
                        "rounded-full px-1.5 py-0.5 text-[11px] font-bold",
                        active
                            ? "bg-primary text-white"
                            : "bg-secondary text-slate-gray",
                    )}
                >
                    {count}
                </span>
            </span>
        </SelectItem>
    );
}
