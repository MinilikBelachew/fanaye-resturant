import { useMemo } from "react";
import { Receipt } from "lucide-react";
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
    const historyColumns = useMemo<DataTableColumn<RoomStay>[]>(
        () => [
            {
                id: "guest",
                header: "Room / Guest",
                sortValue: r => r.roomNumber,
                cell: r => (
                    <div>
                        <p className="text-[13px] font-semibold">
                            Room {r.roomNumber} · {r.guestName}
                        </p>
                        <p className="text-[11px] text-slate-gray">
                            {r.reservationCode || formatRoomType(r.roomType)}
                            {r.guestPhone ? ` · ${r.guestPhone}` : ""}
                        </p>
                    </div>
                ),
            },
            {
                id: "dates",
                header: "Dates",
                sortValue: r => r.checkInAt,
                cell: r => (
                    <span className="text-[12px] text-slate-gray">
                        {fmtShortDate(r.checkInAt)} →{" "}
                        {fmtShortDate(r.checkedOutAt || r.plannedCheckOutAt)} (
                        {r.stayMode === "DAY_USE"
                            ? `${Math.max(1, r.hours || 1)}h Day-Use`
                            : `${r.nights}n`}
                        )
                    </span>
                ),
            },
            {
                id: "status",
                header: "Status",
                sortValue: r => r.status,
                cell: r => <StayStatusBadge status={r.status} />,
            },
            {
                id: "totals",
                header: "Total / Paid",
                sortValue: r => r.totalDue,
                cell: r => (
                    <div className="text-[12px] tabular-nums">
                        <p className="font-semibold">{formatEtb(r.totalDue)}</p>
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                            Paid {formatEtb(r.amountPaid)}
                        </p>
                    </div>
                ),
            },
            {
                id: "payment",
                header: "Payment",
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
                            Folio / Receipt
                        </button>
                    </div>
                ),
            },
        ],
        [setFolioStayId],
    );
    return (
        <DataTable
            columns={historyColumns}
            data={history}
            rowKey={r => r.id}
            loading={loadingHistory}
            empty="No completed stays or past reservations yet."
            searchPlaceholder="Search past guests, room, reservation code…"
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
