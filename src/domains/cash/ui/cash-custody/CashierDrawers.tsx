import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Landmark } from "lucide-react";
import { formatEtb } from "@/lib/money";
import { type CashCustodyState } from "./useCashCustody";

export default function CashierDrawers({
    custody,
}: {
    custody: CashCustodyState;
}) {
    const { isAmharic, activeTab, isLoading, cashiers, formatTime } = custody;
    return (
        <>
            {activeTab === "cashiers" && (
                <div className="rounded-2xl border border-hairline bg-card overflow-hidden shadow-2xs">
                    <div className="p-4 border-b border-hairline/60 bg-muted/20">
                        <h3 className="text-sm font-bold text-foreground">
                            {isAmharic
                                ? "የገንዘብ ተቀባዮች መሳቢያዎች እና መነሻ ገንዘብ"
                                : "Active Cashier Tills & Float Balances"}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                            {isAmharic
                                ? "በአሁኑ ሰዓት ክፍት የሆኑ የገንዘብ ተቀባይ መሳቢያዎች፣ መነሻ ገንዘብ (Float) እና የተረከቡት ጥሬ ገንዘብ"
                                : "Live tills currently open, initial float, waiter drops absorbed, and calculated till balance."}
                        </p>
                    </div>

                    {isLoading ? (
                        <div className="p-12 text-center text-sm text-muted-foreground">
                            <RestorchSpinner className="size-6 mx-auto text-primary mb-2" />
                            {isAmharic
                                ? "የመሳቢያዎች መረጃ በመጫን ላይ..."
                                : "Loading cashier drawer sessions..."}
                        </div>
                    ) : cashiers.length === 0 ? (
                        <div className="p-12 text-center text-sm text-muted-foreground">
                            <Landmark className="size-8 mx-auto text-muted-foreground/40 mb-2 stroke-[1.5]" />
                            <p className="font-medium text-foreground">
                                {isAmharic
                                    ? "ክፍት የሆነ የገንዘብ ተቀባይ መሳቢያ የለም"
                                    : "No open cashier drawers currently"}
                            </p>
                            <p className="text-xs mt-1">
                                {isAmharic
                                    ? "ገንዘብ ተቀባዮች ሲገቡ እዚህ በቀጥታ ይታያሉ።"
                                    : "Cashier drawers will show here once opened."}
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-hairline bg-muted/40 font-semibold text-muted-foreground uppercase tracking-wider text-[11px]">
                                        <th className="py-3 px-4">
                                            {isAmharic
                                                ? "ገንዘብ ተቀባይ"
                                                : "Cashier"}
                                        </th>
                                        <th className="py-3 px-4">
                                            {isAmharic ? "ቅርንጫፍ" : "Branch"}
                                        </th>
                                        <th className="py-3 px-4">
                                            {isAmharic
                                                ? "የተከፈተበት ሰዓት"
                                                : "Opened At"}
                                        </th>
                                        <th className="py-3 px-4 text-right">
                                            {isAmharic
                                                ? "መነሻ ገንዘብ (Float)"
                                                : "Opening Float"}
                                        </th>
                                        <th className="py-3 px-4 text-right">
                                            {isAmharic
                                                ? "ከአስተናጋጅ የተረከበው"
                                                : "Drops Received"}
                                        </th>
                                        <th className="py-3 px-4 text-right">
                                            {isAmharic
                                                ? "ቀጥታ ሽያጭ"
                                                : "Direct Cash Sales"}
                                        </th>
                                        <th className="py-3 px-4 text-right">
                                            {isAmharic
                                                ? "በመሳቢያው የሚጠበቅ ጠቅላላ"
                                                : "Expected Till Total"}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-hairline">
                                    {cashiers.map(cashier => (
                                        <tr
                                            key={cashier.sessionId}
                                            className="hover:bg-muted/30 transition-colors"
                                        >
                                            <td className="py-3 px-4">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="size-8 rounded-full border border-hairline bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs">
                                                        <Landmark className="size-4" />
                                                    </div>
                                                    <div className="font-semibold text-foreground text-sm">
                                                        {cashier.cashierName}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 font-medium text-muted-foreground">
                                                {cashier.branchName}
                                            </td>
                                            <td className="py-3 px-4 text-muted-foreground">
                                                {formatTime(cashier.openedAt)}
                                            </td>
                                            <td className="py-3 px-4 text-right font-medium text-foreground">
                                                {formatEtb(
                                                    Number(
                                                        cashier.openingFloat,
                                                    ),
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-right text-emerald-600 dark:text-emerald-400 font-medium">
                                                {formatEtb(
                                                    Number(
                                                        cashier.dropsReceived,
                                                    ),
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-right font-medium text-foreground">
                                                {formatEtb(
                                                    Number(
                                                        cashier.directCashSales,
                                                    ),
                                                )}
                                            </td>
                                            <td className="py-3 px-4 text-right font-bold text-sm text-foreground">
                                                {formatEtb(
                                                    Number(
                                                        cashier.expectedDrawerCash,
                                                    ),
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </>
    );
}
