"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
    Banknote,
    BedDouble,
    Building2,
    CheckCircle2,
    ConciergeBell,
    Download,
    ExternalLink,
    HandCoins,
    Wallet,
} from "lucide-react";
import {
    useConfirmRoomCashHandoverMutation,
    useCreateRoomCashHandoverMutation,
    useRoomSummaryQuery,
    type RoomSummaryReport,
} from "@/context/services/roomsApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { useAppSelector } from "@/context/hooks";
import { Link, usePathname } from "@/i18n/navigation";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Input } from "@/components/ui/input";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type RangePreset = "today" | "7d" | "30d" | "custom";

function ymdOffset(daysBack: number) {
    const d = new Date();
    d.setDate(d.getDate() - daysBack);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}

function downloadCsv(filename: string, headers: string[], rows: string[][]) {
    const escape = (val: string) => `"${String(val).replaceAll('"', '""')}"`;
    const csv = [
        headers.map(escape).join(","),
        ...rows.map(r => r.map(escape).join(",")),
    ].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
}

const KNOWN_STAGES = new Set([
    "DEPOSIT",
    "CHECK_IN",
    "PARTIAL",
    "CHECK_OUT",
    "REFUND",
]);
const KNOWN_METHODS = new Set(["CASH", "TRANSFER", "CARD"]);

export default function HotelReportsBoard() {
    const t = useTranslations("rooms");
    const tBanks = useTranslations("paymentBanks");
    const pathname = usePathname();
    const roleCode = useAppSelector(
        state => state.identity.session?.roleCode ?? "",
    );
    const canConfirmHandover =
        roleCode === "OWNER_ADMIN" || roleCode === "MANAGER";

    const frontDeskHref = pathname.startsWith("/receptionist")
        ? "/receptionist"
        : pathname.startsWith("/owner/")
          ? "/owner/front-desk"
          : "/manager/front-desk";
    const roomsHref = pathname.startsWith("/receptionist")
        ? "/receptionist/rooms"
        : pathname.startsWith("/owner/")
          ? "/owner/rooms"
          : "/manager/rooms";

    const [preset, setPreset] = useState<RangePreset>("today");
    const [customFrom, setCustomFrom] = useState(() => ymdOffset(6));
    const [customTo, setCustomTo] = useState(() => ymdOffset(0));

    const range = useMemo(() => {
        if (preset === "today") {
            const t = ymdOffset(0);
            return { from: t, to: t };
        }
        if (preset === "7d") return { from: ymdOffset(6), to: ymdOffset(0) };
        if (preset === "30d") return { from: ymdOffset(29), to: ymdOffset(0) };
        return { from: customFrom, to: customTo };
    }, [preset, customFrom, customTo]);

    const { data, isLoading } = useRoomSummaryQuery(range);
    const [createHandover, { isLoading: submittingHandover }] =
        useCreateRoomCashHandoverMutation();
    const [confirmHandover, { isLoading: confirmingHandover }] =
        useConfirmRoomCashHandoverMutation();

    const [handoverAmount, setHandoverAmount] = useState("");
    const [handoverNote, setHandoverNote] = useState("");

    const summary = data?.data;
    const payments = useMemo(() => summary?.payments ?? [], [summary]);

    async function handleHandover(e: React.FormEvent) {
        e.preventDefault();
        const amt = Number(handoverAmount);
        if (!Number.isFinite(amt) || amt <= 0) {
            toast.error(t("reports.invalidCashAmount"));
            return;
        }
        try {
            await createHandover({
                amount: amt,
                note: handoverNote.trim() || undefined,
            }).unwrap();
            toast.success(t("reports.handoverRecorded"));
            setHandoverAmount("");
            setHandoverNote("");
        } catch (err) {
            toast.fromUnknown(err, t("reports.handoverRecordFailed"));
        }
    }

    async function handleConfirm(id: string) {
        try {
            await confirmHandover(id).unwrap();
            toast.success(t("reports.handoverConfirmed"));
        } catch (err) {
            toast.fromUnknown(err, t("reports.handoverConfirmFailed"));
        }
    }

    type PayRow = RoomSummaryReport["payments"][number];

    const paymentColumns = useMemo<DataTableColumn<PayRow>[]>(
        () => [
            {
                id: "paidAt",
                header: t("reports.colTime"),
                sortValue: r => r.paidAt,
                cell: r => (
                    <span className="text-[12px] text-slate-gray tabular-nums">
                        {new Date(r.paidAt).toLocaleString("en-GB", {
                            day: "numeric",
                            month: "short",
                            hour: "2-digit",
                            minute: "2-digit",
                        })}
                    </span>
                ),
            },
            {
                id: "guest",
                header: t("reports.colRoomGuest"),
                sortValue: r => r.roomNumber,
                cell: r => (
                    <div>
                        <p className="text-[13px] font-semibold">
                            {t("reports.roomGuestRow", {
                                room: r.roomNumber,
                                guest: r.guestName,
                            })}
                        </p>
                        {r.reservationCode && (
                            <p className="text-[11px] text-slate-gray">
                                {r.reservationCode}
                            </p>
                        )}
                    </div>
                ),
            },
            {
                id: "stage",
                header: t("reports.colStage"),
                sortValue: r => r.paymentStage,
                cell: r => (
                    <span className="rounded-full bg-secondary px-2 py-0.5 text-[11px] font-medium">
                        {KNOWN_STAGES.has(r.paymentStage)
                            ? t(`paymentStages.${r.paymentStage}`)
                            : r.paymentStage.replaceAll("_", " ")}
                    </span>
                ),
            },
            {
                id: "method",
                header: t("reports.colMethod"),
                sortValue: r => r.method,
                cell: r => {
                    const slip = r.receiptImageUrl
                        ? filePublicUrl(r.receiptImageUrl) || r.receiptImageUrl
                        : null;
                    return (
                        <div className="text-[12px]">
                            <p className="font-medium">
                                {KNOWN_METHODS.has(r.method)
                                    ? t(`paymentMethods.${r.method}`)
                                    : r.method}
                                {r.bankProvider
                                    ? ` · ${paymentBankLabel(r.bankProvider, undefined, tBanks)}`
                                    : ""}
                            </p>
                            {r.referenceNumber && (
                                <p className="text-[11px] text-slate-gray">
                                    {t("reports.refPrefix", {
                                        ref: r.referenceNumber,
                                    })}
                                </p>
                            )}
                            {slip && (
                                <a
                                    href={slip}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] text-brand hover:underline"
                                >
                                    {t("reports.receiptLink")}{" "}
                                    <ExternalLink className="size-3" />
                                </a>
                            )}
                        </div>
                    );
                },
            },
            {
                id: "staff",
                header: t("reports.colCollectedBy"),
                cell: r => (
                    <span className="text-[12px] text-slate-gray">
                        {r.collectedByName || t("reports.frontDeskFallback")}
                    </span>
                ),
            },
            {
                id: "amount",
                header: t("reports.colAmount"),
                sortValue: r =>
                    r.paymentStage === "REFUND" ? -r.amount : r.amount,
                cell: r => {
                    const isRefund = r.paymentStage === "REFUND";
                    return (
                        <span
                            className={cn(
                                "text-[13px] font-semibold tabular-nums",
                                isRefund
                                    ? "text-rose-600 dark:text-rose-400"
                                    : "text-emerald-700 dark:text-emerald-400",
                            )}
                        >
                            {isRefund ? "-" : "+"}
                            {formatEtb(Math.abs(r.amount))}
                        </span>
                    );
                },
            },
        ],
        [t, tBanks],
    );

    function exportPaymentsCsv() {
        downloadCsv(
            `hotel-payments-${range.from}-to-${range.to}.csv`,
            [
                t("reports.csvPaidAt"),
                t("reports.csvRoom"),
                t("reports.csvGuest"),
                t("reports.csvReservationCode"),
                t("reports.csvStage"),
                t("reports.csvMethod"),
                t("reports.csvBank"),
                t("reports.csvReference"),
                t("reports.csvCollectedBy"),
                t("reports.csvAmountEtb"),
                t("reports.csvNote"),
            ],
            payments.map(p => [
                p.paidAt,
                p.roomNumber,
                p.guestName,
                p.reservationCode || "",
                p.paymentStage,
                p.method,
                p.bankProvider || "",
                p.referenceNumber || "",
                p.collectedByName || "",
                String(
                    p.paymentStage === "REFUND"
                        ? -Math.abs(p.amount)
                        : p.amount,
                ),
                p.note || "",
            ]),
        );
    }

    return (
        <DashboardFrame>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <PageHeader
                    compact
                    eyebrow={t("reports.eyebrow")}
                    title={t("reports.title")}
                    description={t("reports.description")}
                />
                <div className="flex flex-wrap items-center gap-2 self-start">
                    <Link
                        href={frontDeskHref as never}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                    >
                        <ConciergeBell className="size-3.5" />
                        {t("reports.frontDeskBtn")}
                    </Link>
                    <Link
                        href={roomsHref as never}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary"
                    >
                        <BedDouble className="size-3.5" />
                        {t("reports.roomsRatesBtn")}
                    </Link>
                </div>
            </div>

            {/* Period selector */}
            <div className="flex flex-wrap items-center gap-2">
                {(
                    [
                        { id: "today", label: t("reports.rangeToday") },
                        { id: "7d", label: t("reports.range7d") },
                        { id: "30d", label: t("reports.range30d") },
                        { id: "custom", label: t("reports.rangeCustom") },
                    ] as const
                ).map(tab => (
                    <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreset(tab.id)}
                        className={cn(
                            "h-8 rounded-full px-3.5 text-[12px] font-medium transition-colors",
                            preset === tab.id
                                ? "bg-foreground text-background"
                                : "border border-hairline bg-card text-slate-gray hover:text-foreground",
                        )}
                    >
                        {tab.label}
                    </button>
                ))}
                {preset === "custom" && (
                    <div className="flex items-center gap-2">
                        <Input
                            type="date"
                            value={customFrom}
                            onChange={e => setCustomFrom(e.target.value)}
                            className="h-8 w-36 rounded-xl text-[12px]"
                        />
                        <span className="text-[12px] text-slate-gray">→</span>
                        <Input
                            type="date"
                            value={customTo}
                            onChange={e => setCustomTo(e.target.value)}
                            className="h-8 w-36 rounded-xl text-[12px]"
                        />
                    </div>
                )}
            </div>

            {isLoading || !summary ? (
                <div className="flex min-h-[200px] items-center justify-center gap-2 text-[13px] text-slate-gray">
                    <RestorchSpinner className="size-4" />
                    {t("reports.loading")}
                </div>
            ) : (
                <div className="space-y-5">
                    {/* Primary KPI Grid */}
                    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                        <div className="rounded-2xl border border-hairline bg-card p-4">
                            <p className="text-[11px] text-slate-gray">
                                {t("reports.totalCollected")}
                            </p>
                            <p className="mt-1 text-[22px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                                {formatEtb(summary.revenue.totalCollected)}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-gray">
                                {t("reports.roomEstPart")}{" "}
                                {formatEtb(
                                    summary.revenue.roomRevenueNetOfFood,
                                )}{" "}
                                {t("reports.foodPostedPart")}{" "}
                                {formatEtb(summary.revenue.foodPostedToRoom)}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-hairline bg-card p-4">
                            <p className="text-[11px] text-slate-gray">
                                {t("reports.cashVsTransfers")}
                            </p>
                            <p className="mt-1 text-[22px] font-semibold tabular-nums">
                                {formatEtb(summary.revenue.cashCollected)}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-gray">
                                {t("reports.transferLabel")}{" "}
                                {formatEtb(summary.revenue.transferCollected)}
                                {summary.revenue.cardCollected > 0
                                    ? t("reports.cardSuffix", {
                                          amount: formatEtb(
                                              summary.revenue.cardCollected,
                                          ),
                                      })
                                    : ""}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-hairline bg-card p-4">
                            <p className="text-[11px] text-slate-gray">
                                {t("reports.occupancyNow")}
                            </p>
                            <p className="mt-1 text-[22px] font-semibold tabular-nums">
                                {summary.occupancy.occupancyPct}%
                            </p>
                            <p className="mt-1 text-[11px] text-slate-gray">
                                {t("reports.occupancyDetail", {
                                    occupied: summary.occupancy.occupiedRooms,
                                    total: summary.occupancy.totalRooms,
                                    cleaning: summary.occupancy.cleaningRooms,
                                    reserved:
                                        summary.occupancy.activeReservations,
                                })}
                            </p>
                        </div>
                        <div className="rounded-2xl border border-hairline bg-card p-4">
                            <p className="text-[11px] text-slate-gray">
                                {t("reports.unpaidInHouseBalance")}
                            </p>
                            <p className="mt-1 text-[22px] font-semibold tabular-nums text-rose-600 dark:text-rose-400">
                                {formatEtb(
                                    summary.revenue.outstandingInHouseBalance,
                                )}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-gray">
                                {t("reports.depositsHeld")}{" "}
                                {formatEtb(
                                    summary.revenue.reservationDepositsHeld,
                                )}
                            </p>
                        </div>
                    </div>

                    {/* Bank + Staff breakdown & Cash Handover */}
                    <div className="grid gap-4 lg:grid-cols-2">
                        {/* Reception Cash Drawer & Handover */}
                        <section className="space-y-3 rounded-2xl border border-hairline bg-card p-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <HandCoins className="size-4 text-brand" />
                                    <h3 className="text-[14px] font-semibold">
                                        {t("reports.cashDrawerTitle")}
                                    </h3>
                                </div>
                                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[11px] font-semibold text-brand tabular-nums">
                                    {t("reports.inDrawer")}{" "}
                                    {formatEtb(summary.drawer.cashInDrawer)}
                                </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2 rounded-xl bg-secondary/40 p-2.5 text-center text-[11px]">
                                <div>
                                    <p className="text-slate-gray">
                                        {t("reports.netCashAll")}
                                    </p>
                                    <p className="font-semibold tabular-nums">
                                        {formatEtb(
                                            summary.drawer.allTimeNetCash,
                                        )}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-slate-gray">
                                        {t("reports.confirmed")}
                                    </p>
                                    <p className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                                        {formatEtb(
                                            summary.drawer
                                                .confirmedHandoverTotal,
                                        )}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-slate-gray">
                                        {t("reports.pending")}
                                    </p>
                                    <p className="font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                                        {formatEtb(
                                            summary.drawer.pendingHandoverTotal,
                                        )}
                                    </p>
                                </div>
                            </div>

                            <form
                                onSubmit={handleHandover}
                                className="flex flex-col gap-2 sm:flex-row"
                            >
                                <Input
                                    type="number"
                                    min={0.01}
                                    step="0.01"
                                    value={handoverAmount}
                                    onChange={e =>
                                        setHandoverAmount(e.target.value)
                                    }
                                    placeholder={
                                        summary.drawer.cashInDrawer > 0
                                            ? String(
                                                  summary.drawer.cashInDrawer,
                                              )
                                            : t("reports.cashAmountPlaceholder")
                                    }
                                    className="h-9 rounded-xl tabular-nums sm:w-40"
                                />
                                <Input
                                    value={handoverNote}
                                    onChange={e =>
                                        setHandoverNote(e.target.value)
                                    }
                                    placeholder={t(
                                        "reports.handoverNotePlaceholder",
                                    )}
                                    className="h-9 flex-1 rounded-xl text-[12px]"
                                />
                                <button
                                    type="submit"
                                    disabled={submittingHandover}
                                    className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-foreground px-3.5 text-[12px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                                >
                                    {submittingHandover ? (
                                        <RestorchSpinner className="size-3.5" />
                                    ) : (
                                        <Banknote className="size-3.5" />
                                    )}
                                    {t("reports.handOverBtn")}
                                </button>
                            </form>

                            {summary.handovers.length > 0 && (
                                <div className="max-h-52 divide-y divide-hairline overflow-y-auto rounded-xl border border-hairline">
                                    {summary.handovers.slice(0, 12).map(h => (
                                        <div
                                            key={h.id}
                                            className="flex items-center justify-between gap-2 px-3 py-2 text-[12px]"
                                        >
                                            <div>
                                                <p className="font-semibold tabular-nums">
                                                    {formatEtb(h.amount)}
                                                    <span className="ml-2 text-[11px] font-normal text-slate-gray">
                                                        {t("reports.byStaff", {
                                                            name:
                                                                h.handedOverByName ||
                                                                t(
                                                                    "reports.receptionFallback",
                                                                ),
                                                        })}
                                                    </span>
                                                </p>
                                                <p className="text-[11px] text-slate-gray">
                                                    {h.businessDate}
                                                    {h.note
                                                        ? ` · ${h.note}`
                                                        : ""}
                                                    {h.receivedByName
                                                        ? t(
                                                              "reports.receivedBySuffix",
                                                              {
                                                                  name: h.receivedByName,
                                                              },
                                                          )
                                                        : ""}
                                                </p>
                                            </div>
                                            {h.status === "CONFIRMED" ? (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                                                    <CheckCircle2 className="size-3" />
                                                    {t("reports.confirmed")}
                                                </span>
                                            ) : canConfirmHandover ? (
                                                <button
                                                    type="button"
                                                    disabled={
                                                        confirmingHandover
                                                    }
                                                    onClick={() =>
                                                        void handleConfirm(h.id)
                                                    }
                                                    className="h-7 rounded-lg bg-emerald-600 px-2.5 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                                                >
                                                    {t("reports.confirmBtn")}
                                                </button>
                                            ) : (
                                                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                                                    {t("reports.pending")}
                                                </span>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        {/* Collected by Bank & Staff */}
                        <section className="space-y-4 rounded-2xl border border-hairline bg-card p-4">
                            <div className="space-y-2">
                                <div className="flex items-center gap-2">
                                    <Building2 className="size-4 text-slate-gray" />
                                    <h3 className="text-[14px] font-semibold">
                                        {t("reports.bankTransfersTitle")}
                                    </h3>
                                </div>
                                {summary.byBank.length === 0 ? (
                                    <p className="text-[12px] text-slate-gray">
                                        {t("reports.noBankTransfers")}
                                    </p>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2">
                                        {summary.byBank.map(b => (
                                            <div
                                                key={b.bank}
                                                className="flex items-center justify-between rounded-xl border border-hairline px-3 py-2 text-[12px]"
                                            >
                                                <span className="font-medium">
                                                    {paymentBankLabel(
                                                        b.bank,
                                                        undefined,
                                                        tBanks,
                                                    )}{" "}
                                                    ({b.count})
                                                </span>
                                                <span className="tabular-nums font-semibold">
                                                    {formatEtb(b.amount)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            <div className="space-y-2 border-t border-hairline pt-3">
                                <div className="flex items-center gap-2">
                                    <Wallet className="size-4 text-slate-gray" />
                                    <h3 className="text-[14px] font-semibold">
                                        {t("reports.collectedByStaffTitle")}
                                    </h3>
                                </div>
                                {summary.byStaff.length === 0 ? (
                                    <p className="text-[12px] text-slate-gray">
                                        {t("reports.noPaymentsPeriod")}
                                    </p>
                                ) : (
                                    <div className="divide-y divide-hairline overflow-hidden rounded-xl border border-hairline text-[12px]">
                                        {summary.byStaff.map(s => (
                                            <div
                                                key={s.staffName}
                                                className="flex items-center justify-between px-3 py-2"
                                            >
                                                <div>
                                                    <p className="font-medium">
                                                        {s.staffName} ({s.count}
                                                        )
                                                    </p>
                                                    <p className="text-[11px] text-slate-gray">
                                                        {t(
                                                            "reports.staffCashTransferLine",
                                                            {
                                                                cash: formatEtb(
                                                                    s.cash,
                                                                ),
                                                                transfer:
                                                                    formatEtb(
                                                                        s.transfer,
                                                                    ),
                                                            },
                                                        )}
                                                        {s.card > 0
                                                            ? t(
                                                                  "reports.cardSuffix",
                                                                  {
                                                                      amount: formatEtb(
                                                                          s.card,
                                                                      ),
                                                                  },
                                                              )
                                                            : ""}
                                                    </p>
                                                </div>
                                                <span className="tabular-nums font-semibold">
                                                    {formatEtb(s.total)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </section>
                    </div>

                    {/* Payments Log Table */}
                    <section className="space-y-2">
                        <div className="flex items-center justify-between">
                            <h3 className="text-[14px] font-semibold">
                                {t("reports.paymentsLogTitle", {
                                    count: payments.length,
                                })}
                            </h3>
                            <button
                                type="button"
                                disabled={payments.length === 0}
                                onClick={exportPaymentsCsv}
                                className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 text-[12px] font-medium hover:bg-secondary disabled:opacity-50"
                            >
                                <Download className="size-3.5" />
                                {t("reports.exportCsv")}
                            </button>
                        </div>
                        <DataTable
                            columns={paymentColumns}
                            data={payments}
                            rowKey={r => r.id}
                            empty={t("reports.emptyPayments")}
                            searchPlaceholder={t("reports.searchPlaceholder")}
                            searchText={r =>
                                [
                                    r.roomNumber,
                                    r.guestName,
                                    r.reservationCode,
                                    r.method,
                                    r.bankProvider
                                        ? paymentBankLabel(
                                              r.bankProvider,
                                              undefined,
                                              tBanks,
                                          )
                                        : "",
                                    r.referenceNumber,
                                    r.collectedByName,
                                ]
                                    .filter(Boolean)
                                    .join(" ")
                            }
                            showColumnToggle={false}
                        />
                    </section>
                </div>
            )}
        </DashboardFrame>
    );
}
