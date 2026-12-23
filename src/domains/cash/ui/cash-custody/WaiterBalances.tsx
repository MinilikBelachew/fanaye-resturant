import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { AlertTriangle, ShieldAlert, ShieldCheck, User } from "lucide-react";
import { formatEtb } from "@/lib/money";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { type CashCustodyState } from "./useCashCustody";

export default function WaiterBalances({
    custody,
}: {
    custody: CashCustodyState;
}) {
    const { isAmharic, activeTab, isLoading, waiters, formatTime } = custody;
    return (
        <>
            {activeTab === "waiters" && (
                <div className="rounded-2xl border border-hairline bg-card overflow-hidden shadow-2xs">
                    <div className="p-4 border-b border-hairline/60 bg-muted/20 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                        <div>
                            <h3 className="text-sm font-bold text-foreground">
                                {isAmharic
                                    ? "የአስተናጋጆች የቀጥታ የጥሬ ገንዘብ ሁኔታ"
                                    : "Live Waiter Cash-in-Hand Monitor"}
                            </h3>
                            <p className="text-xs text-muted-foreground">
                                {isAmharic
                                    ? "በአሁኑ ሰዓት በስራ ላይ ያሉ አስተናጋጆች ከጠረጴዛዎች የሰበሰቡት እና በእጃቸው ያለው ገንዘብ"
                                    : "Active waiters on shift, total cash collected from tables, and current pocket balance."}
                            </p>
                        </div>
                    </div>

                    {isLoading ? (
                        <div className="p-12 text-center text-sm text-muted-foreground">
                            <RestorchSpinner className="size-6 mx-auto text-primary mb-2" />
                            {isAmharic
                                ? "የአስተናጋጆች መረጃ በመጫን ላይ..."
                                : "Loading waiter cash pouches..."}
                        </div>
                    ) : waiters.length === 0 ? (
                        <div className="p-12 text-center text-sm text-muted-foreground">
                            <User className="size-8 mx-auto text-muted-foreground/40 mb-2 stroke-[1.5]" />
                            <p className="font-medium text-foreground">
                                {isAmharic
                                    ? "በአሁኑ ሰዓት በስራ ላይ ያለ አስተናጋጅ የለም"
                                    : "No waiters currently on active shift"}
                            </p>
                            <p className="text-xs mt-1">
                                {isAmharic
                                    ? "አስተናጋጆች ሲገቡ እዚህ በቀጥታ ይታያሉ።"
                                    : "Waiters will appear here as soon as they clock in."}
                            </p>
                        </div>
                    ) : (
                        <>
                            {/* Mobile cards */}
                            <div className="space-y-2 p-3 md:hidden">
                                {waiters.map(waiter => {
                                    const undropped = Number(
                                        waiter.undroppedCash,
                                    );
                                    return (
                                        <article
                                            key={waiter.shiftSessionId}
                                            className="rounded-xl border border-hairline bg-background p-3"
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <div className="flex min-w-0 items-center gap-2.5">
                                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-secondary/50 text-xs font-bold text-foreground">
                                                        {waiter.waiterName
                                                            .slice(0, 2)
                                                            .toUpperCase()}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="truncate text-sm font-semibold text-foreground">
                                                            {waiter.waiterName}
                                                        </p>
                                                        <p className="text-[11px] text-muted-foreground">
                                                            {waiter.branchName}{" "}
                                                            ·{" "}
                                                            {formatTime(
                                                                waiter.clockInAt,
                                                            )}
                                                        </p>
                                                    </div>
                                                </div>
                                                {waiter.riskLevel ===
                                                "CRITICAL" ? (
                                                    <Badge
                                                        variant="danger"
                                                        className="shrink-0 gap-1 px-2 py-0.5 text-[10px] font-semibold"
                                                    >
                                                        <ShieldAlert className="size-3" />
                                                        {isAmharic
                                                            ? "ከፍተኛ"
                                                            : "High"}
                                                    </Badge>
                                                ) : waiter.riskLevel ===
                                                  "ELEVATED" ? (
                                                    <Badge className="shrink-0 gap-1 border border-amber-300 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-800 dark:text-amber-400">
                                                        <AlertTriangle className="size-3" />
                                                        {isAmharic
                                                            ? "ማስጠንቀቂያ"
                                                            : "Advise"}
                                                    </Badge>
                                                ) : (
                                                    <Badge className="shrink-0 gap-1 border border-emerald-300 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800 dark:text-emerald-400">
                                                        <ShieldCheck className="size-3" />
                                                        {isAmharic
                                                            ? "ደህንነት"
                                                            : "Safe"}
                                                    </Badge>
                                                )}
                                            </div>
                                            <dl className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {isAmharic
                                                            ? "የተሰበሰበ"
                                                            : "Collected"}
                                                    </dt>
                                                    <dd className="font-medium tabular-nums text-foreground">
                                                        {formatEtb(
                                                            Number(
                                                                waiter.cashCollected,
                                                            ),
                                                        )}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {isAmharic
                                                            ? "የተረከበ"
                                                            : "Dropped"}
                                                    </dt>
                                                    <dd className="font-medium tabular-nums text-emerald-600 dark:text-emerald-400">
                                                        {formatEtb(
                                                            Number(
                                                                waiter.cashDropped,
                                                            ),
                                                        )}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {isAmharic
                                                            ? "በሂደት"
                                                            : "Pending"}
                                                    </dt>
                                                    <dd className="font-medium tabular-nums text-amber-600 dark:text-amber-400">
                                                        {Number(
                                                            waiter.pendingDropAmount,
                                                        ) > 0
                                                            ? formatEtb(
                                                                  Number(
                                                                      waiter.pendingDropAmount,
                                                                  ),
                                                              )
                                                            : "—"}
                                                    </dd>
                                                </div>
                                                <div>
                                                    <dt className="text-muted-foreground">
                                                        {isAmharic
                                                            ? "በእጅ"
                                                            : "In pocket"}
                                                    </dt>
                                                    <dd
                                                        className={cn(
                                                            "text-sm font-bold tabular-nums",
                                                            undropped >= 5000
                                                                ? "text-rose-600 dark:text-rose-400"
                                                                : undropped >=
                                                                    2000
                                                                  ? "text-amber-600 dark:text-amber-400"
                                                                  : "text-foreground",
                                                        )}
                                                    >
                                                        {formatEtb(undropped)}
                                                    </dd>
                                                </div>
                                            </dl>
                                        </article>
                                    );
                                })}
                            </div>

                            {/* Desktop table */}
                            <div className="hidden overflow-x-auto md:block">
                                <table className="w-full min-w-[720px] text-left text-xs">
                                    <thead>
                                        <tr className="border-b border-hairline bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                                            <th className="px-4 py-3">
                                                {isAmharic
                                                    ? "አስተናጋጅ"
                                                    : "Waiter"}
                                            </th>
                                            <th className="px-4 py-3">
                                                {isAmharic ? "ቅርንጫፍ" : "Branch"}
                                            </th>
                                            <th className="px-4 py-3">
                                                {isAmharic
                                                    ? "የገባበት ሰዓት"
                                                    : "Clocked In"}
                                            </th>
                                            <th className="px-4 py-3 text-right">
                                                {isAmharic
                                                    ? "የተሰበሰበ"
                                                    : "Cash Collected"}
                                            </th>
                                            <th className="px-4 py-3 text-right">
                                                {isAmharic
                                                    ? "የተረከበ"
                                                    : "Dropped to Cashier"}
                                            </th>
                                            <th className="px-4 py-3 text-right">
                                                {isAmharic
                                                    ? "በሂደት ላይ ያለ"
                                                    : "Pending Drop"}
                                            </th>
                                            <th className="px-4 py-3 text-right">
                                                {isAmharic
                                                    ? "በእጅ ያለ ገንዘብ"
                                                    : "Cash in Pocket"}
                                            </th>
                                            <th className="px-4 py-3 text-center">
                                                {isAmharic
                                                    ? "ሁኔታ"
                                                    : "Risk Level"}
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-hairline">
                                        {waiters.map(waiter => {
                                            const undropped = Number(
                                                waiter.undroppedCash,
                                            );
                                            return (
                                                <tr
                                                    key={waiter.shiftSessionId}
                                                    className="transition-colors hover:bg-muted/30"
                                                >
                                                    <td className="px-4 py-3">
                                                        <div className="flex items-center gap-2.5">
                                                            <div className="flex size-8 items-center justify-center rounded-full border border-hairline bg-secondary/50 text-xs font-bold text-foreground">
                                                                {waiter.waiterName
                                                                    .slice(0, 2)
                                                                    .toUpperCase()}
                                                            </div>
                                                            <div className="text-sm font-semibold text-foreground">
                                                                {
                                                                    waiter.waiterName
                                                                }
                                                            </div>
                                                        </div>
                                                    </td>
                                                    <td className="px-4 py-3 font-medium text-muted-foreground">
                                                        {waiter.branchName}
                                                    </td>
                                                    <td className="px-4 py-3 text-muted-foreground">
                                                        {formatTime(
                                                            waiter.clockInAt,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-medium text-foreground">
                                                        {formatEtb(
                                                            Number(
                                                                waiter.cashCollected,
                                                            ),
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-medium text-emerald-600 dark:text-emerald-400">
                                                        {formatEtb(
                                                            Number(
                                                                waiter.cashDropped,
                                                            ),
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 text-right font-medium text-amber-600 dark:text-amber-400">
                                                        {Number(
                                                            waiter.pendingDropAmount,
                                                        ) > 0
                                                            ? formatEtb(
                                                                  Number(
                                                                      waiter.pendingDropAmount,
                                                                  ),
                                                              )
                                                            : "—"}
                                                    </td>
                                                    <td className="px-4 py-3 text-right text-sm font-bold">
                                                        <span
                                                            className={cn(
                                                                undropped >=
                                                                    5000
                                                                    ? "text-rose-600 dark:text-rose-400"
                                                                    : undropped >=
                                                                        2000
                                                                      ? "text-amber-600 dark:text-amber-400"
                                                                      : "text-foreground",
                                                            )}
                                                        >
                                                            {formatEtb(
                                                                undropped,
                                                            )}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 text-center">
                                                        {waiter.riskLevel ===
                                                        "CRITICAL" ? (
                                                            <Badge
                                                                variant="danger"
                                                                className="gap-1 px-2 py-0.5 text-[10px] font-semibold"
                                                            >
                                                                <ShieldAlert className="size-3" />
                                                                {isAmharic
                                                                    ? "ከፍተኛ ጥሬ ገንዘብ"
                                                                    : "High Cash (>5k)"}
                                                            </Badge>
                                                        ) : waiter.riskLevel ===
                                                          "ELEVATED" ? (
                                                            <Badge className="gap-1 border border-amber-300 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:border-amber-800 dark:text-amber-400">
                                                                <AlertTriangle className="size-3" />
                                                                {isAmharic
                                                                    ? "ማስጠንቀቂያ (>2k)"
                                                                    : "Drop Advised"}
                                                            </Badge>
                                                        ) : (
                                                            <Badge className="gap-1 border border-emerald-300 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-800 dark:text-emerald-400">
                                                                <ShieldCheck className="size-3" />
                                                                {isAmharic
                                                                    ? "ደህንነቱ የተጠበቀ"
                                                                    : "Safe"}
                                                            </Badge>
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </>
                    )}
                </div>
            )}
        </>
    );
}
