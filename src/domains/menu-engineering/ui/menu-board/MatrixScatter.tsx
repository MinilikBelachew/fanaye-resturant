"use client";

import { useMemo, useState } from "react";
import { ChefHat } from "lucide-react";
import { useTranslations } from "next-intl";
import type { MenuEngineeringResponse } from "@/context/services/menuEngineeringApi";
import {
    QUADRANT_STYLES,
    formatMoney,
    formatPercent,
    resolveDishImage,
} from "./menuBoardUtils";

const MATRIX_W = 760;
const MATRIX_H = 430;
const PAD = { left: 56, right: 28, top: 32, bottom: 44 };
const INNER_W = MATRIX_W - PAD.left - PAD.right;
const INNER_H = MATRIX_H - PAD.top - PAD.bottom;

export function MatrixScatter({
    data,
    onSelect,
    currency,
}: {
    data: MenuEngineeringResponse;
    onSelect: (id: string) => void;
    currency: string;
}) {
    const t = useTranslations("menuEngineering");
    const [hoveredId, setHoveredId] = useState<string | null>(null);

    const plotted = useMemo(() => {
        return data.items.filter(
            item =>
                item.costComplete &&
                item.contributionMargin != null &&
                item.quantitySold > 0,
        );
    }, [data.items]);

    const hoveredItem = useMemo(() => {
        if (!hoveredId) return null;
        return plotted.find(i => i.menuItemId === hoveredId) ?? null;
    }, [hoveredId, plotted]);

    if (plotted.length === 0) {
        return (
            <div className="flex h-[280px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/70 bg-card/20 text-center">
                <ChefHat className="size-6 text-muted-foreground/40" />
                <p className="text-xs font-medium text-foreground">
                    {t("matrix.emptyTitle")}
                </p>
                <p className="max-w-sm text-[11px] text-muted-foreground">
                    {t("matrix.emptyDesc")}
                </p>
            </div>
        );
    }

    const maxMix = Math.max(...plotted.map(i => i.menuMixPercent));
    const xMax = Math.max(maxMix, data.meta.expectedPopularityPercent * 1.6, 1);

    const margins = plotted.map(i => i.contributionMargin as number);
    const rawMin = Math.min(0, ...margins);
    const rawMax = Math.max(...margins, data.meta.averageContributionMargin);
    const span = rawMax - rawMin || 1;
    const yMin = rawMin - span * 0.08;
    const yMax = rawMax + span * 0.08;

    const maxContribution = Math.max(
        1,
        ...plotted.map(i => Math.abs(i.totalContribution ?? 0)),
    );

    const xScale = (v: number) => PAD.left + (v / xMax) * INNER_W;
    const yScale = (v: number) =>
        PAD.top + INNER_H - ((v - yMin) / (yMax - yMin)) * INNER_H;

    const avgY = yScale(data.meta.averageContributionMargin);
    const popX = xScale(data.meta.expectedPopularityPercent);

    const yTicks = 4;
    const ticks = Array.from(
        { length: yTicks + 1 },
        (_, index) => yMin + ((yMax - yMin) * index) / yTicks,
    );

    return (
        <div className="relative rounded-xl border border-border/60 bg-card/30 p-3.5">
            {/* Header / Subtitle */}
            <div className="flex items-center justify-between pb-2 px-1 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">
                        {t("matrix.title")}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                        {t("matrix.hint")}
                    </span>
                </div>
                <div className="flex items-center gap-3 text-[10px]">
                    <span className="flex items-center gap-1">
                        <span className="size-2 rounded-full bg-amber-500" />{" "}
                        {t("quadrants.STAR.short")}
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="size-2 rounded-full bg-sky-500" />{" "}
                        {t("quadrants.PLOWHORSE.short")}
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="size-2 rounded-full bg-violet-500" />{" "}
                        {t("quadrants.PUZZLE.short")}
                    </span>
                    <span className="flex items-center gap-1">
                        <span className="size-2 rounded-full bg-rose-500" />{" "}
                        {t("quadrants.DOG.short")}
                    </span>
                </div>
            </div>

            <div className="relative">
                <svg
                    viewBox={`0 0 ${MATRIX_W} ${MATRIX_H}`}
                    className="h-auto w-full select-none"
                    role="img"
                    aria-label={t("matrix.aria")}
                >
                    <defs>
                        {plotted.map(item => {
                            const img = resolveDishImage(item);
                            if (!img) return null;
                            const radius =
                                8 +
                                18 *
                                    Math.sqrt(
                                        Math.abs(item.totalContribution ?? 0) /
                                            maxContribution,
                                    );
                            const cx = xScale(item.menuMixPercent);
                            const cy = yScale(
                                item.contributionMargin as number,
                            );
                            return (
                                <clipPath
                                    key={`clip-${item.menuItemId}`}
                                    id={`clip-${item.menuItemId}`}
                                >
                                    <circle cx={cx} cy={cy} r={radius} />
                                </clipPath>
                            );
                        })}
                    </defs>

                    {/* Quadrant tints */}
                    <rect
                        x={PAD.left}
                        y={PAD.top}
                        width={Math.max(0, popX - PAD.left)}
                        height={Math.max(0, avgY - PAD.top)}
                        fill={QUADRANT_STYLES.PUZZLE.hex}
                        opacity={0.03}
                    />
                    <rect
                        x={popX}
                        y={PAD.top}
                        width={Math.max(0, PAD.left + INNER_W - popX)}
                        height={Math.max(0, avgY - PAD.top)}
                        fill={QUADRANT_STYLES.STAR.hex}
                        opacity={0.04}
                    />
                    <rect
                        x={PAD.left}
                        y={avgY}
                        width={Math.max(0, popX - PAD.left)}
                        height={Math.max(0, PAD.top + INNER_H - avgY)}
                        fill={QUADRANT_STYLES.DOG.hex}
                        opacity={0.03}
                    />
                    <rect
                        x={popX}
                        y={avgY}
                        width={Math.max(0, PAD.left + INNER_W - popX)}
                        height={Math.max(0, PAD.top + INNER_H - avgY)}
                        fill={QUADRANT_STYLES.PLOWHORSE.hex}
                        opacity={0.035}
                    />

                    {/* Axis frame */}
                    <rect
                        x={PAD.left}
                        y={PAD.top}
                        width={INNER_W}
                        height={INNER_H}
                        fill="none"
                        stroke="currentColor"
                        className="stroke-border/40"
                        strokeWidth={0.75}
                    />

                    {/* Y ticks & grid */}
                    {ticks.map((tick, index) => (
                        <g key={index}>
                            <line
                                x1={PAD.left}
                                x2={PAD.left + INNER_W}
                                y1={yScale(tick)}
                                y2={yScale(tick)}
                                stroke="currentColor"
                                className="stroke-border/25"
                                strokeDasharray="2 4"
                                strokeWidth={0.75}
                            />
                            <text
                                x={PAD.left - 6}
                                y={yScale(tick) + 3}
                                textAnchor="end"
                                className="fill-muted-foreground text-[9px] font-mono"
                            >
                                {tick.toFixed(0)}
                            </text>
                        </g>
                    ))}

                    {/* Threshold dividers */}
                    <line
                        x1={popX}
                        x2={popX}
                        y1={PAD.top}
                        y2={PAD.top + INNER_H}
                        stroke="currentColor"
                        className="stroke-border/70"
                        strokeDasharray="4 3"
                        strokeWidth={1}
                    />
                    <line
                        x1={PAD.left}
                        x2={PAD.left + INNER_W}
                        y1={avgY}
                        y2={avgY}
                        stroke="currentColor"
                        className="stroke-border/70"
                        strokeDasharray="4 3"
                        strokeWidth={1}
                    />

                    {/* Threshold labels */}
                    <text
                        x={popX + 4}
                        y={PAD.top + 10}
                        className="fill-muted-foreground text-[9px]"
                    >
                        {t("matrix.fairShare", {
                            percent:
                                data.meta.expectedPopularityPercent.toFixed(1),
                        })}
                    </text>
                    <text
                        x={PAD.left + 6}
                        y={avgY - 4}
                        className="fill-muted-foreground text-[9px]"
                    >
                        {t("matrix.avgMargin", {
                            amount: formatMoney(
                                data.meta.averageContributionMargin,
                                currency,
                            ),
                        })}
                    </text>

                    {/* Quadrant corner labels */}
                    <text
                        x={PAD.left + INNER_W - 8}
                        y={PAD.top + 14}
                        textAnchor="end"
                        className="fill-amber-600/90 dark:fill-amber-400/90 text-[10px] font-medium"
                    >
                        {QUADRANT_STYLES.STAR.emoji} {t("quadrants.STAR.short")}
                    </text>
                    <text
                        x={PAD.left + INNER_W - 8}
                        y={PAD.top + INNER_H - 8}
                        textAnchor="end"
                        className="fill-sky-600/90 dark:fill-sky-400/90 text-[10px] font-medium"
                    >
                        {QUADRANT_STYLES.PLOWHORSE.emoji}{" "}
                        {t("quadrants.PLOWHORSE.short")}
                    </text>
                    <text
                        x={PAD.left + 8}
                        y={PAD.top + 14}
                        className="fill-violet-600/90 dark:fill-violet-400/90 text-[10px] font-medium"
                    >
                        {QUADRANT_STYLES.PUZZLE.emoji}{" "}
                        {t("quadrants.PUZZLE.short")}
                    </text>
                    <text
                        x={PAD.left + 8}
                        y={PAD.top + INNER_H - 8}
                        className="fill-rose-600/90 dark:fill-rose-400/90 text-[10px] font-medium"
                    >
                        {QUADRANT_STYLES.DOG.emoji} {t("quadrants.DOG.short")}
                    </text>

                    {/* Axis titles */}
                    <text
                        x={PAD.left + INNER_W / 2}
                        y={MATRIX_H - 12}
                        textAnchor="middle"
                        className="fill-muted-foreground text-[10px]"
                    >
                        {t("matrix.xAxis")}
                    </text>
                    <text
                        x={14}
                        y={PAD.top + INNER_H / 2}
                        textAnchor="middle"
                        transform={`rotate(-90 14 ${PAD.top + INNER_H / 2})`}
                        className="fill-muted-foreground text-[10px]"
                    >
                        {t("matrix.yAxis")}
                    </text>

                    {/* Bubbles with Food Image inside */}
                    {plotted.map(item => {
                        const cx = xScale(item.menuMixPercent);
                        const cy = yScale(item.contributionMargin as number);
                        const radius =
                            8 +
                            18 *
                                Math.sqrt(
                                    Math.abs(item.totalContribution ?? 0) /
                                        maxContribution,
                                );
                        const meta = QUADRANT_STYLES[item.quadrant];
                        const img = resolveDishImage(item);
                        const isHovered = hoveredId === item.menuItemId;

                        return (
                            <g
                                key={item.menuItemId}
                                className="cursor-pointer transition-all duration-150"
                                onClick={() => onSelect(item.menuItemId)}
                                onMouseEnter={() =>
                                    setHoveredId(item.menuItemId)
                                }
                                onMouseLeave={() => setHoveredId(null)}
                            >
                                <circle
                                    cx={cx}
                                    cy={cy}
                                    r={radius}
                                    fill={meta.hex}
                                    fillOpacity={img ? 0.15 : 0.4}
                                />

                                {img ? (
                                    <image
                                        href={img}
                                        x={cx - radius}
                                        y={cy - radius}
                                        width={radius * 2}
                                        height={radius * 2}
                                        clipPath={`url(#clip-${item.menuItemId})`}
                                        preserveAspectRatio="xMidYMid slice"
                                        className="transition-opacity hover:opacity-90"
                                    />
                                ) : (
                                    <text
                                        x={cx}
                                        y={cy + 3}
                                        textAnchor="middle"
                                        className="fill-foreground text-[9px] font-mono font-medium pointer-events-none"
                                    >
                                        {item.name.slice(0, 2).toUpperCase()}
                                    </text>
                                )}

                                <circle
                                    cx={cx}
                                    cy={cy}
                                    r={radius}
                                    fill="none"
                                    stroke={meta.hex}
                                    strokeWidth={isHovered ? 2.5 : 1.5}
                                    className="transition-all"
                                />

                                {isHovered ? (
                                    <g pointerEvents="none">
                                        <rect
                                            x={cx - 40}
                                            y={cy - radius - 18}
                                            width={80}
                                            height={16}
                                            rx={4}
                                            fill="currentColor"
                                            className="fill-background/95 stroke-border"
                                            strokeWidth={0.5}
                                        />
                                        <text
                                            x={cx}
                                            y={cy - radius - 7}
                                            textAnchor="middle"
                                            className="fill-foreground text-[8px] font-medium"
                                        >
                                            {item.name.length > 14
                                                ? `${item.name.slice(0, 13)}…`
                                                : item.name}
                                        </text>
                                    </g>
                                ) : null}
                            </g>
                        );
                    })}
                </svg>

                {/* Floating summary card when hovering a dish */}
                {hoveredItem ? (
                    <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-2.5 rounded-lg border border-border/80 bg-background/95 px-3 py-2 text-xs">
                        {resolveDishImage(hoveredItem) ? (
                            <img
                                src={resolveDishImage(hoveredItem)}
                                alt={hoveredItem.name}
                                className="size-8 rounded-md object-cover border border-border/40"
                            />
                        ) : null}
                        <div>
                            <p className="font-medium text-foreground leading-tight">
                                {hoveredItem.name}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                                {t("matrix.hoverMeta", {
                                    sold: hoveredItem.quantitySold,
                                    mix: formatPercent(
                                        hoveredItem.menuMixPercent,
                                    ),
                                    margin: formatMoney(
                                        hoveredItem.contributionMargin,
                                        currency,
                                    ),
                                })}
                            </p>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
