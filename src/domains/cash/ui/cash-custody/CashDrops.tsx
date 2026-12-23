import {
    AlertTriangle,
    ArrowDownRight,
    CheckCircle2,
    Clock,
    Search,
} from "lucide-react";
import { formatEtb } from "@/lib/money";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { type CashCustodyState } from "./useCashCustody";

export default function CashDrops({ custody }: { custody: CashCustodyState }) {
    const {
        isAmharic,
        activeTab,
        dropStatusFilter,
        setDropStatusFilter,
        searchQuery,
        setSearchQuery,
        setSelectedDisputeDrop,
        filteredDrops,
        formatTime,
    } = custody;
    return (
        <>
            {activeTab === "drops" && (
                <div className="rounded-2xl border border-hairline bg-card overflow-hidden shadow-2xs space-y-4 p-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                        <div>
                            <h3 className="text-sm font-bold text-foreground">
                                {isAmharic
                                    ? "የጥሬ ገንዘብ ዝውውሮች መዝገብ"
                                    : "Cash Drop Transfers & Dispute Log"}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                {isAmharic
                                    ? "ከአስተናጋጅ ወደ ገንዘብ ተቀባይ የተደረጉ ዝውውሮች እና የገንዘብ ልዩነቶች"
                                    : "All waiter-to-cashier handover drops and discrepancy variance audit."}
                            </p>
                        </div>

                        {/* Search & Status Filters */}
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative">
                                <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                                <Input
                                    value={searchQuery}
                                    onChange={e =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder={
                                        isAmharic
                                            ? "ፈልግ (አስተናጋጅ / ገንዘብ ተቀባይ)..."
                                            : "Search drops..."
                                    }
                                    className="h-8 w-44 pl-8 text-xs rounded-lg"
                                />
                            </div>

                            <div className="flex items-center gap-1 rounded-lg border border-hairline bg-muted/40 p-0.5 text-xs">
                                {[
                                    {
                                        id: "ALL",
                                        label: isAmharic ? "ሁሉም" : "All",
                                    },
                                    {
                                        id: "INITIATED",
                                        label: isAmharic
                                            ? "በሂደት ላይ"
                                            : "Pending",
                                    },
                                    {
                                        id: "RECEIVED",
                                        label: isAmharic ? "የተረከበ" : "Accepted",
                                    },
                                    {
                                        id: "DISPUTED",
                                        label: isAmharic
                                            ? "ልዩነት ያለበት"
                                            : "Disputed",
                                    },
                                ].map(status => (
                                    <button
                                        key={status.id}
                                        type="button"
                                        onClick={() =>
                                            setDropStatusFilter(status.id)
                                        }
                                        className={cn(
                                            "px-2.5 py-1 font-medium rounded-md transition-all cursor-pointer",
                                            dropStatusFilter === status.id
                                                ? "bg-card text-foreground shadow-xs font-semibold"
                                                : "text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        {status.label}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>

                    {filteredDrops.length === 0 ? (
                        <div className="p-12 text-center text-sm text-muted-foreground">
                            <ArrowDownRight className="size-8 mx-auto text-muted-foreground/40 mb-2 stroke-[1.5]" />
                            <p className="font-medium text-foreground">
                                {isAmharic
                                    ? "ምንም የጥሬ ገንዘብ ዝውውር አልተገኘም"
                                    : "No cash drops matching criteria"}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto border border-hairline rounded-xl">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-hairline bg-muted/40 font-semibold text-muted-foreground uppercase tracking-wider text-[11px]">
                                        <th className="py-3 px-3">
                                            {isAmharic ? "ሰዓት" : "Time"}
                                        </th>
                                        <th className="py-3 px-3">
                                            {isAmharic ? "አስተናጋጅ" : "Waiter"}
                                        </th>
                                        <th className="py-3 px-3">
                                            {isAmharic
                                                ? "ገንዘብ ተቀባይ"
                                                : "Cashier"}
                                        </th>
                                        <th className="py-3 px-3">
                                            {isAmharic ? "ቅርንጫፍ" : "Branch"}
                                        </th>
                                        <th className="py-3 px-3 text-right">
                                            {isAmharic ? "የተጠየቀው" : "Declared"}
                                        </th>
                                        <th className="py-3 px-3 text-right">
                                            {isAmharic ? "የተቆጠረው" : "Counted"}
                                        </th>
                                        <th className="py-3 px-3 text-right">
                                            {isAmharic ? "ልዩነት" : "Variance"}
                                        </th>
                                        <th className="py-3 px-3 text-center">
                                            {isAmharic ? "ሁኔታ" : "Status"}
                                        </th>
                                        <th className="py-3 px-3 text-right">
                                            {isAmharic ? "እርምጃ" : "Action"}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {filteredDrops.map(drop => {
                                        const isDisputed =
                                            drop.status === "DISPUTED" ||
                                            Boolean(
                                                drop.disputeId &&
                                                    drop.disputeStatus ===
                                                        "OPEN",
                                            );
                                        const varianceNum = drop.variance
                                            ? Number(drop.variance)
                                            : 0;

                                        return (
                                            <tr
                                                key={drop.id}
                                                className={cn(
                                                    "hover:bg-muted/30 transition-colors",
                                                    isDisputed &&
                                                        "bg-rose-500/5",
                                                )}
                                            >
                                                <td className="py-3 px-3 text-muted-foreground whitespace-nowrap">
                                                    {formatTime(
                                                        drop.initiatedAt,
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 font-semibold text-foreground">
                                                    {drop.waiterName}
                                                </td>
                                                <td className="py-3 px-3 text-muted-foreground">
                                                    {drop.cashierName || "—"}
                                                </td>
                                                <td className="py-3 px-3 text-muted-foreground">
                                                    {drop.branchName}
                                                </td>
                                                <td className="py-3 px-3 text-right font-medium text-foreground">
                                                    {formatEtb(
                                                        Number(
                                                            drop.declaredAmount,
                                                        ),
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-right font-medium text-foreground">
                                                    {drop.countedAmount
                                                        ? formatEtb(
                                                              Number(
                                                                  drop.countedAmount,
                                                              ),
                                                          )
                                                        : "—"}
                                                </td>
                                                <td className="py-3 px-3 text-right font-bold">
                                                    {drop.variance ? (
                                                        <span
                                                            className={cn(
                                                                varianceNum < 0
                                                                    ? "text-rose-600 dark:text-rose-400"
                                                                    : "text-emerald-600 dark:text-emerald-400",
                                                            )}
                                                        >
                                                            {varianceNum > 0
                                                                ? "+"
                                                                : ""}
                                                            {formatEtb(
                                                                varianceNum,
                                                            )}
                                                        </span>
                                                    ) : (
                                                        <span className="text-muted-foreground">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-center">
                                                    {drop.status ===
                                                    "RECEIVED" ? (
                                                        <Badge className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-800 text-[10px] gap-1">
                                                            <CheckCircle2 className="size-3" />
                                                            {isAmharic
                                                                ? "የተረከበ"
                                                                : "Accepted"}
                                                        </Badge>
                                                    ) : drop.status ===
                                                      "DISPUTED" ? (
                                                        <Badge
                                                            variant="danger"
                                                            className="text-[10px] gap-1 font-semibold animate-pulse"
                                                        >
                                                            <AlertTriangle className="size-3" />
                                                            {isAmharic
                                                                ? "ልዩነት ያለበት"
                                                                : "Disputed"}
                                                        </Badge>
                                                    ) : drop.status ===
                                                      "RESOLVED" ? (
                                                        <Badge
                                                            variant="secondary"
                                                            className="text-[10px] gap-1"
                                                        >
                                                            {isAmharic
                                                                ? "የተፈታ"
                                                                : "Resolved"}
                                                        </Badge>
                                                    ) : (
                                                        <Badge className="bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-300 dark:border-amber-800 text-[10px] gap-1">
                                                            <Clock className="size-3" />
                                                            {isAmharic
                                                                ? "በሂደት ላይ"
                                                                : "Pending Count"}
                                                        </Badge>
                                                    )}
                                                </td>
                                                <td className="py-3 px-3 text-right">
                                                    {isDisputed ? (
                                                        <Button
                                                            size="sm"
                                                            variant="destructive"
                                                            onClick={() =>
                                                                setSelectedDisputeDrop(
                                                                    drop,
                                                                )
                                                            }
                                                            className="h-7 text-xs px-2.5 font-semibold shadow-xs cursor-pointer"
                                                        >
                                                            {isAmharic
                                                                ? "ልዩነት ፍታ"
                                                                : "Resolve Dispute"}
                                                        </Button>
                                                    ) : (
                                                        <span className="text-muted-foreground text-xs">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </>
    );
}
