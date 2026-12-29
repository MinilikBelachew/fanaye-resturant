"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Banknote, Trash2 } from "lucide-react";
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
    useListPayrollAdvancesQuery,
} from "@/context/services/payrollApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { formatEtb } from "./payrollPeriod";

export default function PayrollAdvancesPanel({
    branchId,
    branchLabel,
}: {
    branchId?: string;
    branchLabel: string;
}) {
    const t = useTranslations("financeExtra.payroll");
    const { data: staffRes } = useListAdminStaffQuery();
    const { data: advancesRes, isLoading } = useListPayrollAdvancesQuery(
        branchId ? { branchId } : undefined,
    );
    const [createAdvance, creating] = useCreatePayrollAdvanceMutation();
    const [cancelAdvance, cancelling] = useCancelPayrollAdvanceMutation();

    const staffList = staffRes?.data ?? [];
    const advances = useMemo(
        () => advancesRes?.data ?? [],
        [advancesRes?.data],
    );

    const [membershipId, setMembershipId] = useState("");
    const [amount, setAmount] = useState("");
    const [payMethod, setPayMethod] = useState<"CASH" | "BANK">("CASH");
    const [givenDate, setGivenDate] = useState(() =>
        new Date().toISOString().slice(0, 10),
    );
    const [notes, setNotes] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("ALL");

    const stats = useMemo(() => {
        let openTotal = 0;
        let openCount = 0;
        let appliedTotal = 0;
        let settledTotal = 0;
        for (const a of advances) {
            if (a.status === "OPEN") {
                openTotal += a.amount;
                openCount += 1;
            } else if (a.status === "APPLIED") {
                appliedTotal += a.amount;
            } else if (a.status === "SETTLED") {
                settledTotal += a.amount;
            }
        }
        return { openTotal, openCount, appliedTotal, settledTotal };
    }, [advances]);

    const visibleAdvances = useMemo(() => {
        if (statusFilter === "ALL") return advances;
        return advances.filter(a => a.status === statusFilter);
    }, [advances, statusFilter]);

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

    function advanceBadgeClass(status: string) {
        switch (status) {
            case "SETTLED":
                return "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
            case "APPLIED":
                return "bg-amber-500/10 text-amber-800 dark:text-amber-300";
            case "CANCELLED":
                return "bg-destructive/10 text-destructive";
            default:
                return "bg-brand-soft text-foreground";
        }
    }

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-hairline bg-card px-4 py-3.5">
                    <p className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        {t("advancesOpenKpi")}
                    </p>
                    <p className="mt-1.5 text-[20px] font-semibold tabular-nums text-foreground">
                        {formatEtb(stats.openTotal)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {t("advancesPendingCount", { count: stats.openCount })}
                    </p>
                </div>
                <div className="rounded-2xl border border-hairline bg-card px-4 py-3.5">
                    <p className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        {t("advancesAppliedKpi")}
                    </p>
                    <p className="mt-1.5 text-[20px] font-semibold tabular-nums text-amber-700 dark:text-amber-300">
                        {formatEtb(stats.appliedTotal)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {t("advancesAppliedHint")}
                    </p>
                </div>
                <div className="rounded-2xl border border-hairline bg-card px-4 py-3.5">
                    <p className="text-[11px] uppercase tracking-[0.06em] text-muted-foreground">
                        {t("advancesSettledKpi")}
                    </p>
                    <p className="mt-1.5 text-[20px] font-semibold tabular-nums text-emerald-700 dark:text-emerald-300">
                        {formatEtb(stats.settledTotal)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {branchLabel}
                    </p>
                </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
                <section className="space-y-3 rounded-2xl border border-hairline bg-card p-4 lg:col-span-5">
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-8 items-center justify-center rounded-xl bg-brand-soft text-primary">
                            <Banknote className="size-4" />
                        </div>
                        <div>
                            <h3 className="text-[14px] font-semibold text-foreground">
                                {t("recordAdvanceHeading")}
                            </h3>
                            <p className="text-[11px] text-muted-foreground">
                                {t("advancesSheetDesc")}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-3 pt-1 text-[12px]">
                        <div className="space-y-1">
                            <span className="font-medium text-foreground">
                                {t("colPerson")}
                            </span>
                            <Select
                                value={membershipId}
                                onValueChange={setMembershipId}
                            >
                                <SelectTrigger className="h-10 w-full rounded-xl border-hairline bg-background text-[13px]">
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

                        <div className="grid grid-cols-2 gap-2.5">
                            <label className="space-y-1">
                                <span className="font-medium text-foreground">
                                    {t("amountEtbLabel")}
                                </span>
                                <Input
                                    type="number"
                                    min={1}
                                    step="1"
                                    value={amount}
                                    onChange={e => setAmount(e.target.value)}
                                    className="h-10"
                                    placeholder="500"
                                />
                            </label>
                            <div className="space-y-1">
                                <span className="font-medium text-foreground">
                                    {t("methodLabel")}
                                </span>
                                <Select
                                    value={payMethod}
                                    onValueChange={v =>
                                        setPayMethod(v as "CASH" | "BANK")
                                    }
                                >
                                    <SelectTrigger className="h-10 w-full rounded-xl border-hairline bg-background text-[13px]">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent className="rounded-xl">
                                        <SelectItem value="CASH">
                                            CASH
                                        </SelectItem>
                                        <SelectItem value="BANK">
                                            BANK
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <label className="space-y-1">
                                <span className="font-medium text-foreground">
                                    {t("givenDateLabel")}
                                </span>
                                <Input
                                    type="date"
                                    value={givenDate}
                                    onChange={e => setGivenDate(e.target.value)}
                                    className="h-10"
                                />
                            </label>
                            <label className="space-y-1">
                                <span className="font-medium text-foreground">
                                    {t("notesLabel")}
                                </span>
                                <Input
                                    value={notes}
                                    onChange={e => setNotes(e.target.value)}
                                    className="h-10"
                                    placeholder={t("notesPlaceholder")}
                                />
                            </label>
                        </div>

                        <Button
                            type="button"
                            className="w-full"
                            disabled={creating.isLoading}
                            onClick={() => void submit()}
                        >
                            {creating.isLoading
                                ? t("saving")
                                : t("recordAdvanceBtn")}
                        </Button>
                    </div>
                </section>

                <section className="space-y-3 rounded-2xl border border-hairline bg-card p-4 lg:col-span-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h3 className="text-[14px] font-semibold text-foreground">
                                {t("recentAdvancesHeading")}
                            </h3>
                            <p className="text-[11px] text-muted-foreground">
                                {branchLabel}
                            </p>
                        </div>
                        <div className="flex rounded-lg border border-hairline p-0.5 text-[11px]">
                            {(
                                ["ALL", "OPEN", "APPLIED", "SETTLED"] as const
                            ).map(status => (
                                <button
                                    key={status}
                                    type="button"
                                    onClick={() => setStatusFilter(status)}
                                    className={cn(
                                        "rounded-md px-2.5 py-1 font-medium transition-colors cursor-pointer",
                                        statusFilter === status
                                            ? "bg-secondary text-foreground"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    {status === "ALL"
                                        ? t("advancesFilterAll")
                                        : status}
                                </button>
                            ))}
                        </div>
                    </div>

                    {isLoading ? (
                        <p className="py-8 text-center text-[12px] text-muted-foreground">
                            {t("loading")}
                        </p>
                    ) : visibleAdvances.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-hairline py-10 text-center text-[12px] text-muted-foreground">
                            {t("noAdvancesYet")}
                        </p>
                    ) : (
                        <div className="space-y-2">
                            {visibleAdvances.map(adv => (
                                <div
                                    key={adv.id}
                                    className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-background/50 px-3.5 py-2.5 text-[12px]"
                                >
                                    <div className="min-w-0">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-semibold text-foreground">
                                                {adv.staffName}
                                            </span>
                                            <span
                                                className={cn(
                                                    "rounded-md px-1.5 py-0.5 text-[10px] font-medium",
                                                    advanceBadgeClass(
                                                        adv.status,
                                                    ),
                                                )}
                                            >
                                                {adv.status}
                                            </span>
                                            {adv.branchName ? (
                                                <span className="text-[11px] text-muted-foreground">
                                                    {adv.branchName}
                                                </span>
                                            ) : null}
                                        </div>
                                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                                            {adv.givenDate} · {adv.payMethod}
                                            {adv.notes ? ` · ${adv.notes}` : ""}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        <span className="text-[13px] font-semibold tabular-nums text-foreground">
                                            {formatEtb(adv.amount)}
                                        </span>
                                        {adv.status === "OPEN" ? (
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                className="size-8 p-0 text-destructive hover:bg-destructive/10"
                                                disabled={cancelling.isLoading}
                                                onClick={() =>
                                                    void onCancelAdvance(adv.id)
                                                }
                                                aria-label={t("cancel")}
                                            >
                                                <Trash2 className="size-3.5" />
                                            </Button>
                                        ) : null}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
