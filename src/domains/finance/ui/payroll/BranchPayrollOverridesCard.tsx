"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Banknote } from "lucide-react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useAppSelector } from "@/context/hooks";
import { useListBranchesQuery } from "@/context/services/branchesApi";
import {
    useGetPayrollSettingsQuery,
    useUpdatePayrollSettingsMutation,
    type CalendarPreference,
    type PayrollMode,
} from "@/context/services/payrollApi";
import { toast } from "@/lib/toast";

/**
 * Branch override controls for Calendar Preference & Payroll Mode inside Settings.
 * Null override inherits TenantSettings defaults.
 */
export default function BranchPayrollOverridesCard() {
    const t = useTranslations("financeExtra.payroll");
    const session = useAppSelector(state => state.identity.session);
    const isOwner =
        session?.roleCode === "OWNER_ADMIN" || session?.roleCode === "OWNER";

    const { data: branchesRes } = useListBranchesQuery(undefined, {
        skip: !isOwner,
    });
    const branches = useMemo(
        () => branchesRes?.data ?? [],
        [branchesRes?.data],
    );

    const [selectedBranchId, setSelectedBranchId] = useState<string>("");
    useEffect(() => {
        if (!selectedBranchId) {
            if (isOwner && branches.length > 0) {
                setSelectedBranchId(session?.branchId || branches[0].id);
            } else if (!isOwner && session?.branchId) {
                setSelectedBranchId(session.branchId);
            }
        }
    }, [branches, isOwner, selectedBranchId, session?.branchId]);

    const effectiveBranchId = isOwner
        ? selectedBranchId || undefined
        : session?.branchId || undefined;

    const { data: settingsRes, isFetching } = useGetPayrollSettingsQuery(
        effectiveBranchId ? { branchId: effectiveBranchId } : undefined,
        { skip: !effectiveBranchId },
    );
    const [updateSettings, saving] = useUpdatePayrollSettingsMutation();

    const s = settingsRes?.data;

    async function saveOverride(patch: {
        calendarPreferenceOverride?: CalendarPreference | null;
        payrollModeOverride?: PayrollMode | null;
    }) {
        if (!effectiveBranchId) return;
        try {
            await updateSettings({
                branchId: effectiveBranchId,
                ...patch,
            }).unwrap();
            toast.success(t("settingsSaved"));
        } catch (err) {
            toast.fromUnknown(err, t("settingsSaveError"));
        }
    }

    if (!effectiveBranchId) return null;

    const calValue: CalendarPreference | "INHERIT" =
        s?.branchCalendarPreferenceOverride ?? "INHERIT";
    const modeValue: PayrollMode | "INHERIT" =
        s?.branchPayrollModeOverride ?? "INHERIT";

    const tenantCalShort =
        s?.tenantCalendarPreference === "GREGORIAN"
            ? t("calendarGregorianShort")
            : t("calendarEthiopianShort");
    const tenantModeShort =
        s?.tenantPayrollMode === "ETHIOPIAN_TAX"
            ? t("modeEthiopianTaxShort")
            : t("modeSimpleNetShort");

    const effectiveCal =
        calValue === "INHERIT"
            ? (s?.tenantCalendarPreference ?? "ETHIOPIAN")
            : calValue;
    const effectiveMode =
        modeValue === "INHERIT"
            ? (s?.tenantPayrollMode ?? "SIMPLE_NET")
            : modeValue;

    const disabled = isFetching || saving.isLoading;

    return (
        <section className="space-y-3 rounded-xl border border-hairline bg-card p-3 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                    <Banknote className="size-3.5 shrink-0 text-muted-foreground" />
                    <h2 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                        {t("branchOverrideHeading", {
                            branch: s?.branchName || t("thisBranch"),
                        })}
                    </h2>
                </div>
                {isOwner && branches.length > 1 ? (
                    <Select
                        value={selectedBranchId}
                        onValueChange={setSelectedBranchId}
                    >
                        <SelectTrigger
                            aria-label={t("branchFilterAria")}
                            className="h-8 w-auto min-w-[10rem] rounded-lg border-hairline text-[12px]"
                        >
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                            {branches.map(b => (
                                <SelectItem key={b.id} value={b.id}>
                                    {b.name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                ) : null}
            </div>
            <p className="text-[11px] text-muted-foreground">
                {t("branchOverridesDesc")}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 text-[11px] text-muted-foreground sm:text-[12px]">
                    <span className="font-medium text-foreground">
                        {t("calendarOverrideLabel")}
                    </span>
                    <Select
                        disabled={disabled}
                        value={calValue}
                        onValueChange={val => {
                            void saveOverride({
                                calendarPreferenceOverride:
                                    val === "INHERIT"
                                        ? null
                                        : (val as CalendarPreference),
                            });
                        }}
                    >
                        <SelectTrigger className="h-10 w-full rounded-xl border-hairline text-[12px] sm:text-[13px]">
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
                    <p className="text-[10px] leading-relaxed text-muted-foreground sm:text-[11px]">
                        {effectiveCal === "ETHIOPIAN"
                            ? t("calendarChoiceHelpEth")
                            : t("calendarChoiceHelpGreg")}
                    </p>
                </div>

                <div className="space-y-1.5 text-[11px] text-muted-foreground sm:text-[12px]">
                    <span className="font-medium text-foreground">
                        {t("payrollModeOverrideLabel")}
                    </span>
                    <Select
                        disabled={disabled}
                        value={modeValue}
                        onValueChange={val => {
                            void saveOverride({
                                payrollModeOverride:
                                    val === "INHERIT"
                                        ? null
                                        : (val as PayrollMode),
                            });
                        }}
                    >
                        <SelectTrigger className="h-10 w-full rounded-xl border-hairline text-[12px] sm:text-[13px]">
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
                    <p className="text-[10px] leading-relaxed text-muted-foreground sm:text-[11px]">
                        {effectiveMode === "ETHIOPIAN_TAX"
                            ? t("payrollChoiceHelpTax")
                            : t("payrollChoiceHelpSimple")}
                    </p>
                </div>
            </div>
        </section>
    );
}
