"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Coins, PencilLine, Settings2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    useUpdatePayrollLineMutation,
    useUpdatePayrollSettingsMutation,
    type CalendarPreference,
    type PayrollEffectiveSettings,
    type PayrollLine,
    type PayrollMode,
} from "@/context/services/payrollApi";
import { toast } from "@/lib/toast";
import { formatEtb, previewLineTaxTotals } from "./payrollPeriod";

export function PayrollSideSheet({
    icon,
    title,
    subtitle,
    onClose,
    children,
    footer,
}: {
    icon: ReactNode;
    title: string;
    subtitle: string;
    onClose: () => void;
    children: ReactNode;
    footer: ReactNode;
}) {
    useEffect(() => {
        function onKeyDown(e: KeyboardEvent) {
            if (e.key === "Escape") onClose();
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [onClose]);

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]">
            <div className="flex-1" onClick={onClose} aria-hidden />
            <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-hairline bg-card shadow-2xl">
                <div className="flex shrink-0 items-center justify-between border-b border-hairline px-5 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-primary">
                            {icon}
                        </div>
                        <div className="min-w-0">
                            <h3 className="truncate text-[15px] font-semibold text-foreground">
                                {title}
                            </h3>
                            <p className="truncate text-[12px] text-muted-foreground">
                                {subtitle}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-2 text-muted-foreground transition-colors hover:bg-secondary cursor-pointer"
                        aria-label="Close"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                    {children}
                </div>

                <div className="flex shrink-0 items-center justify-end gap-2 border-t border-hairline px-5 py-4">
                    {footer}
                </div>
            </aside>
        </div>
    );
}

export function AddTipSheet({
    runId,
    line,
    onClose,
}: {
    runId: string;
    line: PayrollLine;
    onClose: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const [updateLine, updating] = useUpdatePayrollLineMutation();
    const [tipAmount, setTipAmount] = useState(
        line.tipAmount ? String(line.tipAmount) : "",
    );

    async function save() {
        const value = tipAmount === "" ? 0 : Number(tipAmount);
        if (Number.isNaN(value) || value < 0) {
            toast.error(t("invalidTip"));
            return;
        }
        try {
            await updateLine({
                runId,
                lineId: line.id,
                body: { tipAmount: value },
            }).unwrap();
            toast.success(
                value > 0 ? t("tipSaved") : t("tipCleared"),
                line.staffName,
            );
            onClose();
        } catch (err) {
            toast.fromUnknown(err, t("tipSaveFailed"));
        }
    }

    return (
        <PayrollSideSheet
            icon={<Coins className="size-4" />}
            title={t("addTipTitle")}
            subtitle={`${line.staffName} · ${t("addedToNetPay")}`}
            onClose={onClose}
            footer={
                <>
                    <Button type="button" variant="ghost" onClick={onClose}>
                        {t("cancel")}
                    </Button>
                    <Button
                        type="button"
                        disabled={updating.isLoading}
                        onClick={() => void save()}
                    >
                        {updating.isLoading ? t("saving") : t("saveTip")}
                    </Button>
                </>
            }
        >
            <label className="block space-y-1.5 text-[12px]">
                <span className="font-medium text-foreground">
                    {t("tipEtbLabel")}
                </span>
                <Input
                    type="number"
                    min={0}
                    step="1"
                    autoFocus
                    value={tipAmount}
                    onChange={e => setTipAmount(e.target.value)}
                    className="h-9"
                    placeholder="0"
                />
            </label>
        </PayrollSideSheet>
    );
}

export function LineEditSheet({
    runId,
    line,
    payrollMode,
    transportTaxExemptCap,
    onClose,
}: {
    runId: string;
    line: PayrollLine;
    payrollMode?: string | null;
    transportTaxExemptCap?: number;
    onClose: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const [updateLine, updating] = useUpdatePayrollLineMutation();

    const expectedComputedOt =
        line.otRate != null
            ? Math.round(line.otHours * line.otRate * 100) / 100
            : 0;
    const hasCustomOtOverride =
        line.otAmount > 0 &&
        (line.otRate == null || line.otAmount !== expectedComputedOt);

    const [transportAllowance, setTransportAllowance] = useState(
        line.transportAllowance ? String(line.transportAllowance) : "",
    );
    const [mealAllowance, setMealAllowance] = useState(
        line.mealAllowance ? String(line.mealAllowance) : "",
    );
    const [housingAllowance, setHousingAllowance] = useState(
        line.housingAllowance ? String(line.housingAllowance) : "",
    );
    const [bonusAmount, setBonusAmount] = useState(
        line.bonusAmount ? String(line.bonusAmount) : "",
    );
    const [otHours, setOtHours] = useState(String(line.otHours || ""));
    const [otRate, setOtRate] = useState(
        line.otRate != null ? String(line.otRate) : "",
    );
    const [otAmount, setOtAmount] = useState(
        hasCustomOtOverride ? String(line.otAmount) : "",
    );
    const [otherDeductions, setOtherDeductions] = useState(() => {
        const val = line.otherDeductions ?? line.deductions;
        return val ? String(val) : "";
    });
    const [regularHours, setRegularHours] = useState(
        line.regularHours != null ? String(line.regularHours) : "",
    );
    const [workedDays, setWorkedDays] = useState(
        line.workedDays != null ? String(line.workedDays) : "",
    );
    const [notes, setNotes] = useState(line.notes ?? "");

    const computedPreview =
        otAmount === "" && Number(otHours || 0) > 0 && Number(otRate || 0) > 0
            ? Math.round(Number(otHours) * Number(otRate) * 100) / 100
            : null;

    const previewBaseGross =
        line.payType === "HOURLY" && regularHours !== ""
            ? Math.round(
                  (Number(regularHours) || 0) * (line.basePay ?? 0) * 100,
              ) / 100
            : line.payType === "DAILY" && workedDays !== ""
              ? Math.round(
                    ((Number(workedDays) || 0) + (line.paidLeaveDays ?? 0)) *
                        (line.basePay ?? 0) *
                        100,
                ) / 100
              : line.baseGross;

    const previewOtAmount =
        otAmount !== ""
            ? Math.max(0, Number(otAmount) || 0)
            : (computedPreview ??
              (Number(otHours || 0) === 0 ? 0 : line.otAmount));

    const taxPreview = previewLineTaxTotals({
        payrollMode,
        pensionExempt: line.pensionExempt,
        transportTaxExemptCap,
        baseGross: previewBaseGross,
        transportAllowance: Number(transportAllowance) || 0,
        mealAllowance: Number(mealAllowance) || 0,
        housingAllowance: Number(housingAllowance) || 0,
        bonusAmount: Number(bonusAmount) || 0,
        otAmount: previewOtAmount,
        tipAmount: line.tipAmount ?? 0,
        absenceDeduction: line.absenceDeduction ?? 0,
        advanceDeduction: line.advanceDeduction ?? 0,
        shortageDeduction: line.shortageDeduction ?? 0,
        otherDeductions: Number(otherDeductions) || 0,
    });

    const autoDeductionItems = [
        line.absenceDeduction
            ? `${t("absenceDeductionShort")} ${formatEtb(line.absenceDeduction)}`
            : null,
        line.advanceDeduction
            ? `${t("advanceDeductionShort")} ${formatEtb(line.advanceDeduction)}`
            : null,
        line.shortageDeduction
            ? `${t("shortageDeductionShort")} ${formatEtb(line.shortageDeduction)}`
            : null,
    ].filter(Boolean);

    async function save() {
        try {
            await updateLine({
                runId,
                lineId: line.id,
                body: {
                    ...(line.payType === "HOURLY" && regularHours !== ""
                        ? { regularHours: Number(regularHours) }
                        : {}),
                    ...(line.payType === "DAILY" && workedDays !== ""
                        ? {
                              workedDays: Math.max(
                                  0,
                                  Math.floor(Number(workedDays)),
                              ),
                          }
                        : {}),
                    transportAllowance:
                        transportAllowance === ""
                            ? 0
                            : Number(transportAllowance),
                    mealAllowance:
                        mealAllowance === "" ? 0 : Number(mealAllowance),
                    housingAllowance:
                        housingAllowance === "" ? 0 : Number(housingAllowance),
                    bonusAmount: bonusAmount === "" ? 0 : Number(bonusAmount),
                    otHours: otHours === "" ? 0 : Number(otHours),
                    ...(otRate !== "" ? { otRate: Number(otRate) } : {}),
                    ...(otAmount !== "" ? { otAmount: Number(otAmount) } : {}),
                    deductions:
                        otherDeductions === "" ? 0 : Number(otherDeductions),
                    notes,
                },
            }).unwrap();
            toast.success(t("lineUpdated"), line.staffName);
            onClose();
        } catch (err) {
            toast.fromUnknown(err, t("lineUpdateFailed"));
        }
    }

    return (
        <PayrollSideSheet
            icon={<PencilLine className="size-4" />}
            title={line.staffName}
            subtitle={`${t("colBase")} ${formatEtb(line.baseGross)} · ${t("otAndDeductions")}`}
            onClose={onClose}
            footer={
                <>
                    <Button type="button" variant="ghost" onClick={onClose}>
                        {t("cancel")}
                    </Button>
                    <Button
                        type="button"
                        disabled={updating.isLoading}
                        onClick={() => void save()}
                    >
                        {updating.isLoading ? t("saving") : t("save")}
                    </Button>
                </>
            }
        >
            {(line.openShiftCount ?? 0) > 0 ? (
                <p className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[12px] text-amber-800 dark:text-amber-300">
                    {t("openShiftEditHint", {
                        count: line.openShiftCount ?? 0,
                    })}
                </p>
            ) : null}

            {autoDeductionItems.length > 0 ? (
                <div className="rounded-xl border border-hairline bg-secondary/30 px-3 py-2 text-[11px] text-muted-foreground">
                    <span className="font-medium text-foreground">
                        {t("linkedDeductionsLabel")}:{" "}
                    </span>
                    {autoDeductionItems.join(" · ")}
                </div>
            ) : null}

            <div className="grid gap-3.5 sm:grid-cols-2">
                {line.payType === "HOURLY" ? (
                    <label className="space-y-1.5 text-[12px]">
                        <span className="font-medium text-muted-foreground">
                            {t("regularHours")}
                        </span>
                        <Input
                            type="number"
                            min={0}
                            step="0.25"
                            value={regularHours}
                            onChange={e => setRegularHours(e.target.value)}
                            className="h-9"
                        />
                    </label>
                ) : null}
                {line.payType === "DAILY" ? (
                    <label className="space-y-1.5 text-[12px]">
                        <span className="font-medium text-muted-foreground">
                            {t("workedDaysField")}
                        </span>
                        <Input
                            type="number"
                            min={0}
                            step="1"
                            value={workedDays}
                            onChange={e => setWorkedDays(e.target.value)}
                            className="h-9"
                        />
                    </label>
                ) : null}
                <label className="space-y-1.5 text-[12px]">
                    <span className="font-medium text-muted-foreground">
                        {t("otHours")}
                    </span>
                    <Input
                        type="number"
                        min={0}
                        step="0.25"
                        value={otHours}
                        onChange={e => setOtHours(e.target.value)}
                        className="h-9"
                    />
                </label>
                <label className="space-y-1.5 text-[12px]">
                    <span className="font-medium text-muted-foreground">
                        {t("otRate")}
                    </span>
                    <Input
                        type="number"
                        min={0}
                        step="1"
                        value={otRate}
                        onChange={e => setOtRate(e.target.value)}
                        className="h-9"
                        placeholder={t("otRatePlaceholder")}
                    />
                </label>
                <label className="space-y-1.5 text-[12px]">
                    <span className="font-medium text-muted-foreground">
                        {t("otAmountOverride")}
                    </span>
                    <Input
                        type="number"
                        min={0}
                        step="1"
                        value={otAmount}
                        onChange={e => setOtAmount(e.target.value)}
                        className="h-9"
                        placeholder={
                            computedPreview != null
                                ? formatEtb(computedPreview)
                                : t("optionalFixedEtb")
                        }
                    />
                </label>
                <label className="space-y-1.5 text-[12px] sm:col-span-2">
                    <span className="font-medium text-muted-foreground">
                        {t("otherDeductionsLabel")}
                    </span>
                    <Input
                        type="number"
                        min={0}
                        step="1"
                        value={otherDeductions}
                        onChange={e => setOtherDeductions(e.target.value)}
                        className="h-9"
                    />
                </label>
                <label className="space-y-1.5 text-[12px] sm:col-span-2">
                    <span className="font-medium text-muted-foreground">
                        {t("notesLabel")}
                    </span>
                    <Input
                        type="text"
                        maxLength={500}
                        value={notes}
                        onChange={e => setNotes(e.target.value)}
                        className="h-9"
                        placeholder={t("notesPlaceholder")}
                    />
                </label>
            </div>

            <div className="space-y-2.5 rounded-xl border border-hairline bg-secondary/20 p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {t("allowancesHeading")}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                    <label className="space-y-1 text-[12px]">
                        <span className="font-medium text-muted-foreground">
                            {t("transportAllowanceLabel")}
                        </span>
                        <Input
                            type="number"
                            min={0}
                            step="1"
                            value={transportAllowance}
                            onChange={e =>
                                setTransportAllowance(e.target.value)
                            }
                            className="h-9"
                            placeholder="0"
                        />
                    </label>
                    <label className="space-y-1 text-[12px]">
                        <span className="font-medium text-muted-foreground">
                            {t("mealAllowanceLabel")}
                        </span>
                        <Input
                            type="number"
                            min={0}
                            step="1"
                            value={mealAllowance}
                            onChange={e => setMealAllowance(e.target.value)}
                            className="h-9"
                            placeholder="0"
                        />
                    </label>
                    <label className="space-y-1 text-[12px]">
                        <span className="font-medium text-muted-foreground">
                            {t("housingAllowanceLabel")}
                        </span>
                        <Input
                            type="number"
                            min={0}
                            step="1"
                            value={housingAllowance}
                            onChange={e => setHousingAllowance(e.target.value)}
                            className="h-9"
                            placeholder="0"
                        />
                    </label>
                    <label className="space-y-1 text-[12px]">
                        <span className="font-medium text-muted-foreground">
                            {t("bonusAmountLabel")}
                        </span>
                        <Input
                            type="number"
                            min={0}
                            step="1"
                            value={bonusAmount}
                            onChange={e => setBonusAmount(e.target.value)}
                            className="h-9"
                            placeholder="0"
                        />
                    </label>
                </div>
            </div>

            <div className="space-y-1.5 rounded-xl border border-hairline bg-secondary/30 p-3.5 text-[12px]">
                <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                        {t("previewGross")}
                    </span>
                    <span className="font-medium tabular-nums">
                        {formatEtb(taxPreview.gross)}
                    </span>
                </div>
                {payrollMode === "ETHIOPIAN_TAX" ? (
                    <>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                {t("previewTaxable")}
                            </span>
                            <span className="tabular-nums">
                                {formatEtb(taxPreview.taxableIncome)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                {t("incomeTaxLabel")}
                            </span>
                            <span className="tabular-nums text-destructive">
                                −{formatEtb(taxPreview.incomeTax)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between">
                            <span className="text-muted-foreground">
                                {line.pensionExempt
                                    ? t("employeePensionExemptLabel")
                                    : t("employeePensionLabel")}
                            </span>
                            <span className="tabular-nums text-destructive">
                                −{formatEtb(taxPreview.employeePension)}
                            </span>
                        </div>
                        <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                            <span>{t("employerPensionLabel")}</span>
                            <span className="tabular-nums">
                                {formatEtb(taxPreview.employerPension)}
                            </span>
                        </div>
                    </>
                ) : null}
                <div className="flex items-center justify-between border-t border-hairline pt-2 font-semibold text-foreground">
                    <span>{t("previewEstimatedNet")}</span>
                    <span className="tabular-nums">
                        {formatEtb(taxPreview.net)}
                    </span>
                </div>
            </div>
        </PayrollSideSheet>
    );
}

export function PayrollSettingsModal({
    settings,
    isOwner,
    targetBranchId,
    onClose,
}: {
    settings: PayrollEffectiveSettings;
    isOwner: boolean;
    targetBranchId?: string;
    onClose: () => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const [updateSettings, saving] = useUpdatePayrollSettingsMutation();

    const [tenantCal, setTenantCal] = useState<CalendarPreference>(
        settings.tenantCalendarPreference,
    );
    const [tenantMode, setTenantMode] = useState<PayrollMode>(
        settings.tenantPayrollMode,
    );
    const [transportCap, setTransportCap] = useState(
        String(settings.transportTaxExemptCap ?? 600),
    );
    const [branchCalOverride, setBranchCalOverride] = useState<
        CalendarPreference | "INHERIT"
    >(settings.branchCalendarPreferenceOverride ?? "INHERIT");
    const [branchModeOverride, setBranchModeOverride] = useState<
        PayrollMode | "INHERIT"
    >(settings.branchPayrollModeOverride ?? "INHERIT");

    const hasBranchTarget = Boolean(targetBranchId || settings.branchId);

    const effectiveCal: CalendarPreference =
        hasBranchTarget && branchCalOverride !== "INHERIT"
            ? branchCalOverride
            : tenantCal;
    const effectiveMode: PayrollMode =
        hasBranchTarget && branchModeOverride !== "INHERIT"
            ? branchModeOverride
            : tenantMode;

    const tenantCalShort =
        tenantCal === "ETHIOPIAN"
            ? t("calendarEthiopianShort")
            : t("calendarGregorianShort");
    const tenantModeShort =
        tenantMode === "ETHIOPIAN_TAX"
            ? t("modeEthiopianTaxShort")
            : t("modeSimpleNetShort");

    async function save() {
        try {
            await updateSettings({
                ...(isOwner
                    ? {
                          calendarPreference: tenantCal,
                          payrollMode: tenantMode,
                          ...(transportCap !== "" &&
                          Number.isFinite(Number(transportCap))
                              ? {
                                    transportTaxExemptCap: Math.max(
                                        0,
                                        Number(transportCap),
                                    ),
                                }
                              : {}),
                      }
                    : {}),
                ...(hasBranchTarget
                    ? {
                          branchId:
                              targetBranchId || settings.branchId || undefined,
                          calendarPreferenceOverride:
                              branchCalOverride === "INHERIT"
                                  ? null
                                  : branchCalOverride,
                          payrollModeOverride:
                              branchModeOverride === "INHERIT"
                                  ? null
                                  : branchModeOverride,
                      }
                    : {}),
            }).unwrap();
            toast.success(t("settingsSaved"));
            onClose();
        } catch (err) {
            toast.fromUnknown(err, t("settingsSaveError"));
        }
    }

    return (
        <PayrollSideSheet
            icon={<Settings2 className="size-4" />}
            title={t("settingsTitle")}
            subtitle={t("settingsDesc")}
            onClose={onClose}
            footer={
                <>
                    <Button type="button" variant="ghost" onClick={onClose}>
                        {t("cancel")}
                    </Button>
                    <Button
                        type="button"
                        disabled={saving.isLoading}
                        onClick={() => void save()}
                    >
                        {saving.isLoading ? t("saving") : t("save")}
                    </Button>
                </>
            }
        >
            <div className="space-y-3 rounded-xl border border-hairline bg-secondary/25 p-4">
                <div className="flex items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("tenantDefaultsHeading")}
                    </p>
                    {!isOwner ? (
                        <span className="text-[10px] text-muted-foreground">
                            {t("tenantSummaryReadOnly")}
                        </span>
                    ) : null}
                </div>

                {isOwner ? (
                    <>
                        <div className="space-y-1.5 text-[12px]">
                            <span className="font-medium text-foreground">
                                {t("calendarLabel")}
                            </span>
                            <Select
                                value={tenantCal}
                                onValueChange={v =>
                                    setTenantCal(v as CalendarPreference)
                                }
                            >
                                <SelectTrigger className="h-10 w-full rounded-xl border-hairline bg-background text-[13px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="ETHIOPIAN">
                                        {t("calendarEthiopian")}
                                    </SelectItem>
                                    <SelectItem value="GREGORIAN">
                                        {t("calendarGregorian")}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-1.5 text-[12px]">
                            <span className="font-medium text-foreground">
                                {t("payrollModeLabel")}
                            </span>
                            <Select
                                value={tenantMode}
                                onValueChange={v =>
                                    setTenantMode(v as PayrollMode)
                                }
                            >
                                <SelectTrigger className="h-10 w-full rounded-xl border-hairline bg-background text-[13px]">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="rounded-xl">
                                    <SelectItem value="SIMPLE_NET">
                                        {t("modeSimpleNetShort")}
                                    </SelectItem>
                                    <SelectItem value="ETHIOPIAN_TAX">
                                        {t("modeEthiopianTaxShort")}
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {tenantMode === "ETHIOPIAN_TAX" ? (
                            <label className="block space-y-1.5 text-[12px]">
                                <span className="font-medium text-foreground">
                                    {t("transportCapLabel")}
                                </span>
                                <Input
                                    type="number"
                                    min={0}
                                    step="50"
                                    value={transportCap}
                                    onChange={e =>
                                        setTransportCap(e.target.value)
                                    }
                                    className="h-9 bg-background"
                                />
                                <p className="text-[11px] leading-relaxed text-muted-foreground">
                                    {t("transportCapHint")}
                                </p>
                            </label>
                        ) : null}
                    </>
                ) : (
                    <div className="grid grid-cols-2 gap-2 text-[12px]">
                        <div className="rounded-lg border border-hairline bg-background/60 px-3 py-2">
                            <p className="text-[10px] uppercase text-muted-foreground">
                                {t("calendarLabel")}
                            </p>
                            <p className="mt-0.5 font-medium text-foreground">
                                {tenantCalShort}
                            </p>
                        </div>
                        <div className="rounded-lg border border-hairline bg-background/60 px-3 py-2">
                            <p className="text-[10px] uppercase text-muted-foreground">
                                {t("payrollModeLabel")}
                            </p>
                            <p className="mt-0.5 font-medium text-foreground">
                                {tenantModeShort}
                            </p>
                        </div>
                    </div>
                )}
            </div>

            {hasBranchTarget ? (
                <div className="space-y-3.5 rounded-xl border border-hairline bg-secondary/25 p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t("branchOverrideHeading", {
                            branch: settings.branchName || t("thisBranch"),
                        })}
                    </p>

                    <div className="space-y-1.5 text-[12px]">
                        <span className="font-medium text-foreground">
                            {t("calendarOverrideLabel")}
                        </span>
                        <Select
                            value={branchCalOverride}
                            onValueChange={v =>
                                setBranchCalOverride(
                                    v as CalendarPreference | "INHERIT",
                                )
                            }
                        >
                            <SelectTrigger className="h-10 w-full rounded-xl border-hairline bg-background text-[13px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="INHERIT">
                                    {t("inheritShort", {
                                        value: tenantCalShort,
                                    })}
                                </SelectItem>
                                <SelectItem value="ETHIOPIAN">
                                    {t("calendarEthiopian")}
                                </SelectItem>
                                <SelectItem value="GREGORIAN">
                                    {t("calendarGregorian")}
                                </SelectItem>
                            </SelectContent>
                        </Select>
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                            {effectiveCal === "ETHIOPIAN"
                                ? t("calendarChoiceHelpEth")
                                : t("calendarChoiceHelpGreg")}
                        </p>
                    </div>

                    <div className="space-y-1.5 text-[12px]">
                        <span className="font-medium text-foreground">
                            {t("payrollModeOverrideLabel")}
                        </span>
                        <Select
                            value={branchModeOverride}
                            onValueChange={v =>
                                setBranchModeOverride(
                                    v as PayrollMode | "INHERIT",
                                )
                            }
                        >
                            <SelectTrigger className="h-10 w-full rounded-xl border-hairline bg-background text-[13px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="INHERIT">
                                    {t("inheritShort", {
                                        value: tenantModeShort,
                                    })}
                                </SelectItem>
                                <SelectItem value="SIMPLE_NET">
                                    {t("modeSimpleNetShort")}
                                </SelectItem>
                                <SelectItem value="ETHIOPIAN_TAX">
                                    {t("modeEthiopianTaxShort")}
                                </SelectItem>
                            </SelectContent>
                        </Select>
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                            {effectiveMode === "ETHIOPIAN_TAX"
                                ? t("payrollChoiceHelpTax")
                                : t("payrollChoiceHelpSimple")}
                        </p>
                    </div>
                </div>
            ) : (
                <p className="rounded-xl border border-dashed border-hairline px-3.5 py-3 text-[12px] text-muted-foreground">
                    {t("pickBranchToOverrideHint")}
                </p>
            )}
        </PayrollSideSheet>
    );
}
