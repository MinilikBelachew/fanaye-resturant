import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useListPaymentBankCatalogQuery } from "@/context/services/paymentBanksApi";
import { formatEtb } from "@/lib/money";
import {
    FALLBACK_PAYMENT_BANK_KEYS,
    paymentBankLabel,
} from "@/lib/paymentBanks";
import type { useStaffHr } from "./useStaffHr";

export default function StaffHrSection({
    hr,
}: {
    hr: ReturnType<typeof useStaffHr>;
}) {
    const t = useTranslations("managerStaffDetail");
    const tBanks = useTranslations("paymentBanks");
    const { data: bankCatalogRes } = useListPaymentBankCatalogQuery();
    const {
        hrForm,
        setHrForm,
        overrideDraft,
        setOverrideDraft,
        balancesRes,
        payHistoryRes,
        updatingStaff,
        onSaveHr,
    } = hr;

    const bankOptions = (() => {
        const active = bankCatalogRes?.data?.filter(b => b.active) ?? [];
        const base =
            active.length > 0
                ? active.map(b => ({
                      key: b.key,
                      label: paymentBankLabel(
                          b.key,
                          { [b.key.toLowerCase()]: b.label },
                          tBanks,
                      ),
                  }))
                : FALLBACK_PAYMENT_BANK_KEYS.map(key => ({
                      key,
                      label: paymentBankLabel(key, undefined, tBanks),
                  }));
        const current = hrForm.bankName.trim();
        if (
            current &&
            !base.some(
                o =>
                    o.label.toLowerCase() === current.toLowerCase() ||
                    o.key.toLowerCase() === current.toLowerCase(),
            )
        ) {
            return [{ key: current, label: current }, ...base];
        }
        return base;
    })();
    return (
        <>
            <form
                onSubmit={onSaveHr}
                className="space-y-3 rounded-2xl border border-hairline bg-card p-4"
            >
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h3 className="text-[14px] font-medium text-foreground">
                            {t("sectionHr")}
                        </h3>
                        <p className="text-[12px] text-slate-gray">
                            {t("sectionHrHint")}
                        </p>
                    </div>
                    <Button
                        type="submit"
                        size="sm"
                        className="h-8 rounded-full text-[12px]"
                        disabled={updatingStaff.isLoading}
                    >
                        {updatingStaff.isLoading ? (
                            <RestorchSpinner className="size-3.5 " />
                        ) : null}
                        {t("saveHr")}
                    </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <HrField
                        label={t("hrEmployeeCode")}
                        value={hrForm.employeeCode}
                        onChange={v =>
                            setHrForm(s => ({ ...s, employeeCode: v }))
                        }
                    />
                    <HrField
                        label={t("hrJobTitle")}
                        value={hrForm.jobTitle}
                        onChange={v => setHrForm(s => ({ ...s, jobTitle: v }))}
                    />
                    <div className="space-y-1 text-[12px]">
                        <span className="font-medium text-slate-gray">
                            {t("hrEmploymentType")}
                        </span>
                        <Select
                            value={hrForm.employmentType || undefined}
                            onValueChange={v =>
                                setHrForm(s => ({ ...s, employmentType: v }))
                            }
                        >
                            <SelectTrigger className="h-10 w-full rounded-xl border-hairline text-[13px] shadow-none">
                                <SelectValue placeholder={t("hrPick")} />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                {[
                                    "FULL_TIME",
                                    "PART_TIME",
                                    "CONTRACT",
                                    "CASUAL",
                                ].map(v => (
                                    <SelectItem key={v} value={v}>
                                        {t(`employmentTypes.${v}`)}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1 text-[12px]">
                        <span className="font-medium text-slate-gray">
                            {t("hrPayType")}
                        </span>
                        <Select
                            value={hrForm.payType || undefined}
                            onValueChange={v =>
                                setHrForm(s => ({ ...s, payType: v }))
                            }
                        >
                            <SelectTrigger className="h-10 w-full rounded-xl border-hairline text-[13px] shadow-none">
                                <SelectValue placeholder={t("hrPick")} />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                <SelectItem value="SALARY">
                                    {t("payTypes.SALARY")}
                                </SelectItem>
                                <SelectItem value="HOURLY">
                                    {t("payTypes.HOURLY")}
                                </SelectItem>
                                <SelectItem value="DAILY">
                                    {t("payTypes.DAILY")}
                                </SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <HrField
                        label={t("hrBasePay")}
                        value={hrForm.basePay}
                        onChange={v => setHrForm(s => ({ ...s, basePay: v }))}
                        type="number"
                        hint={
                            hrForm.basePay
                                ? `${formatEtb(Number(hrForm.basePay) || 0)} ${
                                      hrForm.payType === "HOURLY"
                                          ? t("payUnitHourly")
                                          : hrForm.payType === "DAILY"
                                            ? t("payUnitDaily")
                                            : t("payUnitMonthly")
                                  }`
                                : hrForm.payType === "HOURLY"
                                  ? t("payHintHourly")
                                  : hrForm.payType === "DAILY"
                                    ? t("payHintDaily")
                                    : t("payHintMonthly")
                        }
                    />
                    <HrField
                        label={t("hrHireDate")}
                        value={hrForm.hireDate}
                        onChange={v => setHrForm(s => ({ ...s, hireDate: v }))}
                        type="date"
                    />
                    <HrField
                        label={t("hrProbationEnd")}
                        value={hrForm.probationEndDate}
                        onChange={v =>
                            setHrForm(s => ({ ...s, probationEndDate: v }))
                        }
                        type="date"
                    />
                    <HrField
                        label={t("hrEmergencyName")}
                        value={hrForm.emergencyContactName}
                        onChange={v =>
                            setHrForm(s => ({
                                ...s,
                                emergencyContactName: v,
                            }))
                        }
                    />
                    <HrField
                        label={t("hrEmergencyPhone")}
                        value={hrForm.emergencyContactPhone}
                        onChange={v =>
                            setHrForm(s => ({
                                ...s,
                                emergencyContactPhone: v,
                            }))
                        }
                    />
                    <div className="space-y-1 text-[12px]">
                        <span className="font-medium text-slate-gray">
                            {t("hrBankName")}
                        </span>
                        <Select
                            value={hrForm.bankName || undefined}
                            onValueChange={v =>
                                setHrForm(s => ({
                                    ...s,
                                    bankName: v,
                                }))
                            }
                        >
                            <SelectTrigger className="h-10 w-full rounded-xl border-hairline text-[13px] shadow-none">
                                <SelectValue placeholder={t("hrPick")} />
                            </SelectTrigger>
                            <SelectContent className="rounded-xl">
                                {bankOptions.map(opt => (
                                    <SelectItem key={opt.key} value={opt.label}>
                                        {opt.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <HrField
                        label={t("hrBankAccount")}
                        value={hrForm.bankAccountNumber}
                        onChange={v =>
                            setHrForm(s => ({
                                ...s,
                                bankAccountNumber: v,
                            }))
                        }
                    />
                    <HrField
                        label={t("hrTinNumber")}
                        value={hrForm.tinNumber}
                        onChange={v =>
                            setHrForm(s => ({
                                ...s,
                                tinNumber: v,
                            }))
                        }
                    />
                    <label className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-background px-3 py-2 text-[12px] sm:col-span-2 lg:col-span-3">
                        <span>
                            <span className="font-medium text-foreground">
                                {t("hrPensionExempt")}
                            </span>
                            <span className="block text-[11px] text-slate-gray">
                                {t("hrPensionExemptHint")}
                            </span>
                        </span>
                        <input
                            type="checkbox"
                            checked={hrForm.pensionExempt}
                            onChange={e =>
                                setHrForm(s => ({
                                    ...s,
                                    pensionExempt: e.target.checked,
                                }))
                            }
                            className="size-4 accent-primary"
                        />
                    </label>
                    <div className="space-y-2 sm:col-span-2 lg:col-span-3">
                        <p className="text-[12px] font-medium text-slate-gray">
                            {t("hrLeaveBalances")}
                        </p>
                        <p className="text-[11px] text-slate-gray">
                            {t("hrLeaveOverrideHint")}
                        </p>
                        <div className="overflow-hidden rounded-xl border border-hairline">
                            <table className="w-full text-left text-[12px]">
                                <thead className="bg-surface-ivory text-slate-gray">
                                    <tr>
                                        <th className="px-3 py-2 font-medium">
                                            {t("hrLeaveType")}
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            {t("hrLeaveDefault")}
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            {t("hrLeaveOverride")}
                                        </th>
                                        <th className="px-3 py-2 font-medium">
                                            {t("hrLeaveRemaining")}
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {(balancesRes?.data ?? []).map(row => (
                                        <tr
                                            key={row.leaveTypeId}
                                            className="border-t border-hairline"
                                        >
                                            <td className="px-3 py-2 font-medium">
                                                {row.leaveTypeName}
                                            </td>
                                            <td className="px-3 py-2 tabular-nums">
                                                {row.defaultDays ?? 0}
                                            </td>
                                            <td className="px-3 py-2">
                                                <input
                                                    type="number"
                                                    min={0}
                                                    step="0.5"
                                                    value={
                                                        overrideDraft[
                                                            row.leaveTypeId
                                                        ] ??
                                                        String(
                                                            row.defaultDays ??
                                                                0,
                                                        )
                                                    }
                                                    onChange={e =>
                                                        setOverrideDraft(s => ({
                                                            ...s,
                                                            [row.leaveTypeId]:
                                                                e.target.value,
                                                        }))
                                                    }
                                                    className="h-9 w-24 rounded-lg border border-hairline bg-background px-2 text-[13px]"
                                                />
                                            </td>
                                            <td className="px-3 py-2 tabular-nums">
                                                {row.balanceDays}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                    <label className="space-y-1 text-[12px] sm:col-span-2 lg:col-span-3">
                        <span className="font-medium text-slate-gray">
                            {t("hrNotes")}
                        </span>
                        <textarea
                            value={hrForm.hrNotes}
                            onChange={e =>
                                setHrForm(s => ({
                                    ...s,
                                    hrNotes: e.target.value,
                                }))
                            }
                            rows={2}
                            className="w-full rounded-xl border border-hairline bg-background px-3 py-2 text-[13px]"
                        />
                    </label>
                </div>
            </form>

            <section className="rounded-2xl border border-hairline bg-card p-4">
                <h3 className="text-[12px] font-medium uppercase tracking-[0.08em] text-slate-gray">
                    {t("payHistoryTitle")}
                </h3>
                <p className="mt-1 text-[11px] text-slate-gray">
                    {t("payHistoryHint")}
                </p>
                {(payHistoryRes?.data?.length ?? 0) === 0 ? (
                    <p className="mt-3 text-[13px] text-muted-foreground">
                        {t("payHistoryEmpty")}
                    </p>
                ) : (
                    <div className="mt-3 overflow-x-auto">
                        <table className="w-full text-left text-[12px]">
                            <thead className="text-slate-gray">
                                <tr>
                                    <th className="px-2 py-1.5 font-medium">
                                        {t("colPeriod")}
                                    </th>
                                    <th className="px-2 py-1.5 font-medium text-right">
                                        {t("colBase")}
                                    </th>
                                    <th className="px-2 py-1.5 font-medium text-right">
                                        {t("colOt")}
                                    </th>
                                    <th className="px-2 py-1.5 font-medium text-right">
                                        {t("colNet")}
                                    </th>
                                    <th className="px-2 py-1.5 font-medium">
                                        {t("colMethod")}
                                    </th>
                                </tr>
                            </thead>
                            <tbody>
                                {(payHistoryRes?.data ?? []).map(row => (
                                    <tr
                                        key={row.id}
                                        className="border-t border-hairline"
                                    >
                                        <td className="px-2 py-2">
                                            {row.runLabel ||
                                                `${row.periodStart} – ${row.periodEnd}`}
                                        </td>
                                        <td className="px-2 py-2 text-right tabular-nums">
                                            {formatEtb(row.baseGross)}
                                        </td>
                                        <td className="px-2 py-2 text-right tabular-nums">
                                            {row.otAmount > 0
                                                ? formatEtb(row.otAmount)
                                                : "—"}
                                        </td>
                                        <td className="px-2 py-2 text-right font-medium tabular-nums">
                                            {formatEtb(row.net)}
                                        </td>
                                        <td className="px-2 py-2 text-muted-foreground">
                                            {row.payMethod || "—"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </>
    );
}
function HrField({
    label,
    value,
    onChange,
    type = "text",
    hint,
}: {
    label: string;
    value: string;
    onChange: (v: string) => void;
    type?: string;
    hint?: string;
}) {
    return (
        <label className="space-y-1 text-[12px]">
            <span className="font-medium text-slate-gray">{label}</span>
            <input
                type={type}
                value={value}
                onChange={e => onChange(e.target.value)}
                className="h-10 w-full rounded-xl border border-hairline bg-background px-3 text-[13px]"
            />
            {hint ? (
                <span className="text-[11px] text-slate-gray">{hint}</span>
            ) : null}
        </label>
    );
}
