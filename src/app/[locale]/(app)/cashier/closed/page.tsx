"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Radio, RefreshCw } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { useCashierPaymentsQuery } from "@/context/services/billingApi";
import { useAppSelector } from "@/context/hooks";
import { useRouter } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 10;

export default function CashierClosedPage() {
    const t = useTranslations("cashier");
    const tPages = useTranslations("cashierPages");
    const tCommon = useTranslations("common");
    const tBanks = useTranslations("paymentBanks");
    const router = useRouter();
    const isBakery =
        useAppSelector(state => state.identity.session?.serviceMode) ===
        "BAKERY";
    const [page, setPage] = useState(1);
    const polling = usePollingOptions("live");
    const { data, isLoading, isFetching, isError } = useCashierPaymentsQuery(
        { page, limit: PAGE_SIZE },
        polling,
    );
    const logged = useMemo(() => data?.data ?? [], [data?.data]);
    const pagination = data?.pagination;
    const totalPages = pagination?.totalPages ?? 1;
    const totalCount = pagination?.total ?? logged.length;

    useEffect(() => {
        if (page > totalPages) setPage(totalPages);
    }, [page, totalPages]);

    const pageRows = logged;

    function methodLabel(method: string, channel: string | null) {
        const key = method.toUpperCase();
        if (key === "CASH") return t("cash");
        if (channel) return paymentBankLabel(channel, undefined, tBanks);
        if (key === "TRANSFER") return t("transfer");
        return method;
    }

    return (
        <DashboardFrame>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    eyebrow={tPages("closedEyebrow")}
                    title={tPages("closedTitle")}
                    description={
                        isBakery
                            ? tPages("closedDescBakery")
                            : tPages("closedDescTables")
                    }
                    compact
                />
                <div
                    className={cn(
                        "inline-flex items-center gap-1.5 self-start rounded-full border border-hairline px-2.5 py-1 text-[11px] text-slate-gray",
                        isFetching && "opacity-80",
                    )}
                >
                    <Radio
                        className={cn(
                            "size-3",
                            isError ? "text-red-500" : "text-emerald-500",
                        )}
                    />
                    {isError ? t("offline") : t("live")}
                    {isFetching ? (
                        <RefreshCw className="size-3 animate-spin" />
                    ) : null}
                </div>
            </div>

            <div className="overflow-hidden rounded-[14px] border border-hairline bg-card">
                {isLoading ? (
                    <p className="px-4 py-6 text-[12px] text-slate-gray sm:px-5">
                        {t("loadingClosedBills")}
                    </p>
                ) : null}
                {isError ? (
                    <p className="px-4 py-6 text-[12px] text-red-600 sm:px-5">
                        {t("closedBillsError")}
                    </p>
                ) : null}
                {!isLoading && !isError && logged.length === 0 ? (
                    <p className="px-4 py-6 text-[12px] text-slate-gray sm:px-5">
                        {t("noClosedBills")}
                    </p>
                ) : null}
                {!isLoading && !isError && logged.length > 0 ? (
                    <>
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[480px] text-left text-[12px]">
                                <thead className="border-b border-hairline text-[10px] tracking-[0.08em] text-slate-gray uppercase">
                                    <tr>
                                        {isBakery ? (
                                            <th className="px-4 py-2.5 font-medium sm:px-5">
                                                {tCommon("bill")}
                                            </th>
                                        ) : (
                                            <>
                                                <th className="px-4 py-2.5 font-medium sm:px-5">
                                                    {tCommon("table")}
                                                </th>
                                                <th className="px-4 py-2.5 font-medium sm:px-5">
                                                    {tCommon("waiter")}
                                                </th>
                                            </>
                                        )}
                                        <th className="px-4 py-2.5 font-medium sm:px-5">
                                            {tCommon("total")}
                                        </th>
                                        <th className="px-4 py-2.5 font-medium sm:px-5">
                                            {tCommon("method")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pageRows.map(payment => (
                                        <tr
                                            key={payment.paymentId}
                                            role="link"
                                            tabIndex={0}
                                            onClick={() =>
                                                router.push(
                                                    `/cashier/closed/${payment.paymentId}`,
                                                )
                                            }
                                            onKeyDown={event => {
                                                if (
                                                    event.key === "Enter" ||
                                                    event.key === " "
                                                ) {
                                                    event.preventDefault();
                                                    router.push(
                                                        `/cashier/closed/${payment.paymentId}`,
                                                    );
                                                }
                                            }}
                                            className="cursor-pointer border-b border-hairline last:border-0 hover:bg-secondary/40"
                                        >
                                            {isBakery ? (
                                                <td className="px-4 py-2.5 font-medium sm:px-5">
                                                    {payment.billNumber}
                                                </td>
                                            ) : (
                                                <>
                                                    <td className="px-4 py-2.5 font-medium sm:px-5">
                                                        {
                                                            payment.tableDisplayName
                                                        }
                                                    </td>
                                                    <td className="px-4 py-2.5 text-slate-gray sm:px-5">
                                                        {payment.waiterName}
                                                    </td>
                                                </>
                                            )}
                                            <td className="px-4 py-2.5 tabular-nums sm:px-5">
                                                {formatEtb(
                                                    Number(payment.amount),
                                                )}
                                            </td>
                                            <td className="px-4 py-2.5 sm:px-5">
                                                <Badge className="rounded-full px-2 py-0 text-[10px] font-normal">
                                                    {methodLabel(
                                                        payment.method,
                                                        payment.transferChannel,
                                                    )}
                                                </Badge>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline px-4 py-2.5 text-[11px] text-slate-gray sm:px-5">
                            <span>
                                {t("pageOfTotal", {
                                    page,
                                    totalPages,
                                    count: totalCount,
                                })}
                            </span>
                            <div className="flex items-center gap-1.5">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={page <= 1}
                                    onClick={() => setPage(p => p - 1)}
                                    className="h-7 gap-1 rounded-full px-2.5 text-[11px] font-normal"
                                >
                                    <ChevronLeft className="size-3.5" />
                                    {tCommon("prev")}
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={page >= totalPages}
                                    onClick={() => setPage(p => p + 1)}
                                    className="h-7 gap-1 rounded-full px-2.5 text-[11px] font-normal"
                                >
                                    {tCommon("next")}
                                    <ChevronRight className="size-3.5" />
                                </Button>
                            </div>
                        </div>
                    </>
                ) : null}
            </div>
        </DashboardFrame>
    );
}
