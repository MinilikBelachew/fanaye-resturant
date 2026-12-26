"use client";

import { CalendarDays } from "lucide-react";
import { useTranslations } from "next-intl";
import CalendarDateFilter from "@/components/custom/molecules/CalendarDateFilter";
import { Badge } from "@/components/ui/badge";
import type { DailyClosePreview } from "@/domains/reporting/domain/dailyCloseApi";
import FinancialAudit from "@/domains/reporting/ui/FinancialAudit";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";
import { closeStatusLabel } from "./dailyCloseHelpers";

type DailyCloseSummarySectionProps = {
    isCashier: boolean;
    today: string;
    yesterday: string;
    selectedDate: string;
    onSelectDate: (date: string) => void;
    datePickerOpen: boolean;
    onToggleDatePicker: () => void;
    onCloseDatePicker: () => void;
    businessDate: string;
    isCustomDate: boolean;
    status: string;
    isFetching: boolean;
    closeId: string | null;
    creating: boolean;
    refreshing: boolean;
    onCreate: () => void;
    onRefresh: () => void;
    preview: DailyClosePreview;
    openTables: number;
    undropped: number;
    pendingTransfer: number;
};

export function DailyCloseSummarySection({
    isCashier,
    today,
    yesterday,
    selectedDate,
    onSelectDate,
    datePickerOpen,
    onToggleDatePicker,
    onCloseDatePicker,
    businessDate,
    isCustomDate,
    status,
    isFetching,
    closeId,
    creating,
    refreshing,
    onCreate,
    onRefresh,
    preview,
    openTables,
    undropped,
    pendingTransfer,
}: DailyCloseSummarySectionProps) {
    const t = useTranslations("managerDailyClose");
    const summary = preview.summary;

    return (
        <>
            <div className="relative z-[40] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                    {isCashier ? (
                        <p className="text-[12px] font-medium text-foreground">
                            {t("todayOnly")}
                        </p>
                    ) : (
                        <>
                            <div className="inline-flex rounded-full border border-hairline bg-card p-0.5">
                                {(
                                    [
                                        { id: today, label: t("today") },
                                        {
                                            id: yesterday,
                                            label: t("yesterday"),
                                        },
                                    ] as const
                                ).map(chip => (
                                    <button
                                        key={chip.id}
                                        type="button"
                                        onClick={() => {
                                            onSelectDate(chip.id);
                                            onCloseDatePicker();
                                        }}
                                        className={cn(
                                            "h-6 rounded-full px-2 text-[11px] font-medium",
                                            selectedDate === chip.id
                                                ? "bg-foreground text-background"
                                                : "text-slate-gray hover:text-foreground",
                                        )}
                                    >
                                        {chip.label}
                                    </button>
                                ))}
                            </div>
                            <button
                                type="button"
                                onClick={onToggleDatePicker}
                                className={cn(
                                    "inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[11px] font-medium transition-colors",
                                    datePickerOpen || isCustomDate
                                        ? "border-brand/40 bg-brand/10 text-brand"
                                        : "border-hairline bg-card text-slate-gray hover:text-foreground",
                                )}
                            >
                                <CalendarDays className="size-3" />
                                {isCustomDate ? selectedDate : t("pickPastDay")}
                            </button>
                            {datePickerOpen ? (
                                <div className="absolute left-0 top-full mt-2 w-full min-w-[280px] sm:w-auto">
                                    <CalendarDateFilter
                                        variant="popover"
                                        selectionMode="single"
                                        from={selectedDate}
                                        to={selectedDate}
                                        applyLabel={t("applyDay")}
                                        clearLabel={t("backToToday")}
                                        onDismiss={onCloseDatePicker}
                                        onApply={({ from }) => {
                                            onSelectDate(from);
                                            onCloseDatePicker();
                                        }}
                                        onClear={() => {
                                            onSelectDate(today);
                                            onCloseDatePicker();
                                        }}
                                    />
                                </div>
                            ) : null}
                        </>
                    )}
                    <Badge
                        variant={
                            status === "LOCKED"
                                ? "success"
                                : status === "NONE"
                                  ? "outline"
                                  : "warning"
                        }
                    >
                        {closeStatusLabel(status, t)}
                    </Badge>
                    {isFetching ? (
                        <span className="text-[11px] text-slate-gray">
                            {t("loading")}
                        </span>
                    ) : null}
                </div>
                <div className="flex flex-wrap gap-1.5">
                    {!closeId ? (
                        <button
                            type="button"
                            disabled={creating}
                            onClick={onCreate}
                            className="inline-flex h-7 items-center rounded-full bg-foreground px-3 text-[11px] font-medium text-background disabled:opacity-50"
                        >
                            {creating ? t("creating") : t("createDraft")}
                        </button>
                    ) : (
                        <button
                            type="button"
                            disabled={refreshing || status === "LOCKED"}
                            onClick={onRefresh}
                            className="inline-flex h-7 items-center rounded-full border border-hairline px-3 text-[11px] font-medium disabled:opacity-50"
                        >
                            {refreshing ? t("refreshing") : t("refresh")}
                        </button>
                    )}
                </div>
            </div>

            <div className="flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-slate-gray">
                <span>
                    <strong className="text-[16px] text-foreground">
                        {preview.orderCount ?? 0}
                    </strong>{" "}
                    {t("ordersToday")}
                </span>
                <span>
                    <strong className="text-[16px] text-foreground">
                        {preview.itemCount ?? 0}
                    </strong>{" "}
                    {t("itemsToday")}
                </span>
                <span
                    className={openTables > 0 ? "text-destructive" : undefined}
                >
                    <strong className="text-[16px]">{openTables}</strong>{" "}
                    {t("openTables")}
                </span>
            </div>

            {!isCashier && (
                <FinancialAudit key={businessDate} initialDate={businessDate} />
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(
                    [
                        {
                            label: t("grossOrderValue"),
                            value: formatEtb(Number(summary.grossOrderValue)),
                        },
                        {
                            label: t("cancelledItemsValue"),
                            value: formatEtb(Number(summary.cancelledValue)),
                        },
                        {
                            label: t("kitchenTicketsValue"),
                            value: formatEtb(
                                Number(summary.kitchenTicketValue),
                            ),
                        },
                        {
                            label: t("verifiedTransfersValue"),
                            value: formatEtb(
                                Number(summary.verifiedTransferSales),
                            ),
                        },
                        {
                            label: t("netBilled"),
                            value: formatEtb(Number(summary.netBilledSales)),
                        },
                        {
                            label: t("cashSales"),
                            value: formatEtb(Number(summary.cashSales)),
                        },
                        {
                            label: t("expectedCash"),
                            value: formatEtb(
                                Number(summary.cashierExpectedCash),
                            ),
                        },
                        {
                            label: t("undroppedCash"),
                            value: formatEtb(undropped),
                            warn: undropped > 0,
                        },
                    ] as const
                ).map(card => (
                    <div
                        key={card.label}
                        className="rounded-2xl border border-hairline bg-card px-4 py-3"
                    >
                        <p className="text-[11px] font-medium text-slate-gray">
                            {card.label}
                        </p>
                        <p
                            className={cn(
                                "mt-1 text-[18px] font-semibold tracking-tight",
                                "warn" in card && card.warn
                                    ? "text-destructive"
                                    : "text-foreground",
                            )}
                        >
                            {card.value}
                        </p>
                    </div>
                ))}
            </div>

            {pendingTransfer > 0 ? (
                <p className="text-[13px] text-destructive">
                    {t("pendingTransfer")}: {formatEtb(pendingTransfer)}
                </p>
            ) : null}
        </>
    );
}
