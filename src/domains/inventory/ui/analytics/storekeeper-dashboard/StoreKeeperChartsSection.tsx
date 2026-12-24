"use client";

import { useTranslations } from "next-intl";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    Legend,
    Pie,
    PieChart,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { formatQty } from "@/lib/money";
import { cn } from "@/lib/utils";
import { HEALTH_COLORS, type MovementRow } from "./storeKeeperTypes";

export function StoreKeeperChartsSection({
    isMainWarehouseStorekeeper,
    analyticsLoading,
    periodReceived,
    periodUsedOrSent,
    periodWaste,
    movementChartData,
    hasMovement,
    health,
    healthChartData,
    healthBalancesLoading,
}: {
    isMainWarehouseStorekeeper: boolean;
    analyticsLoading: boolean;
    periodReceived: number | undefined;
    periodUsedOrSent: number | undefined;
    periodWaste: number;
    movementChartData: MovementRow[];
    hasMovement: boolean;
    health: { ok: number; low: number; out: number; total: number };
    healthChartData: { key: string; name: string; value: number }[];
    healthBalancesLoading: boolean;
}) {
    const t = useTranslations("inventory");

    return (
        <>
            {/* Secondary qty KPIs from analytics */}
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <div className="rounded-2xl border border-hairline bg-card px-4 py-3 shadow-2xs">
                    <p className="text-[11px] font-medium text-slate-gray">
                        {isMainWarehouseStorekeeper
                            ? t("storeDashReceivedPeriod")
                            : t("storeDashIncomingPeriod")}
                    </p>
                    <p className="mt-1 text-[18px] font-bold tabular-nums text-foreground">
                        {analyticsLoading
                            ? "—"
                            : formatQty(periodReceived ?? 0)}
                    </p>
                </div>
                <div className="rounded-2xl border border-hairline bg-card px-4 py-3 shadow-2xs">
                    <p className="text-[11px] font-medium text-slate-gray">
                        {isMainWarehouseStorekeeper
                            ? t("storeDashSentPeriod")
                            : t("storeDashUsedPeriod")}
                    </p>
                    <p className="mt-1 text-[18px] font-bold tabular-nums text-foreground">
                        {analyticsLoading
                            ? "—"
                            : formatQty(periodUsedOrSent ?? 0)}
                    </p>
                </div>
                <div className="rounded-2xl border border-hairline bg-card px-4 py-3 shadow-2xs">
                    <p className="text-[11px] font-medium text-slate-gray">
                        {t("analyticsWaste")}
                    </p>
                    <p className="mt-1 text-[18px] font-bold tabular-nums text-foreground">
                        {analyticsLoading ? "—" : formatQty(periodWaste)}
                    </p>
                </div>
                <div className="rounded-2xl border border-hairline bg-card px-4 py-3 shadow-2xs">
                    <p className="text-[11px] font-medium text-slate-gray">
                        {t("storeDashHealthOut")}
                    </p>
                    <p
                        className={cn(
                            "mt-1 text-[18px] font-bold tabular-nums",
                            health.out > 0
                                ? "text-rose-600 dark:text-rose-400"
                                : "text-foreground",
                        )}
                    >
                        {health.out}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
                <section className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs sm:p-5 md:col-span-7 lg:col-span-8">
                    <div className="mb-4">
                        <h3 className="text-[15px] font-semibold text-foreground">
                            {t("storeDashMovementTitle")}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-slate-gray">
                            {t("storeDashMovementHint")}
                        </p>
                    </div>
                    <div className="h-[280px] w-full">
                        {analyticsLoading ? (
                            <div className="flex h-full items-center justify-center">
                                <RestorchSpinner className="size-5" />
                            </div>
                        ) : !hasMovement ? (
                            <div className="flex h-full items-center justify-center text-[13px] text-slate-gray">
                                {t("storeDashChartEmpty")}
                            </div>
                        ) : (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart
                                    data={movementChartData}
                                    margin={{
                                        top: 8,
                                        right: 8,
                                        left: -8,
                                        bottom: 0,
                                    }}
                                >
                                    <CartesianGrid
                                        strokeDasharray="3 3"
                                        vertical={false}
                                        stroke="hsl(var(--border))"
                                        opacity={0.6}
                                    />
                                    <XAxis
                                        dataKey="label"
                                        tickLine={false}
                                        axisLine={false}
                                        tick={{
                                            fill: "currentColor",
                                            fontSize: 11,
                                            opacity: 0.55,
                                        }}
                                    />
                                    <YAxis
                                        tickLine={false}
                                        axisLine={false}
                                        tick={{
                                            fill: "currentColor",
                                            fontSize: 11,
                                            opacity: 0.55,
                                        }}
                                        tickFormatter={v =>
                                            Number(v) >= 1000
                                                ? `${Math.round(Number(v) / 1000)}k`
                                                : String(v)
                                        }
                                    />
                                    <Tooltip
                                        formatter={value =>
                                            formatQty(Number(value ?? 0))
                                        }
                                        contentStyle={{
                                            backgroundColor: "hsl(var(--card))",
                                            borderRadius: "12px",
                                            border: "1px solid hsl(var(--border))",
                                            fontSize: "12px",
                                        }}
                                    />
                                    <Legend
                                        wrapperStyle={{
                                            fontSize: 12,
                                            paddingTop: 8,
                                        }}
                                    />
                                    {isMainWarehouseStorekeeper ? (
                                        <>
                                            <Bar
                                                dataKey="received"
                                                name={t("analyticsReceived")}
                                                fill="#0d9488"
                                                radius={[4, 4, 0, 0]}
                                                maxBarSize={28}
                                            />
                                            <Bar
                                                dataKey="sent"
                                                name={t("storeDashSentPeriod")}
                                                fill="#0284c7"
                                                radius={[4, 4, 0, 0]}
                                                maxBarSize={28}
                                            />
                                        </>
                                    ) : (
                                        <>
                                            <Bar
                                                dataKey="received"
                                                name={t("analyticsReceived")}
                                                fill="#0d9488"
                                                radius={[4, 4, 0, 0]}
                                                maxBarSize={22}
                                            />
                                            <Bar
                                                dataKey="used"
                                                name={t("analyticsUsed")}
                                                fill="#e85d04"
                                                radius={[4, 4, 0, 0]}
                                                maxBarSize={22}
                                            />
                                            <Bar
                                                dataKey="waste"
                                                name={t("analyticsWaste")}
                                                fill="#e11d48"
                                                radius={[4, 4, 0, 0]}
                                                maxBarSize={22}
                                            />
                                        </>
                                    )}
                                </BarChart>
                            </ResponsiveContainer>
                        )}
                    </div>
                </section>

                <section className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs sm:p-5 md:col-span-5 lg:col-span-4">
                    <div className="mb-2">
                        <h3 className="text-[15px] font-semibold text-foreground">
                            {t("storeDashHealthTitle")}
                        </h3>
                        <p className="mt-0.5 text-[12px] text-slate-gray">
                            {t("storeDashHealthHint")}
                        </p>
                    </div>
                    <div className="relative mx-auto h-[200px] w-full max-w-[220px]">
                        {healthBalancesLoading ? (
                            <div className="flex h-full items-center justify-center">
                                <RestorchSpinner className="size-5" />
                            </div>
                        ) : health.total === 0 ? (
                            <div className="flex h-full items-center justify-center text-[13px] text-slate-gray">
                                {t("emptyStock")}
                            </div>
                        ) : (
                            <>
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={healthChartData}
                                            dataKey="value"
                                            nameKey="name"
                                            innerRadius={58}
                                            outerRadius={78}
                                            paddingAngle={3}
                                            strokeWidth={0}
                                        >
                                            {healthChartData.map(entry => (
                                                <Cell
                                                    key={entry.key}
                                                    fill={
                                                        HEALTH_COLORS[
                                                            entry.key as keyof typeof HEALTH_COLORS
                                                        ]
                                                    }
                                                />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            formatter={value =>
                                                String(value ?? "")
                                            }
                                            contentStyle={{
                                                backgroundColor:
                                                    "hsl(var(--card))",
                                                borderRadius: "12px",
                                                border: "1px solid hsl(var(--border))",
                                                fontSize: "12px",
                                            }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                                    <span className="text-[22px] font-bold tabular-nums text-foreground">
                                        {health.total}
                                    </span>
                                    <span className="text-[11px] text-slate-gray">
                                        {t("moneySkuCount")}
                                    </span>
                                </div>
                            </>
                        )}
                    </div>
                    <div className="mt-2 flex flex-wrap justify-center gap-3 text-[12px]">
                        <span className="inline-flex items-center gap-1.5 text-slate-gray">
                            <span
                                className="size-2 rounded-full"
                                style={{
                                    backgroundColor: HEALTH_COLORS.ok,
                                }}
                            />
                            {t("storeDashHealthOk")} · {health.ok}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-slate-gray">
                            <span
                                className="size-2 rounded-full"
                                style={{
                                    backgroundColor: HEALTH_COLORS.low,
                                }}
                            />
                            {t("storeDashHealthLow")} · {health.low}
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-slate-gray">
                            <span
                                className="size-2 rounded-full"
                                style={{
                                    backgroundColor: HEALTH_COLORS.out,
                                }}
                            />
                            {t("storeDashHealthOut")} · {health.out}
                        </span>
                    </div>
                </section>
            </div>
        </>
    );
}
