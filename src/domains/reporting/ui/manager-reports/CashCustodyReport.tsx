"use client";

import type { ManagerReportsData } from "@/context/services/managerReportsApi";
import { ButcheryCashHandoverPanel } from "@/domains/butchery/ui/ButcheryCashHandoverPanel";
import { CashByWaiterChart } from "@/domains/reporting/ui/ManagerReportCharts";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { ReportStatGrid, type TReports } from "./ReportStatGrid";

export function CashCustodyReport({
    data,
    t,
    from,
    to,
}: {
    data: NonNullable<ManagerReportsData["cash"]>;
    t: TReports;
    from?: string;
    to?: string;
}) {
    return (
        <>
            <ReportStatGrid
                items={[
                    {
                        label: t("cash.cardDropped"),
                        value: formatEtb(Number(data.cashDropped)),
                        hint: t("cash.drops", { count: data.dropCount }),
                        accent: true,
                    },
                    {
                        label: t("cash.cardReceived"),
                        value: formatEtb(Number(data.cashReceived)),
                    },
                    {
                        label: t("cash.cardUndropped"),
                        value: formatEtb(Number(data.undroppedCashTotal)),
                    },
                    {
                        label: t("cash.cardVariance"),
                        value: formatEtb(Number(data.varianceTotal)),
                        hint:
                            Number(data.pendingDropAmount) > 0
                                ? t("cash.pending", {
                                      amount: formatEtb(
                                          Number(data.pendingDropAmount),
                                      ),
                                  })
                                : undefined,
                    },
                ]}
            />
            <CashByWaiterChart
                rows={data.byWaiter}
                title={t("charts.cashByWaiter")}
                subtitle={t("charts.cashByWaiterDesc")}
                empty={t("empty")}
                labels={{
                    dropped: t("cash.cardDropped"),
                    undropped: t("cash.cardUndropped"),
                }}
            />
            <section className="overflow-hidden rounded-2xl border border-hairline bg-card">
                <div className="border-b border-hairline px-4 py-3">
                    <h3 className="text-[13px] font-medium">
                        {t("cash.byWaiter")}
                    </h3>
                </div>
                {data.byWaiter.length === 0 ? (
                    <p className="px-4 py-10 text-center text-[13px] text-slate-gray">
                        {t("empty")}
                    </p>
                ) : (
                    <div className="divide-y divide-hairline">
                        {data.byWaiter.map(row => (
                            <div
                                key={row.waiterMembershipId}
                                className="flex items-center justify-between gap-3 px-4 py-3 text-[13px]"
                            >
                                <div>
                                    <p className="font-medium">
                                        {row.waiterName}
                                    </p>
                                    <p className="text-[11px] text-slate-gray">
                                        {t("cash.collected")}{" "}
                                        {formatEtb(Number(row.collected))}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="font-semibold tabular-nums">
                                        {formatEtb(Number(row.dropped))}
                                    </p>
                                    <p
                                        className={cn(
                                            "text-[11px]",
                                            Number(row.undropped) > 0
                                                ? "text-amber-700"
                                                : "text-slate-gray",
                                        )}
                                    >
                                        {t("cash.undropped")}{" "}
                                        {formatEtb(Number(row.undropped))}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </section>
            <ButcheryCashHandoverPanel
                from={from}
                to={to}
                allowSubmit={false}
                hideWhenDisabled
            />
        </>
    );
}
