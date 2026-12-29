"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Banknote, Coins, ShieldAlert, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useListAdminStaffQuery } from "@/context/services/staffApi";
import {
    useCancelPayrollAdvanceMutation,
    useCreatePayrollAdvanceMutation,
    useDistributeTipPoolMutation,
    useGetPayrollLineAdjustmentsQuery,
    useHandlePayrollAbsenceMutation,
    useListPayrollAdvancesQuery,
    useTogglePayrollAdvanceMutation,
    useTogglePayrollShortageMutation,
    type PayrollLine,
} from "@/context/services/payrollApi";
import { toast } from "@/lib/toast";
import { PayrollSideSheet } from "./PayrollDialogs";
import { formatEtb } from "./payrollPeriod";

export function LineAdjustmentsSheet({
    runId,
    line,
    onClose,
}: {
    runId: string;
    line: PayrollLine;
    onClose: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const { data, isLoading } = useGetPayrollLineAdjustmentsQuery({
        runId,
        lineId: line.id,
    });
    const [handleAbsence, handlingAbsence] = useHandlePayrollAbsenceMutation();
    const [toggleAdvance, togglingAdvance] = useTogglePayrollAdvanceMutation();
    const [toggleShortage, togglingShortage] =
        useTogglePayrollShortageMutation();

    const adj = data?.data;
    const abs = adj?.absence;

    async function onAbsence(action: "APPLY" | "EXCUSE") {
        try {
            await handleAbsence({
                runId,
                lineId: line.id,
                action,
            }).unwrap();
            toast.success(
                action === "APPLY"
                    ? t("absenceAppliedToast")
                    : t("absenceExcusedToast"),
                line.staffName,
            );
        } catch (err) {
            toast.fromUnknown(err, t("lineUpdateFailed"));
        }
    }

    async function onToggleAdvance(advanceId: string, attach: boolean) {
        try {
            await toggleAdvance({
                runId,
                lineId: line.id,
                advanceId,
                attach,
            }).unwrap();
            toast.success(
                attach ? t("advanceAttachedToast") : t("advanceDetachedToast"),
            );
        } catch (err) {
            toast.fromUnknown(err, t("lineUpdateFailed"));
        }
    }

    async function onToggleShortage(
        sourceType: "CASHIER_RECON" | "DAILY_CLOSE_WAITER",
        sourceId: string,
        attach: boolean,
    ) {
        try {
            await toggleShortage({
                runId,
                lineId: line.id,
                sourceType,
                sourceId,
                attach,
            }).unwrap();
            toast.success(
                attach
                    ? t("shortageAttachedToast")
                    : t("shortageDetachedToast"),
            );
        } catch (err) {
            toast.fromUnknown(err, t("lineUpdateFailed"));
        }
    }

    return (
        <PayrollSideSheet
            icon={<ShieldAlert className="size-4" />}
            title={line.staffName}
            subtitle={t("adjustmentsSubtitle")}
            onClose={onClose}
            footer={
                <Button type="button" onClick={onClose}>
                    {t("doneBtn")}
                </Button>
            }
        >
            {isLoading || !adj ? (
                <p className="text-[12px] text-muted-foreground">
                    {t("loading")}
                </p>
            ) : (
                <>
                    {/* 1. Attendance & Absences */}
                    <section className="space-y-2.5 rounded-xl border border-hairline bg-secondary/25 p-3.5">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                                {t("attendanceHeading")}
                            </p>
                            <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] font-medium text-foreground">
                                {abs?.absenceStatus}
                            </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-[11px]">
                            <div className="rounded-lg border border-hairline bg-background/70 px-2.5 py-1.5">
                                <span className="block text-muted-foreground">
                                    {t("workedLabel")}
                                </span>
                                <span className="font-semibold text-foreground tabular-nums">
                                    {abs?.workedDays ?? 0} /{" "}
                                    {abs?.payableDays ?? 0}d
                                </span>
                            </div>
                            <div className="rounded-lg border border-hairline bg-background/70 px-2.5 py-1.5">
                                <span className="block text-muted-foreground">
                                    {t("leaveLabel")}
                                </span>
                                <span className="font-semibold text-foreground tabular-nums">
                                    {abs?.paidLeaveDays ?? 0}p /{" "}
                                    {abs?.unpaidLeaveDays ?? 0}u
                                </span>
                            </div>
                            <div className="rounded-lg border border-hairline bg-background/70 px-2.5 py-1.5">
                                <span className="block text-muted-foreground">
                                    {t("absentLabel")}
                                </span>
                                <span className="font-semibold text-foreground tabular-nums">
                                    {abs?.absentDays ?? 0}d
                                </span>
                            </div>
                        </div>

                        {(abs?.absentDays ?? 0) + (abs?.unpaidLeaveDays ?? 0) >
                        0 ? (
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12px]">
                                <div>
                                    <p className="font-medium text-amber-900 dark:text-amber-300">
                                        {t("absentDetectedSummary", {
                                            days:
                                                (abs?.absentDays ?? 0) +
                                                (abs?.unpaidLeaveDays ?? 0),
                                            amount: formatEtb(
                                                abs?.suggestedAmount ?? 0,
                                            ),
                                        })}
                                    </p>
                                    {abs && abs.absenceDeduction > 0 ? (
                                        <p className="text-[11px] text-amber-800 dark:text-amber-400">
                                            {t("currentAppliedAmount", {
                                                amount: formatEtb(
                                                    abs.absenceDeduction,
                                                ),
                                            })}
                                        </p>
                                    ) : null}
                                </div>
                                <div className="flex gap-1.5">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="h-7 px-2.5 text-[11px]"
                                        disabled={handlingAbsence.isLoading}
                                        onClick={() => void onAbsence("EXCUSE")}
                                    >
                                        {t("excuseBtn")}
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        className="h-7 px-2.5 text-[11px]"
                                        disabled={handlingAbsence.isLoading}
                                        onClick={() => void onAbsence("APPLY")}
                                    >
                                        {t("applyDeductBtn")}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <p className="text-[11px] text-muted-foreground">
                                {t("noAbsencesDetected")}
                            </p>
                        )}
                    </section>

                    {/* 2. Mid-month Advances (Boni) */}
                    <section className="space-y-2.5 rounded-xl border border-hairline bg-secondary/25 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("advancesHeading")}
                        </p>
                        {adj.advances.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground">
                                {t("noMemberAdvances")}
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {adj.advances.map(adv => (
                                    <div
                                        key={adv.id}
                                        className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-background px-3 py-2 text-[12px]"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-medium text-foreground tabular-nums">
                                                {formatEtb(adv.amount)} ·{" "}
                                                {adv.payMethod}
                                            </p>
                                            <p className="truncate text-[11px] text-muted-foreground">
                                                {adv.givenDate}
                                                {adv.notes
                                                    ? ` · ${adv.notes}`
                                                    : ""}
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={
                                                adv.attached
                                                    ? "outline"
                                                    : "default"
                                            }
                                            className="h-7 shrink-0 px-2.5 text-[11px]"
                                            disabled={togglingAdvance.isLoading}
                                            onClick={() =>
                                                void onToggleAdvance(
                                                    adv.id,
                                                    !adv.attached,
                                                )
                                            }
                                        >
                                            {adv.attached
                                                ? t("detachBtn")
                                                : t("attachBtn")}
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* 3. Cashier / Waiter Cash Shortages */}
                    <section className="space-y-2.5 rounded-xl border border-hairline bg-secondary/25 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {t("shortagesHeading")}
                        </p>
                        {adj.shortages.length === 0 ? (
                            <p className="text-[11px] text-muted-foreground">
                                {t("noMemberShortages")}
                            </p>
                        ) : (
                            <div className="space-y-2">
                                {adj.shortages.map(s => (
                                    <div
                                        key={`${s.sourceType}-${s.sourceId}`}
                                        className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-background px-3 py-2 text-[12px]"
                                    >
                                        <div className="min-w-0">
                                            <p className="font-medium text-foreground tabular-nums">
                                                {formatEtb(s.amount)} ·{" "}
                                                {s.sourceType ===
                                                "CASHIER_RECON"
                                                    ? t("cashierShortageTag")
                                                    : t("waiterUndroppedTag")}
                                            </p>
                                            <p className="truncate text-[11px] text-muted-foreground">
                                                {s.businessDate} ·{" "}
                                                {s.branchName}
                                                {s.note ? ` · ${s.note}` : ""}
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant={
                                                s.attached
                                                    ? "outline"
                                                    : "default"
                                            }
                                            className="h-7 shrink-0 px-2.5 text-[11px]"
                                            disabled={
                                                togglingShortage.isLoading
                                            }
                                            onClick={() =>
                                                void onToggleShortage(
                                                    s.sourceType,
                                                    s.sourceId,
                                                    !s.attached,
                                                )
                                            }
                                        >
                                            {s.attached
                                                ? t("detachBtn")
                                                : t("attachBtn")}
                                        </Button>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </>
            )}
        </PayrollSideSheet>
    );
}

export function PayrollAdvancesSheet({
    branchId,
    onClose,
}: {
    branchId?: string;
    onClose: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const { data: staffRes } = useListAdminStaffQuery();
    const { data: advancesRes, isLoading } = useListPayrollAdvancesQuery(
        branchId ? { branchId } : undefined,
    );
    const [createAdvance, creating] = useCreatePayrollAdvanceMutation();
    const [cancelAdvance, cancelling] = useCancelPayrollAdvanceMutation();

    const staffList = staffRes?.data ?? [];
    const advances = advancesRes?.data ?? [];

    const [membershipId, setMembershipId] = useState("");
    const [amount, setAmount] = useState("");
    const [payMethod, setPayMethod] = useState<"CASH" | "BANK">("CASH");
    const [givenDate, setGivenDate] = useState(() =>
        new Date().toISOString().slice(0, 10),
    );
    const [notes, setNotes] = useState("");

    async function submit() {
        const val = Number(amount);
        if (!membershipId || !Number.isFinite(val) || val <= 0) {
            toast.error(t("advanceInvalidInput"));
            return;
        }
        try {
            await createAdvance({
                staffMembershipId: membershipId,
                amount: val,
                payMethod,
                givenDate,
                ...(branchId ? { branchId } : {}),
                ...(notes.trim() ? { notes: notes.trim() } : {}),
            }).unwrap();
            toast.success(t("advanceCreated"));
            setAmount("");
            setNotes("");
        } catch (err) {
            toast.fromUnknown(err, t("advanceCreateFailed"));
        }
    }

    async function onCancelAdvance(id: string) {
        try {
            await cancelAdvance(id).unwrap();
            toast.success(t("advanceCancelled"));
        } catch (err) {
            toast.fromUnknown(err, t("advanceCancelFailed"));
        }
    }

    return (
        <PayrollSideSheet
            icon={<Banknote className="size-4" />}
            title={t("advancesSheetTitle")}
            subtitle={t("advancesSheetDesc")}
            onClose={onClose}
            footer={
                <Button type="button" variant="outline" onClick={onClose}>
                    {t("doneBtn")}
                </Button>
            }
        >
            <div className="space-y-3 rounded-xl border border-hairline bg-secondary/25 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("recordAdvanceHeading")}
                </p>
                <div className="space-y-2.5 text-[12px]">
                    <div className="space-y-1">
                        <span className="text-muted-foreground">
                            {t("colPerson")}
                        </span>
                        <Select
                            value={membershipId}
                            onValueChange={setMembershipId}
                        >
                            <SelectTrigger className="h-9 w-full rounded-lg border-hairline bg-background text-[12px]">
                                <SelectValue
                                    placeholder={t("pickStaffPlaceholder")}
                                />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                {staffList.map(s => (
                                    <SelectItem key={s.id} value={s.id}>
                                        {s.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                            <span className="text-muted-foreground">
                                {t("amountEtbLabel")}
                            </span>
                            <Input
                                type="number"
                                min={1}
                                step="1"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                className="h-9"
                                placeholder="500"
                            />
                        </label>
                        <div className="space-y-1">
                            <span className="text-muted-foreground">
                                {t("methodLabel")}
                            </span>
                            <Select
                                value={payMethod}
                                onValueChange={v =>
                                    setPayMethod(v as "CASH" | "BANK")
                                }
                            >
                                <SelectTrigger className="h-9 w-full rounded-lg border-hairline bg-background text-[12px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="CASH">CASH</SelectItem>
                                    <SelectItem value="BANK">BANK</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <label className="space-y-1">
                            <span className="text-muted-foreground">
                                {t("givenDateLabel")}
                            </span>
                            <Input
                                type="date"
                                value={givenDate}
                                onChange={e => setGivenDate(e.target.value)}
                                className="h-9"
                            />
                        </label>
                        <label className="space-y-1">
                            <span className="text-muted-foreground">
                                {t("notesLabel")}
                            </span>
                            <Input
                                value={notes}
                                onChange={e => setNotes(e.target.value)}
                                className="h-9"
                                placeholder={t("notesPlaceholder")}
                            />
                        </label>
                    </div>
                    <Button
                        type="button"
                        size="sm"
                        className="w-full"
                        disabled={creating.isLoading}
                        onClick={() => void submit()}
                    >
                        {creating.isLoading
                            ? t("saving")
                            : t("recordAdvanceBtn")}
                    </Button>
                </div>
            </div>

            <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("recentAdvancesHeading")}
                </p>
                {isLoading ? (
                    <p className="text-[12px] text-muted-foreground">
                        {t("loading")}
                    </p>
                ) : advances.length === 0 ? (
                    <p className="text-[12px] text-muted-foreground">
                        {t("noAdvancesYet")}
                    </p>
                ) : (
                    advances.map(adv => (
                        <div
                            key={adv.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-hairline bg-background px-3 py-2 text-[12px]"
                        >
                            <div className="min-w-0">
                                <p className="font-medium text-foreground">
                                    {adv.staffName} ·{" "}
                                    <span className="tabular-nums">
                                        {formatEtb(adv.amount)}
                                    </span>
                                </p>
                                <p className="truncate text-[11px] text-muted-foreground">
                                    {adv.givenDate} · {adv.payMethod} ·{" "}
                                    {adv.status}
                                    {adv.notes ? ` · ${adv.notes}` : ""}
                                </p>
                            </div>
                            {adv.status === "OPEN" ? (
                                <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="size-8 p-0 text-destructive hover:bg-destructive/10"
                                    disabled={cancelling.isLoading}
                                    onClick={() => void onCancelAdvance(adv.id)}
                                    aria-label={t("cancel")}
                                >
                                    <Trash2 className="size-3.5" />
                                </Button>
                            ) : null}
                        </div>
                    ))
                )}
            </div>
        </PayrollSideSheet>
    );
}

export function DistributeTipPoolSheet({
    runId,
    selectedLineIds,
    unpaidCount,
    onClose,
}: {
    runId: string;
    selectedLineIds: string[];
    unpaidCount: number;
    onClose: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const [distribute, distributing] = useDistributeTipPoolMutation();

    const [totalPoolAmount, setTotalPoolAmount] = useState("");
    const [splitBy, setSplitBy] = useState<
        "EQUAL" | "DAYS_WORKED" | "HOURS_WORKED"
    >("EQUAL");
    const [mode, setMode] = useState<"ADD" | "REPLACE">("ADD");

    const targetCount =
        selectedLineIds.length > 0 ? selectedLineIds.length : unpaidCount;

    async function applyPool() {
        const val = Number(totalPoolAmount);
        if (!Number.isFinite(val) || val <= 0) {
            toast.error(t("invalidTip"));
            return;
        }
        try {
            await distribute({
                runId,
                totalPoolAmount: val,
                splitBy,
                mode,
                ...(selectedLineIds.length > 0
                    ? { lineIds: selectedLineIds }
                    : {}),
            }).unwrap();
            toast.success(t("tipPoolSuccess"));
            onClose();
        } catch (err) {
            toast.fromUnknown(err, t("tipSaveFailed"));
        }
    }

    return (
        <PayrollSideSheet
            icon={<Coins className="size-4" />}
            title={t("tipPoolTitle")}
            subtitle={t("tipPoolDesc", { count: targetCount })}
            onClose={onClose}
            footer={
                <>
                    <Button type="button" variant="ghost" onClick={onClose}>
                        {t("cancel")}
                    </Button>
                    <Button
                        type="button"
                        disabled={distributing.isLoading}
                        onClick={() => void applyPool()}
                    >
                        {distributing.isLoading
                            ? t("saving")
                            : t("applyTipPoolBtn")}
                    </Button>
                </>
            }
        >
            <div className="space-y-3.5 text-[12px]">
                <label className="block space-y-1.5">
                    <span className="font-medium text-foreground">
                        {t("totalTipPoolEtb")}
                    </span>
                    <Input
                        type="number"
                        min={1}
                        step="1"
                        autoFocus
                        value={totalPoolAmount}
                        onChange={e => setTotalPoolAmount(e.target.value)}
                        className="h-10"
                        placeholder="5000"
                    />
                </label>

                <div className="space-y-1.5">
                    <span className="font-medium text-foreground">
                        {t("splitRuleLabel")}
                    </span>
                    <Select
                        value={splitBy}
                        onValueChange={v =>
                            setSplitBy(
                                v as "EQUAL" | "DAYS_WORKED" | "HOURS_WORKED",
                            )
                        }
                    >
                        <SelectTrigger className="h-10 w-full rounded-xl border-hairline bg-background text-[13px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="EQUAL">
                                {t("splitEqual")}
                            </SelectItem>
                            <SelectItem value="DAYS_WORKED">
                                {t("splitByDays")}
                            </SelectItem>
                            <SelectItem value="HOURS_WORKED">
                                {t("splitByHours")}
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="space-y-1.5">
                    <span className="font-medium text-foreground">
                        {t("tipModeLabel")}
                    </span>
                    <Select
                        value={mode}
                        onValueChange={v => setMode(v as "ADD" | "REPLACE")}
                    >
                        <SelectTrigger className="h-10 w-full rounded-xl border-hairline bg-background text-[13px]">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            <SelectItem value="ADD">
                                {t("tipModeAdd")}
                            </SelectItem>
                            <SelectItem value="REPLACE">
                                {t("tipModeReplace")}
                            </SelectItem>
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </PayrollSideSheet>
    );
}
