import { AlertTriangle, ArrowDownRight, Landmark, Wallet } from "lucide-react";
import { formatEtb } from "@/lib/money";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { type CashCustodyState } from "./useCashCustody";

export default function CustodySummary({
    custody,
}: {
    custody: CashCustodyState;
}) {
    const { isAmharic, selectedDate, summary } = custody;
    return (
        <>
            {/* Top KPI Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Cash in Waiters' Hands */}
                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs relative overflow-hidden transition-all hover:border-hairline/80 hover:shadow-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {isAmharic
                                ? "በአስተናጋጆች እጅ ያለ ገንዘብ"
                                : "Cash on Waiters"}
                        </span>
                        <div className="flex size-8 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
                            <Wallet className="size-4" />
                        </div>
                    </div>
                    <div className="mt-3">
                        <div className="text-2xl font-bold tracking-tight text-foreground">
                            {formatEtb(Number(summary.totalWaiterUndropped))}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5 text-xs text-muted-foreground">
                            <Badge
                                variant="secondary"
                                className="px-1.5 py-0 text-[10px] font-medium"
                            >
                                {summary.activeWaitersCount}{" "}
                                {isAmharic ? "አስተናጋጆች" : "waiters active"}
                            </Badge>
                            <span>
                                {isAmharic
                                    ? "ያልተረከበ የኪስ ገንዘብ"
                                    : "undropped pouch cash"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* 2. Cash in Cashier Drawers */}
                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs relative overflow-hidden transition-all hover:border-hairline/80 hover:shadow-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {isAmharic
                                ? "በገንዘብ ተቀባይ መሳቢያ ያለ"
                                : "Cash in Tills / Drawers"}
                        </span>
                        <div className="flex size-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400">
                            <Landmark className="size-4" />
                        </div>
                    </div>
                    <div className="mt-3">
                        <div className="text-2xl font-bold tracking-tight text-foreground">
                            {formatEtb(Number(summary.totalCashierDrawer))}
                        </div>
                        <div className="flex items-center gap-1.5 mt-1.5 text-xs text-muted-foreground">
                            <Badge
                                variant="secondary"
                                className="px-1.5 py-0 text-[10px] font-medium"
                            >
                                {summary.activeCashiersCount}{" "}
                                {isAmharic ? "መሳቢያዎች" : "active tills"}
                            </Badge>
                            <span>
                                {isAmharic
                                    ? "መነሻ + የተረከቡት"
                                    : "float + received drops"}
                            </span>
                        </div>
                    </div>
                </div>

                {/* 3. Total Dropped Today */}
                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs relative overflow-hidden transition-all hover:border-hairline/80 hover:shadow-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {isAmharic
                                ? selectedDate === "TODAY"
                                    ? "ዛሬ የተረከበ ጥሬ ገንዘብ"
                                    : selectedDate === "YESTERDAY"
                                      ? "ትናንት የተረከበ ጥሬ ገንዘብ"
                                      : "በተመረጠው ጊዜ የተረከበ"
                                : selectedDate === "TODAY"
                                  ? "Dropped to Cashier Today"
                                  : selectedDate === "YESTERDAY"
                                    ? "Dropped to Cashier Yesterday"
                                    : "Dropped to Cashier in Period"}
                        </span>
                        <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                            <ArrowDownRight className="size-4" />
                        </div>
                    </div>
                    <div className="mt-3">
                        <div className="text-2xl font-bold tracking-tight text-foreground">
                            {formatEtb(Number(summary.totalDroppedToday))}
                        </div>
                        <p className="mt-1.5 text-xs text-muted-foreground">
                            {isAmharic
                                ? "በተሳካ ሁኔታ የተረጋገጡ ዝውውሮች"
                                : "Successfully verified drop transfers"}
                        </p>
                    </div>
                </div>

                {/* 4. Active Disputes */}
                <div className="rounded-2xl border border-hairline bg-card p-4 shadow-2xs relative overflow-hidden transition-all hover:border-hairline/80 hover:shadow-xs">
                    <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            {isAmharic ? "ያልተፈቱ አለመግባባቶች" : "Active Disputes"}
                        </span>
                        <div
                            className={cn(
                                "flex size-8 items-center justify-center rounded-xl",
                                summary.activeDisputesCount > 0
                                    ? "bg-rose-500/10 text-rose-600 dark:text-rose-400 animate-pulse"
                                    : "bg-muted text-muted-foreground",
                            )}
                        >
                            <AlertTriangle className="size-4" />
                        </div>
                    </div>
                    <div className="mt-3">
                        <div className="text-2xl font-bold tracking-tight text-foreground">
                            {summary.activeDisputesCount}
                        </div>
                        <p className="mt-1.5 text-xs text-muted-foreground">
                            {summary.activeDisputesCount > 0
                                ? isAmharic
                                    ? "የአስተዳዳሪ ውሳኔ የሚጠብቁ ልዩነቶች"
                                    : "Drops with variance requiring resolution"
                                : isAmharic
                                  ? "ምንም የገንዘብ ልዩነት የለም"
                                  : "Zero discrepancies flagged"}
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
