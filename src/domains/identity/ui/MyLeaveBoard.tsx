"use client";

import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Plus, X } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useLocale, useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    useCancelMyLeaveMutation,
    useListMyLeaveQuery,
    useRequestMyLeaveMutation,
} from "@/context/services/hrApi";
import { useRealtimePollMs } from "@/domains/notifications/application/useRealtimePollMs";
import { getEthiopianDateDetails } from "@/lib/ethiopian-calendar";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";

const HOURS_PER_DAY = 8;
const DISPLAY_KEY = "fanaye.leaveDisplayUnit";

type DisplayUnit = "days" | "hours";

function parseLocalDate(iso: string): Date | null {
    if (!iso) return null;
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return null;
    return new Date(y, m - 1, d);
}

function ethLabel(iso: string, isAmharic: boolean): string {
    const date = parseLocalDate(iso);
    if (!date) return "";
    const eth = getEthiopianDateDetails(date);
    return isAmharic ? eth.formattedAm : eth.formattedEn;
}

export default function MyLeaveBoard() {
    const t = useTranslations("staffHr");
    const locale = useLocale();
    const isAmharic = locale === "am";
    const pollMs = useRealtimePollMs(20_000);
    const { data, isLoading } = useListMyLeaveQuery(undefined, {
        pollingInterval: pollMs,
        refetchOnFocus: true,
    });
    const [requestLeave, requesting] = useRequestMyLeaveMutation();
    const [cancelLeave, cancelling] = useCancelMyLeaveMutation();

    const leaveTypes = useMemo(
        () => data?.data.leaveTypes ?? [],
        [data?.data.leaveTypes],
    );
    const balances = useMemo(
        () => data?.data.balances ?? [],
        [data?.data.balances],
    );
    const rows = data?.data.requests ?? [];
    const defaultId = data?.data.defaultLeaveTypeId ?? "";

    const [sheetOpen, setSheetOpen] = useState(false);
    const [leaveTypeId, setLeaveTypeId] = useState("");
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [reason, setReason] = useState("");
    const [displayUnit, setDisplayUnit] = useState<DisplayUnit>("days");

    useEffect(() => {
        if (typeof window === "undefined") return;
        const saved = window.localStorage.getItem(DISPLAY_KEY);
        if (saved === "hours" || saved === "days") setDisplayUnit(saved);
    }, []);

    useEffect(() => {
        if (!leaveTypeId && defaultId) setLeaveTypeId(defaultId);
        else if (!leaveTypeId && leaveTypes.length > 0 && leaveTypes[0]?.id) {
            setLeaveTypeId(leaveTypes[0].id);
        }
    }, [defaultId, leaveTypeId, leaveTypes]);

    useEffect(() => {
        if (!sheetOpen) return;
        function onKey(event: KeyboardEvent) {
            if (event.key === "Escape") setSheetOpen(false);
        }
        document.addEventListener("keydown", onKey);
        const prev = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = prev;
        };
    }, [sheetOpen]);

    function setUnit(unit: DisplayUnit) {
        setDisplayUnit(unit);
        if (typeof window !== "undefined") {
            window.localStorage.setItem(DISPLAY_KEY, unit);
        }
    }

    const formatBalance = (days: number) => {
        if (displayUnit === "hours") {
            return `${Number((days * HOURS_PER_DAY).toFixed(1))} ${t("unitHours")}`;
        }
        return `${days} ${t("unitDays")}`;
    };

    const selectedType = useMemo(
        () => leaveTypes.find(x => x.id === leaveTypeId) ?? null,
        [leaveTypes, leaveTypeId],
    );

    const selectedBalance = useMemo(
        () => balances.find(b => b.leaveTypeId === leaveTypeId) ?? null,
        [balances, leaveTypeId],
    );

    function resetForm() {
        setReason("");
        setStartDate("");
        setEndDate("");
        if (defaultId) setLeaveTypeId(defaultId);
        else if (leaveTypes[0]?.id) setLeaveTypeId(leaveTypes[0].id);
    }

    function openSheet() {
        resetForm();
        setSheetOpen(true);
    }

    function closeSheet() {
        setSheetOpen(false);
    }

    async function onCreate(e: React.FormEvent) {
        e.preventDefault();
        if (!leaveTypeId || !startDate || !endDate) {
            toast.error(t("myLeaveIncomplete"));
            return;
        }
        try {
            await requestLeave({
                leaveTypeId,
                startDate,
                endDate,
                reason: reason.trim() || undefined,
            }).unwrap();
            toast.success(t("leaveCreated"));
            resetForm();
            setSheetOpen(false);
        } catch (err) {
            toast.fromUnknown(err, t("leaveCreateError"));
        }
    }

    async function onCancel(id: string) {
        try {
            await cancelLeave({ id }).unwrap();
            toast.success(t("leaveCancelled"));
        } catch (err) {
            toast.fromUnknown(err, t("leaveCancelError"));
        }
    }

    return (
        <DashboardFrame>
            <PageHeader
                compact
                title={t("myLeaveTitle")}
                description={t("myLeaveHint")}
                action={
                    <button
                        type="button"
                        onClick={openSheet}
                        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-md bg-brand px-3.5 text-[13px] font-semibold text-white shadow-none"
                    >
                        <Plus className="size-3.5" />
                        {t("requestLeave")}
                    </button>
                }
            />

            {/* Available balances — distributed, flat */}
            <section className="mb-5">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-[13px] font-semibold text-foreground">
                        {t("availableBalances")}
                    </h2>
                    <div className="flex items-center gap-1.5 text-[12px]">
                        <span className="text-slate-gray">
                            {t("displayAs")}
                        </span>
                        <button
                            type="button"
                            onClick={() => setUnit("days")}
                            className={cn(
                                "h-7 rounded-md px-2.5 font-medium shadow-none",
                                displayUnit === "days"
                                    ? "bg-brand text-white"
                                    : "border border-hairline text-foreground",
                            )}
                        >
                            {t("unitDays")}
                        </button>
                        <button
                            type="button"
                            onClick={() => setUnit("hours")}
                            className={cn(
                                "h-7 rounded-md px-2.5 font-medium shadow-none",
                                displayUnit === "hours"
                                    ? "bg-brand text-white"
                                    : "border border-hairline text-foreground",
                            )}
                        >
                            {t("unitHours")}
                        </button>
                        <span className="hidden text-slate-gray sm:inline">
                            ({t("hoursPerDayHint", { hours: HOURS_PER_DAY })})
                        </span>
                    </div>
                </div>

                {balances.length === 0 ? (
                    <p className="text-[13px] text-slate-gray">
                        {t("noBalances")}
                    </p>
                ) : (
                    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {balances.map(b => (
                            <li
                                key={b.leaveTypeId}
                                className="border-t border-hairline pt-3"
                            >
                                <p className="text-[12px] text-slate-gray">
                                    {b.leaveTypeName}
                                    {b.defaultDays != null
                                        ? ` · ${t("entitlement")}: ${b.defaultDays}`
                                        : ""}
                                </p>
                                <p className="mt-1 text-[22px] font-semibold tabular-nums tracking-tight text-foreground">
                                    {b.tracksBalance
                                        ? formatBalance(b.balanceDays)
                                        : "—"}
                                </p>
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {/* Requests list — flat */}
            <section>
                <h2 className="mb-2 text-[13px] font-semibold text-foreground">
                    {t("yourRequests")}
                </h2>
                <div className="border-t border-hairline">
                    {isLoading ? (
                        <div className="flex justify-center py-12 text-slate-gray">
                            <RestorchSpinner className="size-5" />
                        </div>
                    ) : rows.length === 0 ? (
                        <p className="px-1 py-8 text-center text-[13px] text-slate-gray">
                            {t("leaveEmpty")}
                        </p>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-[13px]">
                                <thead className="text-slate-gray">
                                    <tr className="border-b border-hairline">
                                        <th className="px-1 py-2.5 font-medium">
                                            {t("leaveType")}
                                        </th>
                                        <th className="px-1 py-2.5 font-medium">
                                            {t("colDates")}
                                        </th>
                                        <th className="px-1 py-2.5 font-medium">
                                            {t("colDays")}
                                        </th>
                                        <th className="px-1 py-2.5 font-medium">
                                            {t("colStatus")}
                                        </th>
                                        <th className="px-1 py-2.5 text-right font-medium">
                                            {t("colActions")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rows.map(row => (
                                        <tr
                                            key={row.id}
                                            className="border-b border-hairline"
                                        >
                                            <td className="px-1 py-3">
                                                {row.leaveType}
                                            </td>
                                            <td className="px-1 py-3 tabular-nums">
                                                <div>
                                                    {row.startDate} →{" "}
                                                    {row.endDate}
                                                </div>
                                                <div className="text-[11px] text-slate-gray">
                                                    {ethLabel(
                                                        row.startDate,
                                                        isAmharic,
                                                    )}{" "}
                                                    →{" "}
                                                    {ethLabel(
                                                        row.endDate,
                                                        isAmharic,
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-1 py-3 tabular-nums">
                                                {displayUnit === "hours"
                                                    ? `${Number((row.days * HOURS_PER_DAY).toFixed(1))}h`
                                                    : row.days}
                                            </td>
                                            <td className="px-1 py-3">
                                                {t(
                                                    `leaveStatuses.${row.status}`,
                                                )}
                                            </td>
                                            <td className="px-1 py-3 text-right">
                                                {row.status === "PENDING" ? (
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            cancelling.isLoading
                                                        }
                                                        onClick={() =>
                                                            void onCancel(
                                                                row.id,
                                                            )
                                                        }
                                                        className="h-8 rounded-md border border-hairline px-2.5 text-[12px] font-medium shadow-none disabled:opacity-60"
                                                    >
                                                        {t("cancelLeave")}
                                                    </button>
                                                ) : (
                                                    <span className="text-[12px] text-slate-gray">
                                                        {row.decisionNote ||
                                                            "—"}
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </section>

            {/* Request leave side sheet */}
            {sheetOpen ? (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
                    <div className="flex-1" onClick={closeSheet} aria-hidden />
                    <aside
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="my-leave-sheet-title"
                        className="relative flex h-full w-full max-w-md flex-col border-l border-hairline bg-background"
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
                            <div className="flex items-start gap-3">
                                <span className="mt-0.5 flex size-8 items-center justify-center rounded-md border border-hairline text-brand">
                                    <CalendarDays className="size-4" />
                                </span>
                                <div>
                                    <h2
                                        id="my-leave-sheet-title"
                                        className="text-[15px] font-semibold tracking-tight text-foreground"
                                    >
                                        {t("requestLeave")}
                                    </h2>
                                    <p className="mt-0.5 text-[12px] text-slate-gray">
                                        {t("requestLeaveSheetHint")}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={closeSheet}
                                className="rounded-md p-2 text-slate-gray hover:bg-secondary hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={onCreate}
                            className="flex min-h-0 flex-1 flex-col"
                        >
                            <div className="app-scroll flex-1 space-y-4 overflow-y-auto px-5 py-5">
                                {selectedBalance?.tracksBalance ? (
                                    <div className="border-t border-hairline pt-3">
                                        <p className="text-[12px] text-slate-gray">
                                            {selectedBalance.leaveTypeName} ·{" "}
                                            {t("availableBalances")}
                                        </p>
                                        <p className="mt-1 text-[20px] font-semibold tabular-nums">
                                            {formatBalance(
                                                selectedBalance.balanceDays,
                                            )}
                                        </p>
                                    </div>
                                ) : null}

                                <div className="space-y-1.5 text-[12px]">
                                    <span className="font-medium text-slate-gray">
                                        {t("leaveSheetStepType")}
                                    </span>
                                    <Select
                                        value={leaveTypeId || undefined}
                                        onValueChange={setLeaveTypeId}
                                    >
                                        <SelectTrigger className="h-10 w-full rounded-md border-hairline text-[13px] shadow-none">
                                            <SelectValue
                                                placeholder={t("pickLeaveType")}
                                            />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-md">
                                            {leaveTypes.map(type => (
                                                <SelectItem
                                                    key={type.id}
                                                    value={type.id}
                                                >
                                                    {type.name}
                                                    {type.isDefault
                                                        ? ` (${t("defaultTag")})`
                                                        : ""}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    {selectedType &&
                                    !selectedType.tracksBalance ? (
                                        <p className="text-[11px] text-slate-gray">
                                            {t("typeNoBalanceHint")}
                                        </p>
                                    ) : null}
                                </div>

                                <p className="text-[12px] font-medium text-slate-gray">
                                    {t("leaveSheetStepDates")}
                                </p>
                                <label className="block space-y-1.5 text-[12px]">
                                    <span className="font-medium text-slate-gray">
                                        {t("from")}
                                    </span>
                                    <input
                                        type="date"
                                        value={startDate}
                                        onChange={e =>
                                            setStartDate(e.target.value)
                                        }
                                        onClick={e => {
                                            const el = e.currentTarget;
                                            try {
                                                el.showPicker?.();
                                            } catch {
                                                // Browser may block if not user-activated.
                                            }
                                        }}
                                        className="h-10 w-full cursor-pointer rounded-md border border-hairline bg-background px-3 text-[13px] shadow-none"
                                    />
                                    {startDate ? (
                                        <p className="text-[11px] text-slate-gray">
                                            {t("ethiopianDate")}:{" "}
                                            {ethLabel(startDate, isAmharic)}
                                        </p>
                                    ) : null}
                                </label>

                                <label className="block space-y-1.5 text-[12px]">
                                    <span className="font-medium text-slate-gray">
                                        {t("to")}
                                    </span>
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={e =>
                                            setEndDate(e.target.value)
                                        }
                                        onClick={e => {
                                            const el = e.currentTarget;
                                            try {
                                                el.showPicker?.();
                                            } catch {
                                                // Browser may block if not user-activated.
                                            }
                                        }}
                                        className="h-10 w-full cursor-pointer rounded-md border border-hairline bg-background px-3 text-[13px] shadow-none"
                                    />
                                    {endDate ? (
                                        <p className="text-[11px] text-slate-gray">
                                            {t("ethiopianDate")}:{" "}
                                            {ethLabel(endDate, isAmharic)}
                                        </p>
                                    ) : null}
                                </label>

                                <label className="block space-y-1.5 text-[12px]">
                                    <span className="font-medium text-slate-gray">
                                        {t("leaveSheetStepReason")}
                                    </span>
                                    <input
                                        value={reason}
                                        onChange={e =>
                                            setReason(e.target.value)
                                        }
                                        className="h-10 w-full rounded-md border border-hairline bg-background px-3 text-[13px] shadow-none"
                                        placeholder={t("reasonPlaceholder")}
                                    />
                                </label>
                            </div>

                            <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-4">
                                <button
                                    type="button"
                                    onClick={closeSheet}
                                    className="h-9 rounded-md border border-hairline px-3.5 text-[13px] font-medium shadow-none"
                                >
                                    {t("cancelEdit")}
                                </button>
                                <button
                                    type="submit"
                                    disabled={requesting.isLoading}
                                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-brand px-3.5 text-[13px] font-semibold text-white shadow-none disabled:opacity-60"
                                >
                                    {requesting.isLoading ? (
                                        <RestorchSpinner className="size-4" />
                                    ) : (
                                        t("submitLeaveRequest")
                                    )}
                                </button>
                            </div>
                        </form>
                    </aside>
                </div>
            ) : null}
        </DashboardFrame>
    );
}
