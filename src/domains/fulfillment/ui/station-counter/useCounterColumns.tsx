import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { type DataTableColumn } from "@/components/custom/organisms/DataTable";
import { type StationDirectOrderRow } from "@/context/services/stationsApi";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

export function useCounterColumns() {
    const t = useTranslations("stationCounter");
    const tabColumns = useMemo<DataTableColumn<StationDirectOrderRow>[]>(
        () => [
            {
                id: "order",
                header: t("colOrder"),
                sortValue: row => row.openedAt,
                cell: row => (
                    <div className="min-w-0">
                        <p className="font-semibold text-foreground">
                            {row.destinationName}
                        </p>
                        {row.bill ? (
                            <p className="text-[11px] text-slate-gray">
                                #{row.bill.billNumber}
                            </p>
                        ) : null}
                    </div>
                ),
            },
            {
                id: "items",
                header: t("colItems"),
                cell: row => (
                    <span className="text-xs text-foreground">
                        {row.items
                            .map(i => `${i.quantity}× ${i.itemName}`)
                            .join(", ")}
                    </span>
                ),
            },
            {
                id: "owner",
                header: t("colHandledBy"),
                sortValue: row => row.assignedOwner.displayName,
                cell: row => (
                    <span className="text-xs text-slate-gray">
                        {row.isSelfOwned
                            ? t("ownedByStation")
                            : t("ownedByWaiter", {
                                  name: row.assignedOwner.displayName,
                              })}
                    </span>
                ),
            },
            {
                id: "status",
                header: t("colStatus"),
                sortValue: row => row.bill?.status ?? row.status,
                cell: row => {
                    const isPaid =
                        row.status === "CLOSED" || row.bill?.status === "PAID";
                    return (
                        <span
                            className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase whitespace-nowrap",
                                isPaid
                                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                                    : row.status === "BILL_REQUESTED"
                                      ? "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300"
                                      : "bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300",
                            )}
                        >
                            {row.bill?.status ?? row.status}
                        </span>
                    );
                },
            },
            {
                id: "total",
                header: t("colTotal"),
                sortValue: row => Number(row.bill?.total ?? row.estimatedTotal),
                className: "whitespace-nowrap font-semibold",
                cell: row =>
                    formatEtb(Number(row.bill?.total ?? row.estimatedTotal)),
            },
            {
                id: "time",
                header: t("colTime"),
                sortValue: row => row.openedAt,
                className: "whitespace-nowrap text-xs text-slate-gray",
                cell: row =>
                    new Date(row.openedAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                    }),
            },
        ],
        [t],
    );
    return tabColumns;
}
