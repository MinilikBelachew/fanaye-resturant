import { RefreshCw, Wallet, CalendarDays } from "lucide-react";
import DualCalendarDatePicker from "@/components/custom/molecules/DualCalendarDatePicker";
import { formatDateRangeLabel } from "@/lib/ethiopian-calendar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type CashCustodyState } from "./useCashCustody";

export default function CustodyFilters({
    custody,
}: {
    custody: CashCustodyState;
}) {
    const {
        isOwner,
        isAmharic,
        selectedBranch,
        setSelectedBranch,
        selectedDate,
        setSelectedDate,
        customFromDate,
        setCustomFromDate,
        customToDate,
        setCustomToDate,
        datePickerOpen,
        setDatePickerOpen,
        data,
        isFetching,
        refetch,
        branches,
    } = custody;
    return (
        <>
            {/* Header & Controls */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-hairline/60 pb-5">
                <div>
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                            <Wallet className="size-5" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-foreground">
                                {isAmharic
                                    ? "የጥሬ ገንዘብ ቁጥጥር እና ክትትል"
                                    : "Cash Custody & Oversight"}
                            </h1>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                {isAmharic
                                    ? "የአስተናጋጆች የኪስ ገንዘብ፣ የገንዘብ ተቀባይ መሳቢያዎች እና የጥሬ ገንዘብ ዝውውሮች ክትትል"
                                    : "Real-time visibility over waiter cash-in-hand, cashier drawers, and custody transfers."}
                            </p>
                        </div>
                    </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    {/* Branch Filter (for Owner or multi-branch) */}
                    {(isOwner || data?.isOwner) && branches.length > 0 ? (
                        <div className="flex items-center gap-1.5 rounded-xl border border-hairline bg-card px-3 py-1.5 shadow-2xs">
                            <span className="text-[11px] font-medium text-muted-foreground">
                                {isAmharic ? "ቅርንጫፍ:" : "Branch:"}
                            </span>
                            <select
                                value={selectedBranch}
                                onChange={e =>
                                    setSelectedBranch(e.target.value)
                                }
                                className="bg-transparent text-xs font-semibold text-foreground outline-none cursor-pointer"
                            >
                                <option
                                    value="ALL"
                                    className="bg-card text-foreground"
                                >
                                    {isAmharic ? "ሁሉም ቅርንጫፎች" : "All Branches"}
                                </option>
                                {branches.map(b => (
                                    <option
                                        key={b.id}
                                        value={b.id}
                                        className="bg-card text-foreground"
                                    >
                                        {b.name}
                                    </option>
                                ))}
                            </select>
                        </div>
                    ) : null}

                    {/* Date Window & Custom Range Picker */}
                    <div className="relative flex items-center gap-1 rounded-xl border border-hairline bg-card p-1 shadow-2xs">
                        {[
                            { id: "TODAY", labelEn: "Today", labelAm: "ዛሬ" },
                            {
                                id: "YESTERDAY",
                                labelEn: "Yesterday",
                                labelAm: "ትናንት",
                            },
                            {
                                id: "LAST_7_DAYS",
                                labelEn: "7 Days",
                                labelAm: "7 ቀናት",
                            },
                            { id: "ALL", labelEn: "All", labelAm: "ሁሉም" },
                        ].map(opt => (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => {
                                    setSelectedDate(opt.id);
                                    setDatePickerOpen(false);
                                }}
                                className={cn(
                                    "px-2.5 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer",
                                    selectedDate === opt.id
                                        ? "bg-primary text-primary-foreground shadow-xs"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {isAmharic ? opt.labelAm : opt.labelEn}
                            </button>
                        ))}

                        {/* Reusable Dual Calendar Date Picker trigger */}
                        <button
                            type="button"
                            onClick={() => setDatePickerOpen(open => !open)}
                            className={cn(
                                "flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-lg transition-all cursor-pointer border",
                                selectedDate === "CUSTOM"
                                    ? "bg-primary text-primary-foreground border-primary shadow-xs"
                                    : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/40",
                            )}
                        >
                            <CalendarDays className="size-3.5" />
                            <span>
                                {selectedDate === "CUSTOM" && customFromDate
                                    ? formatDateRangeLabel(
                                          customFromDate,
                                          customToDate || customFromDate,
                                          "ETHIOPIAN",
                                          isAmharic,
                                      )
                                    : isAmharic
                                      ? "ብጁ ቀን"
                                      : "Custom"}
                            </span>
                        </button>

                        {/* Popover Calendar */}
                        {datePickerOpen && (
                            <div className="absolute right-0 top-full mt-2 z-50">
                                <DualCalendarDatePicker
                                    variant="popover"
                                    align="right"
                                    defaultSelectionMode="range"
                                    from={customFromDate || undefined}
                                    to={customToDate || undefined}
                                    applyLabel={
                                        isAmharic ? "ተግብር" : "Apply Range"
                                    }
                                    clearLabel={isAmharic ? "አጽዳ" : "Clear"}
                                    onApply={({ from, to }) => {
                                        setCustomFromDate(from);
                                        setCustomToDate(to);
                                        setSelectedDate("CUSTOM");
                                        setDatePickerOpen(false);
                                    }}
                                    onClear={() => {
                                        setCustomFromDate("");
                                        setCustomToDate("");
                                        setSelectedDate("TODAY");
                                        setDatePickerOpen(false);
                                    }}
                                    onDismiss={() => setDatePickerOpen(false)}
                                />
                            </div>
                        )}
                    </div>

                    {/* Refresh Button */}
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void refetch()}
                        disabled={isFetching}
                        className="h-8 gap-1.5 rounded-xl border-hairline text-xs font-medium cursor-pointer"
                    >
                        <RefreshCw
                            className={cn(
                                "size-3.5",
                                isFetching && "animate-spin text-primary",
                            )}
                        />
                        <span>{isAmharic ? "አድስ" : "Refresh"}</span>
                    </Button>
                </div>
            </div>
        </>
    );
}
