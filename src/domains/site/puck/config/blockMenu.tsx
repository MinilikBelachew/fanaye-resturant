"use client";

import type { Config } from "@puckeditor/core";
import type { PublicMenuItem } from "@/context/services/siteApi";
import {
    TYPOGRAPHY_DEFAULTS,
    typographyFields,
} from "@/domains/site/puck/siteTypography";
import { FoodlyMenuSection } from "./FoodlyMenuSection";
import { getSiteRender } from "./puckRenderContext";
import {
    SIZE_OPTIONS,
    formatEtb,
    menuImageClass,
    resolveImage,
    sectionPadding,
} from "./puckStyleHelpers";
import type { SiteSectionProps } from "./puckTypes";

const FINE_DINING_SAMPLE_ITEMS: PublicMenuItem[] = [
    {
        id: "sample-fd-1",
        name: "Wild Morel & Sunchoke Velouté",
        description:
            "Foraged chanterelles, black winter truffle essence, toasted brioche crisp",
        price: 850,
        currencyCode: "ETB",
        categoryId: "prelude",
        categoryName: "First Course",
        soldOut: false,
    },
    {
        id: "sample-fd-2",
        name: "Heirloom Beet & Goat Curd Tartare",
        description:
            "Pickled mustard pearls, candied walnut crumble, herb garden sorrel",
        price: 720,
        currencyCode: "ETB",
        categoryId: "prelude",
        categoryName: "First Course",
        soldOut: false,
    },
    {
        id: "sample-fd-3",
        name: "Pan-Roasted Line-Caught Seabass",
        description:
            "Caramelized fennel purée, golden saffron emulsion, sea asparagus",
        price: 1450,
        currencyCode: "ETB",
        categoryId: "main",
        categoryName: "Principal Selection",
        soldOut: false,
    },
    {
        id: "sample-fd-4",
        name: "Slow-Braised Prime Short Rib",
        description:
            "Smoked bone marrow reduction, pomme mousseline, charred baby leek",
        price: 2100,
        currencyCode: "ETB",
        categoryId: "main",
        categoryName: "Principal Selection",
        soldOut: false,
    },
    {
        id: "sample-fd-5",
        name: "Dark Valrhona Chocolate Crémeux",
        description:
            "Single-origin espresso gelato, smoked salt caramel, cocoa nib tuile",
        price: 680,
        currencyCode: "ETB",
        categoryId: "dessert",
        categoryName: "Dessert & Infusions",
        soldOut: false,
    },
];

function groupMenuItems(items: PublicMenuItem[], categoryFilter: string) {
    const filter = String(categoryFilter || "all")
        .trim()
        .toLowerCase();
    const filtered =
        filter === "all"
            ? items
            : items.filter(item => item.categoryName.toLowerCase() === filter);
    const groups = new Map<string, PublicMenuItem[]>();
    for (const item of filtered) {
        const key = item.categoryName || "Menu";
        const list = groups.get(key) || [];
        list.push(item);
        groups.set(key, list);
    }
    return groups;
}

function MenuItemPrice({
    item,
    color,
}: {
    item: PublicMenuItem;
    color: string;
}) {
    return (
        <p className="shrink-0 text-sm font-normal" style={{ color }}>
            {formatEtb(item.price, item.currencyCode)}
        </p>
    );
}

export const menuBlock: Pick<Config<SiteSectionProps>["components"], "Menu"> = {
    Menu: {
        label: "Menu",
        fields: {
            ...typographyFields(),
            title: { type: "text" },
            subtitle: { type: "text" },
            categoryFilter: {
                type: "text",
                label: 'Category filter ("all" or category name)',
            },
            layout: {
                type: "select",
                label: "Menu arrangement",
                options: [
                    {
                        label: "Editorial tasting courses",
                        value: "editorial",
                    },
                    { label: "Image cards grid", value: "cards" },
                    { label: "Classic list", value: "list" },
                    { label: "Featured + grid", value: "featured" },
                    { label: "Compact chips", value: "compact" },
                    { label: "Magazine (2-col story)", value: "magazine" },
                ],
            },
            columns: {
                type: "select",
                label: "Grid columns",
                options: [
                    { label: "2", value: "2" },
                    { label: "3", value: "3" },
                    { label: "4", value: "4" },
                ],
            },
            showImages: {
                type: "radio",
                options: [
                    { label: "Show images", value: true },
                    { label: "Hide images", value: false },
                ],
            },
            imageSize: {
                type: "select",
                label: "List image size",
                options: [
                    { label: "Small", value: "sm" },
                    { label: "Medium", value: "md" },
                    { label: "Large", value: "lg" },
                ],
            },
            size: {
                type: "select",
                label: "Section size",
                options: SIZE_OPTIONS,
            },
        },
        defaultProps: {
            ...TYPOGRAPHY_DEFAULTS,
            title: "Our menu",
            subtitle: "From the kitchen",
            categoryFilter: "all",
            layout: "cards",
            columns: "3",
            showImages: true,
            imageSize: "md",
            size: "md",
        },
        render: ({
            title,
            subtitle,
            categoryFilter,
            layout,
            columns,
            showImages,
            imageSize,
            size,
        }) => {
            const ctx = getSiteRender();
            if (layout === "foodly" || layout === "grid") {
                return (
                    <FoodlyMenuSection
                        title={title}
                        subtitle={subtitle}
                        categoryFilter={categoryFilter}
                        size={size}
                    />
                );
            }
            const rawItems =
                ctx.menuItems && ctx.menuItems.length > 0
                    ? ctx.menuItems
                    : FINE_DINING_SAMPLE_ITEMS;
            const groups = groupMenuItems(rawItems, categoryFilter);
            const allItems = [...groups.values()].flat();
            const gridCols =
                columns === "2"
                    ? "sm:grid-cols-2"
                    : columns === "4"
                      ? "sm:grid-cols-2 lg:grid-cols-4"
                      : "sm:grid-cols-2 lg:grid-cols-3";

            return (
                <section id="menu" className={sectionPadding(size)}>
                    <div className="mx-auto max-w-6xl">
                        <h2
                            className="text-3xl font-normal tracking-tight"
                            style={{
                                fontFamily: "var(--site-font-display)",
                            }}
                        >
                            {title}
                        </h2>
                        {subtitle ? (
                            <p className="mt-2 text-sm opacity-70">
                                {subtitle}
                            </p>
                        ) : null}

                        {layout === "editorial" && (
                            <div className="mt-12 space-y-16">
                                {[...groups.entries()].map(
                                    ([category, rows], catIndex) => (
                                        <div
                                            key={category}
                                            className="border-t border-black/10 pt-8"
                                        >
                                            <div className="mb-8 flex flex-col items-center text-center">
                                                <p className="text-[11px] font-normal uppercase tracking-[0.25em] opacity-50">
                                                    {`Course ${String(catIndex + 1).padStart(2, "0")}`}
                                                </p>
                                                <h3
                                                    className="mt-2 text-2xl font-normal tracking-tight"
                                                    style={{
                                                        fontFamily:
                                                            "var(--site-font-display)",
                                                    }}
                                                >
                                                    {category}
                                                </h3>
                                            </div>
                                            <div className="mx-auto max-w-3xl divide-y divide-black/10">
                                                {rows.map(item => (
                                                    <div
                                                        key={item.id}
                                                        className="py-6 transition-colors"
                                                    >
                                                        <div className="flex items-baseline justify-between gap-6">
                                                            <h4
                                                                className="text-lg font-normal tracking-tight sm:text-xl"
                                                                style={{
                                                                    fontFamily:
                                                                        "var(--site-font-display)",
                                                                }}
                                                            >
                                                                {item.name}
                                                            </h4>
                                                            <div className="h-px flex-1 border-b border-dotted border-black/20" />
                                                            <span className="shrink-0 text-sm font-normal tracking-wider opacity-80">
                                                                {formatEtb(
                                                                    item.price,
                                                                    item.currencyCode,
                                                                )}
                                                            </span>
                                                        </div>
                                                        {item.description ? (
                                                            <p className="mt-2 text-sm font-normal italic leading-relaxed opacity-70">
                                                                {
                                                                    item.description
                                                                }
                                                            </p>
                                                        ) : null}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ),
                                )}
                                <div className="border-t border-black/10 pt-8 text-center">
                                    <p className="text-xs font-normal italic tracking-wide opacity-60">
                                        Optional Sommelier Wine Pairing
                                        available · Tasting progression takes
                                        approximately 2.5 hours
                                    </p>
                                </div>
                            </div>
                        )}

                        {layout === "featured" && allItems[0] ? (
                            <div className="mt-8 grid gap-4 lg:grid-cols-[1.2fr_1fr]">
                                <article className="overflow-hidden rounded-2xl border border-black/10">
                                    {showImages &&
                                    resolveImage(allItems[0].imageUrl) ? (
                                        <img
                                            src={resolveImage(
                                                allItems[0].imageUrl,
                                            )}
                                            alt={allItems[0].name}
                                            className="aspect-[16/10] w-full object-cover"
                                        />
                                    ) : null}
                                    <div className="p-5">
                                        <p className="text-xs font-normal uppercase tracking-[0.18em] opacity-50">
                                            Featured
                                        </p>
                                        <div className="mt-2 flex items-start justify-between gap-3">
                                            <h3 className="text-xl font-normal">
                                                {allItems[0].name}
                                            </h3>
                                            <MenuItemPrice
                                                item={allItems[0]}
                                                color={ctx.theme.primaryColor}
                                            />
                                        </div>
                                        {allItems[0].description ? (
                                            <p className="mt-2 text-sm font-normal opacity-70">
                                                {allItems[0].description}
                                            </p>
                                        ) : null}
                                    </div>
                                </article>
                                <ul className="space-y-3">
                                    {allItems.slice(1, 6).map(item => (
                                        <li
                                            key={item.id}
                                            className="flex items-center justify-between gap-3 rounded-2xl border border-black/10 px-4 py-3"
                                        >
                                            <span className="font-normal">
                                                {item.name}
                                            </span>
                                            <MenuItemPrice
                                                item={item}
                                                color={ctx.theme.primaryColor}
                                            />
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        ) : null}

                        {layout === "compact" ? (
                            <div className="mt-8 flex flex-wrap gap-2">
                                {allItems.map(item => (
                                    <div
                                        key={item.id}
                                        className="inline-flex items-center gap-2 rounded-full border border-black/10 px-3 py-2 text-sm"
                                    >
                                        <span className="font-normal">
                                            {item.name}
                                        </span>
                                        <span
                                            className="font-normal"
                                            style={{
                                                color: ctx.theme.primaryColor,
                                            }}
                                        >
                                            {formatEtb(
                                                item.price,
                                                item.currencyCode,
                                            )}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        ) : null}

                        {layout === "magazine" ? (
                            <div className="mt-8 grid gap-6 md:grid-cols-2">
                                {allItems.map(item => {
                                    const img = showImages
                                        ? resolveImage(item.imageUrl)
                                        : "";
                                    return (
                                        <article
                                            key={item.id}
                                            className="grid gap-4 sm:grid-cols-[140px_1fr]"
                                        >
                                            {img ? (
                                                <img
                                                    src={img}
                                                    alt={item.name}
                                                    className="aspect-square w-full rounded-2xl object-cover"
                                                />
                                            ) : (
                                                <div className="aspect-square rounded-2xl bg-black/5" />
                                            )}
                                            <div>
                                                <div className="flex items-start justify-between gap-3">
                                                    <h3 className="font-normal">
                                                        {item.name}
                                                    </h3>
                                                    <MenuItemPrice
                                                        item={item}
                                                        color={
                                                            ctx.theme
                                                                .primaryColor
                                                        }
                                                    />
                                                </div>
                                                {item.description ? (
                                                    <p className="mt-2 text-sm font-normal opacity-70">
                                                        {item.description}
                                                    </p>
                                                ) : null}
                                                <p className="mt-2 text-xs font-normal uppercase tracking-[0.16em] opacity-50">
                                                    {item.categoryName}
                                                </p>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        ) : null}

                        {(layout === "cards" || layout === "list") && (
                            <div className="mt-8 space-y-10">
                                {[...groups.entries()].map(
                                    ([category, rows]) => (
                                        <div key={category}>
                                            <h3 className="mb-4 text-xs font-normal uppercase tracking-[0.2em] opacity-60">
                                                {category}
                                            </h3>
                                            {layout === "cards" ? (
                                                <ul
                                                    className={`grid gap-4 ${gridCols}`}
                                                >
                                                    {rows.map(item => {
                                                        const img = showImages
                                                            ? resolveImage(
                                                                  item.imageUrl,
                                                              )
                                                            : "";
                                                        return (
                                                            <li
                                                                key={item.id}
                                                                className="overflow-hidden rounded-2xl border border-black/10 bg-white/40"
                                                            >
                                                                {img ? (
                                                                    <img
                                                                        src={
                                                                            img
                                                                        }
                                                                        alt={
                                                                            item.name
                                                                        }
                                                                        className="aspect-[4/3] w-full object-cover"
                                                                    />
                                                                ) : null}
                                                                <div className="p-4">
                                                                    <div className="flex items-start justify-between gap-3">
                                                                        <p className="font-normal">
                                                                            {
                                                                                item.name
                                                                            }
                                                                        </p>
                                                                        <MenuItemPrice
                                                                            item={
                                                                                item
                                                                            }
                                                                            color={
                                                                                ctx
                                                                                    .theme
                                                                                    .primaryColor
                                                                            }
                                                                        />
                                                                    </div>
                                                                    {item.description ? (
                                                                        <p className="mt-1 text-sm font-normal opacity-65">
                                                                            {
                                                                                item.description
                                                                            }
                                                                        </p>
                                                                    ) : null}
                                                                </div>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            ) : (
                                                <ul className="space-y-3">
                                                    {rows.map(item => {
                                                        const img = showImages
                                                            ? resolveImage(
                                                                  item.imageUrl,
                                                              )
                                                            : "";
                                                        return (
                                                            <li
                                                                key={item.id}
                                                                className="flex items-start gap-4 border-b border-black/10 pb-3"
                                                            >
                                                                {img ? (
                                                                    <img
                                                                        src={
                                                                            img
                                                                        }
                                                                        alt={
                                                                            item.name
                                                                        }
                                                                        className={`${menuImageClass(imageSize)} shrink-0 rounded-xl object-cover`}
                                                                    />
                                                                ) : null}
                                                                <div className="min-w-0 flex-1">
                                                                    <div className="flex items-start justify-between gap-4">
                                                                        <p className="font-normal">
                                                                            {
                                                                                item.name
                                                                            }
                                                                        </p>
                                                                        <MenuItemPrice
                                                                            item={
                                                                                item
                                                                            }
                                                                            color={
                                                                                ctx
                                                                                    .theme
                                                                                    .primaryColor
                                                                            }
                                                                        />
                                                                    </div>
                                                                    {item.description ? (
                                                                        <p className="mt-1 text-sm font-normal opacity-65">
                                                                            {
                                                                                item.description
                                                                            }
                                                                        </p>
                                                                    ) : null}
                                                                </div>
                                                            </li>
                                                        );
                                                    })}
                                                </ul>
                                            )}
                                        </div>
                                    ),
                                )}
                            </div>
                        )}

                        {groups.size === 0 ? (
                            <p className="mt-8 text-sm opacity-60">
                                Menu items will appear here after you add them
                                in the catalog.
                            </p>
                        ) : null}
                    </div>
                </section>
            );
        },
    },
};
