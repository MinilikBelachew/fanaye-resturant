"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { CalendarClock, Play, Settings2 } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    usePrepareDuePayrollMutation,
    useUpdatePayrollSettingsMutation,
    type AutoDraftScope,
    type CalendarPreference,
    type PayrollEffectiveSettings,
    type PayrollMode,
} from "@/context/services/payrollApi";
import { toast } from "@/lib/toast";
import BranchPayrollOverridesCard from "./BranchPayrollOverridesCard";

export default function PayrollSettingsPanel({
    settings,
    isOwner,
    onPreparedRuns,
}: {
    settings: PayrollEffectiveSettings;
    isOwner: boolean;
    onPreparedRuns: (firstRunId?: string) => void;
}) {
    const t = useTranslations("financeExtra.payroll");
    const [updateSettings, saving] = useUpdatePayrollSettingsMutation();
    const [prepareDue, preparing] = usePrepareDuePayrollMutation();

    const [tenantCal, setTenantCal] = useState<CalendarPreference>(
        settings.tenantCalendarPreference,
    );
    const [tenantMode, setTenantMode] = useState<PayrollMode>(
        settings.tenantPayrollMode,
    );
    const [transportCap, setTransportCap] = useState(
        String(settings.transportTaxExemptCap ?? 600),
    );
    const [autoDraftEnabled, setAutoDraftEnabled] = useState(
        Boolean(settings.payrollAutoDraftEnabled),
    );
    const [leadDays, setLeadDays] = useState(
        String(settings.payrollAutoDraftLeadDays ?? 2),
    );
    const [autoScope, setAutoScope] = useState<AutoDraftScope>(
        settings.payrollAutoDraftScope ?? "PER_BRANCH",
    );

    useEffect(() => {
        setTenantCal(settings.tenantCalendarPreference);
        setTenantMode(settings.tenantPayrollMode);
        setTransportCap(String(settings.transportTaxExemptCap ?? 600));
        setAutoDraftEnabled(Boolean(settings.payrollAutoDraftEnabled));
        setLeadDays(String(settings.payrollAutoDraftLeadDays ?? 2));
        setAutoScope(settings.payrollAutoDraftScope ?? "PER_BRANCH");
    }, [settings]);

    async function saveDefaults() {
        try {
            await updateSettings({
                calendarPreference: tenantCal,
                payrollMode: tenantMode,
                ...(transportCap !== "" && Number.isFinite(Number(transportCap))
                    ? {
                          transportTaxExemptCap: Math.max(
                              0,
                              Number(transportCap),
                          ),
                      }
                    : {}),
                payrollAutoDraftEnabled: autoDraftEnabled,
                payrollAutoDraftLeadDays: Math.max(
                    0,
                    Math.min(10, Math.round(Number(leadDays) || 0)),
                ),
                payrollAutoDraftScope: autoScope,
            }).unwrap();
            toast.success(t("settingsSaved"));
        } catch (err) {
            toast.fromUnknown(err, t("settingsSaveError"));
        }
    }

    async function runAutoDraftNow() {
        try {
            const res = await prepareDue({}).unwrap();
            const created = res.data.createdCount;
            if (created > 0) {
                toast.success(t("prepareSuccessCount", { count: created }));
                onPreparedRuns(res.data.runs[0]?.id);
            } else {
                toast.info(t("prepareAlreadyUpToDate"));
            }
        } catch (err) {
            toast.fromUnknown(err, t("createError"));
        }
    }

    const tenantCalShort =
        tenantCal === "ETHIOPIAN"
            ? t("calendarEthiopianShort")
            : t("calendarGregorianShort");
    const tenantModeShort =
        tenantMode === "ETHIOPIAN_TAX"
            ? t("modeEthiopianTaxShort")
            : t("modeSimpleNetShort");

    return (
        <div className="grid gap-4 lg:grid-cols-2">
            <section className="space-y-4 rounded-2xl border border-hairline bg-card p-5">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <div className="flex size-8 items-center justify-center rounded-xl bg-brand-soft text-primary">
                            <Settings2 className="size-4" />
                        </div>
                        <div>
                            <h3 className="text-[14px] font-semibold text-foreground">
                                {t("tenantDefaultsHeading")}
                            </h3>
                            <p className="text-[11px] text-muted-foreground">
                                {t("settingsDesc")}
                            </p>
                        </div>
                    </div>
                    {!isOwner ? (
                        <span className="rounded-md bg-secondary px-2 py-0.5 text-[10px] text-muted-foreground">
                            {t("tenantSummaryReadOnly")}
                        </span>
                    ) : null}
                </div>

                {isOwner ? (
                    <div className="space-y-3.5 text-[12px]">
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1.5">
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

                            <div className="space-y-1.5">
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
                        </div>

                        {tenantMode === "ETHIOPIAN_TAX" ? (
                            <label className="block space-y-1.5">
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
                                    className="h-9 max-w-[14rem] bg-background"
                                />
                                <p className="text-[11px] text-muted-foreground">
                                    {t("transportCapHint")}
                                </p>
                            </label>
                        ) : null}

                        <div className="space-y-3 rounded-xl border border-hairline bg-secondary/25 p-3.5">
                            <div className="flex items-start justify-between gap-3">
                                <div className="flex items-start gap-2.5">
                                    <CalendarClock className="mt-0.5 size-4 shrink-0 text-primary" />
                                    <div>
                                        <p className="font-semibold text-foreground">
                                            {t("autoDraftHeading")}
                                        </p>
                                        <p className="text-[11px] text-muted-foreground">
                                            {t("autoDraftDesc")}
                                        </p>
                                    </div>
                                </div>
                                <Checkbox
                                    checked={autoDraftEnabled}
                                    onCheckedChange={checked =>
                                        setAutoDraftEnabled(Boolean(checked))
                                    }
                                    aria-label={t("autoDraftHeading")}
                                />
                            </div>

                            {autoDraftEnabled ? (
                                <div className="grid gap-3 pt-1 sm:grid-cols-2">
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-medium text-foreground">
                                            {t("autoDraftLeadLabel")}
                                        </span>
                                        <Select
                                            value={leadDays}
                                            onValueChange={setLeadDays}
                                        >
                                            <SelectTrigger className="h-9 w-full rounded-lg border-hairline bg-background text-[12px]">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-xl">
                                                <SelectItem value="0">
                                                    {t("leadDay0")}
                                                </SelectItem>
                                                <SelectItem value="1">
                                                    {t("leadDayN", { days: 1 })}
                                                </SelectItem>
                                                <SelectItem value="2">
                                                    {t("leadDayN", { days: 2 })}
                                                </SelectItem>
                                                <SelectItem value="3">
                                                    {t("leadDayN", { days: 3 })}
                                                </SelectItem>
                                                <SelectItem value="5">
                                                    {t("leadDayN", { days: 5 })}
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-1">
                                        <span className="text-[11px] font-medium text-foreground">
                                            {t("autoDraftScopeLabel")}
                                        </span>
                                        <Select
                                            value={autoScope}
                                            onValueChange={v =>
                                                setAutoScope(
                                                    v as AutoDraftScope,
                                                )
                                            }
                                        >
                                            <SelectTrigger className="h-9 w-full rounded-lg border-hairline bg-background text-[12px]">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent className="rounded-xl">
                                                <SelectItem value="PER_BRANCH">
                                                    {t("scopePerBranch")}
                                                </SelectItem>
                                                <SelectItem value="COMPANY_WIDE">
                                                    {t("scopeCompanyWide")}
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="gap-1.5"
                                disabled={preparing.isLoading}
                                onClick={() => void runAutoDraftNow()}
                            >
                                {preparing.isLoading ? (
                                    <RestorchSpinner className="size-3.5" />
                                ) : (
                                    <Play className="size-3.5" />
                                )}
                                {t("runAutoDraftNowBtn")}
                            </Button>

                            <Button
                                type="button"
                                disabled={saving.isLoading}
                                onClick={() => void saveDefaults()}
                            >
                                {saving.isLoading ? t("saving") : t("save")}
                            </Button>
                        </div>
                    </div>
                ) : (
                    <div className="grid grid-cols-2 gap-2.5 text-[12px]">
                        <div className="rounded-xl border border-hairline bg-background/60 px-3 py-2.5">
                            <p className="text-[10px] uppercase text-muted-foreground">
                                {t("calendarLabel")}
                            </p>
                            <p className="mt-0.5 font-medium text-foreground">
                                {tenantCalShort}
                            </p>
                        </div>
                        <div className="rounded-xl border border-hairline bg-background/60 px-3 py-2.5">
                            <p className="text-[10px] uppercase text-muted-foreground">
                                {t("payrollModeLabel")}
                            </p>
                            <p className="mt-0.5 font-medium text-foreground">
                                {tenantModeShort}
                            </p>
                        </div>
                        <div className="col-span-2 rounded-xl border border-hairline bg-background/60 px-3 py-2.5">
                            <p className="text-[10px] uppercase text-muted-foreground">
                                {t("autoDraftHeading")}
                            </p>
                            <p className="mt-0.5 font-medium text-foreground">
                                {autoDraftEnabled
                                    ? t("autoDraftActiveShort", {
                                          days:
                                              settings.payrollAutoDraftLeadDays ??
                                              2,
                                      })
                                    : t("autoDraftOffShort")}
                            </p>
                        </div>
                    </div>
                )}
            </section>

            <div className="space-y-4">
                <BranchPayrollOverridesCard />
            </div>
        </div>
    );
}
