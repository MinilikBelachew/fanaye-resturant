import { useMemo } from "react";
import { Receipt } from "lucide-react";
import { useTranslations } from "next-intl";
import { type RoomStay } from "@/context/services/roomsApi";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { formatEtb } from "@/lib/money";
import {
    formatRoomType,
    PaymentStatusBadge,
    StayStatusBadge,
} from "../RoomPaymentFields";
import { fmtShortDate } from "./formatStay";

interface Props {
    history: RoomStay[];
    pagination:
        | { page: number; totalPages: number; total: number; limit: number }
        | undefined;
    loadingHistory: boolean;
    historyPage: number;
    historySearch: string;
    setHistoryPage: (page: number) => void;
    setHistorySearch: (value: string) => void;
    setFolioStayId: (id: string) => void;
}

export default function StayHistoryTable({
    history,
    pagination,
    loadingHistory,
    historyPage,
    historySearch,
    setHistoryPage,
    setHistorySearch,
    setFolioStayId,
}: Props) {
    const t = useTranslations("rooms");
    const historyColumns = useMemo<DataTableColumn<RoomStay>[]>(
        () => [
            {
                id: "guest",
                header: t("frontDesk.colRoomGuest"),
                sortValue: r => r.roomNumber,
                cell: r => (
                    <div>
                        <p className="text-[13px] font-semibold">
                            {t("roomNumber", { number: r.roomNumber })} ·{" "}
                            {r.guestName}
                        </p>
                        <p className="text-[11px] text-slate-gray">
                            {r.reservationCode || formatRoomType(r.roomType, t)}
                            {r.guestPhone ? ` · ${r.guestPhone}` : ""}
                        </p>
                    </div>
                ),
            },
            {
                id: "dates",
                header: t("frontDesk.colDates"),
                sortValue: r => r.checkInAt,
                cell: r => (
                    <span className="text-[12px] text-slate-gray">
                        {fmtShortDate(r.checkInAt)} →{" "}
                        {fmtShortDate(r.checkedOutAt || r.plannedCheckOutAt)} (
                        {r.stayMode === "DAY_USE"
                            ? t("frontDesk.dayUseHoursShort", {
                                  hours: Math.max(1, r.hours || 1),
                              })
                            : t("frontDesk.nightsShort", { nights: r.nights })}
                        )
                    </span>
                ),
            },
            {
                id: "status",
                header: t("frontDesk.colStatus"),
                sortValue: r => r.status,
                cell: r => <StayStatusBadge status={r.status} />,
            },
            {
                id: "totals",
                header: t("frontDesk.colTotalPaid"),
                sortValue: r => r.totalDue,
                cell: r => (
                    <div className="text-[12px] tabular-nums">
                        <p className="font-semibold">{formatEtb(r.totalDue)}</p>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                            {t("frontDesk.paidWord", {
                                amount: formatEtb(r.amountPaid),
                            })}
                        </p>
                    </div>
                ),
            },
            {
                id: "payment",
                header: t("frontDesk.colPayment"),
                cell: r => (
                    <PaymentStatusBadge
                        status={r.paymentStatus}
                        balanceRemaining={r.balanceRemaining}
                    />
                ),
            },
            {
                id: "actions",
                header: "",
                cell: r => (
                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={e => {
                                e.stopPropagation();
                                setFolioStayId(r.id);
                            }}
                            className="inline-flex h-7 items-center gap-1 rounded-lg border border-hairline px-2.5 text-[11px] font-medium hover:bg-secondary"
                        >
                            <Receipt className="size-3" />
                            {t("frontDesk.folioReceiptBtn")}
                        </button>
                    </div>
                ),
            },
        ],
        [setFolioStayId, t],
    );
    return (
        <DataTable
            columns={historyColumns}
            data={history}
            rowKey={r => r.id}
            loading={loadingHistory}
            empty={t("frontDesk.emptyHistory")}
            searchPlaceholder={t("frontDesk.historySearchPlaceholder")}
            searchQuery={historySearch}
            onSearchChange={value => {
                setHistorySearch(value);
                setHistoryPage(1);
            }}
            serverSide
            pagination={{
                page: pagination?.page ?? historyPage,
                totalPages: Math.max(pagination?.totalPages ?? 1, 1),
                total: pagination?.total ?? history.length,
                limit: pagination?.limit ?? 20,
                onPageChange: setHistoryPage,
            }}
            showColumnToggle={false}
            onRowClick={row => setFolioStayId(row.id)}
        />
    );
}
