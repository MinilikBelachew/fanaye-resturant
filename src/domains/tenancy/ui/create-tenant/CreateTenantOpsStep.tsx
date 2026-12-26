"use client";

import type { ComponentType } from "react";
import { useTranslations } from "next-intl";
import { Check, Plus, X } from "lucide-react";
import { Controller, type UseFormReturn } from "react-hook-form";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
    FALLBACK_PAYMENT_BANK_KEYS,
    paymentBankLabel,
} from "@/lib/paymentBanks";
import { cn } from "@/lib/utils";
import type { ProvisionTenantValues } from "@/lib/validators/provisionTenant";
import {
    CREATE_TENANT_FIELD_CLASS,
    toggleAtLeastOne,
} from "./useCreateTenantWizard";

interface PresetStation {
    id: "KITCHEN" | "BARISTA" | "CAKES" | "SOFT_DRINKS";
    label: string;
    icon: ComponentType<{ className?: string }>;
}

interface BankItem {
    key: string;
    label: string;
}

export function CreateTenantOpsStep({
    t,
    form,
    values,
    stationsPreset,
    customName,
    setCustomName,
    customStations,
    addCustomStation,
    removeCustomStation,
    paymentBanks,
}: {
    t: (key: string, params?: Record<string, string | number>) => string;
    form: UseFormReturn<ProvisionTenantValues>;
    values: ProvisionTenantValues;
    stationsPreset: readonly PresetStation[];
    customName: string;
    setCustomName: (val: string) => void;
    customStations: { code: string; name: string }[];
    addCustomStation: (
        selected: string[],
        setSelected: (next: string[]) => void,
    ) => void;
    removeCustomStation: (
        code: string,
        selected: string[],
        setSelected: (next: string[]) => void,
    ) => void;
    paymentBanks: BankItem[];
}) {
    const tBanks = useTranslations("paymentBanks");
    const bankCatalog =
        paymentBanks.length > 0
            ? paymentBanks
            : FALLBACK_PAYMENT_BANK_KEYS.map(key => ({
                  key,
                  label: paymentBankLabel(key, undefined, tBanks),
              }));

    return (
        <div className="space-y-3.5 animate-in fade-in duration-200">
            <FormField
                control={form.control}
                name="tableCount"
                render={({ field }) => (
                    <FormItem className="rounded-[12px] border border-hairline bg-card p-3">
                        <FormLabel>
                            {t("create.fields.initialTables")}
                        </FormLabel>
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                            <FormControl>
                                <Input
                                    type="number"
                                    min={1}
                                    max={60}
                                    className="h-9 w-24 rounded-[10px] text-[13px] font-semibold"
                                    value={field.value}
                                    onChange={e =>
                                        field.onChange(
                                            Number(e.target.value) || 1,
                                        )
                                    }
                                />
                            </FormControl>
                            <p className="text-[13px] text-slate-gray">
                                {t("create.fields.initialTablesHint", {
                                    tableCount: values.tableCount,
                                })}
                            </p>
                        </div>
                        <FormMessage />
                    </FormItem>
                )}
            />

            <Controller
                control={form.control}
                name="activeStations"
                render={({ field }) => (
                    <div>
                        <p className="mb-2.5 text-[13px] font-medium">
                            {t("create.fields.activeKdsStations")}
                        </p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {stationsPreset.map(station => {
                                const active = field.value.includes(station.id);
                                const Icon = station.icon;
                                return (
                                    <button
                                        key={station.id}
                                        type="button"
                                        onClick={() => {
                                            const next = toggleAtLeastOne(
                                                field.value,
                                                station.id,
                                            );
                                            if (next) field.onChange(next);
                                        }}
                                        className={cn(
                                            "flex items-center justify-between rounded-[12px] border p-2.5 text-left transition-all",
                                            active
                                                ? "border-foreground bg-secondary/50"
                                                : "border-hairline bg-card hover:border-foreground/20",
                                        )}
                                    >
                                        <span className="flex items-center gap-3">
                                            <span
                                                className={cn(
                                                    "flex size-8 items-center justify-center rounded-[10px]",
                                                    active
                                                        ? "bg-foreground text-background"
                                                        : "bg-secondary text-slate-gray",
                                                )}
                                            >
                                                <Icon className="size-4" />
                                            </span>
                                            <span>
                                                <span className="block text-[13px] font-semibold">
                                                    {station.label}
                                                </span>
                                                <span className="block text-[11px] text-slate-gray">
                                                    {t(
                                                        "create.fields.kdsQueueHint",
                                                    )}
                                                </span>
                                            </span>
                                        </span>
                                        <span
                                            className={cn(
                                                "flex size-4 items-center justify-center rounded border",
                                                active
                                                    ? "border-foreground bg-foreground text-background"
                                                    : "border-hairline bg-secondary",
                                            )}
                                        >
                                            {active ? (
                                                <Check className="size-3.5 stroke-[3]" />
                                            ) : null}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        {form.formState.errors.activeStations ? (
                            <p className="mt-2 text-[12px] text-destructive">
                                {form.formState.errors.activeStations.message}
                            </p>
                        ) : null}

                        <div className="mt-3 flex gap-2">
                            <Input
                                value={customName}
                                onChange={e => setCustomName(e.target.value)}
                                placeholder={t(
                                    "create.fields.customStationPlaceholder",
                                )}
                                className={CREATE_TENANT_FIELD_CLASS}
                                onKeyDown={e => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        addCustomStation(
                                            field.value,
                                            field.onChange,
                                        );
                                    }
                                }}
                            />
                            <button
                                type="button"
                                onClick={() =>
                                    addCustomStation(
                                        field.value,
                                        field.onChange,
                                    )
                                }
                                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-[10px] border border-hairline px-3 text-[12px] font-medium hover:bg-secondary"
                            >
                                <Plus className="size-3.5" />
                                {t("create.fields.addStationBtn")}
                            </button>
                        </div>

                        {customStations.length > 0 ? (
                            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                                {customStations.map(station => {
                                    const active = field.value.includes(
                                        station.code,
                                    );
                                    return (
                                        <div
                                            key={station.code}
                                            className={cn(
                                                "flex items-center justify-between rounded-[12px] border px-3 py-2",
                                                active
                                                    ? "border-foreground bg-secondary/50"
                                                    : "border-hairline",
                                            )}
                                        >
                                            <button
                                                type="button"
                                                className="min-w-0 text-left"
                                                onClick={() => {
                                                    const next =
                                                        toggleAtLeastOne(
                                                            field.value,
                                                            station.code,
                                                        );
                                                    if (next)
                                                        field.onChange(next);
                                                }}
                                            >
                                                <span className="block truncate text-[13px] font-semibold">
                                                    {station.name}
                                                </span>
                                                <span className="font-mono text-[10px] text-slate-gray">
                                                    {station.code}
                                                </span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    removeCustomStation(
                                                        station.code,
                                                        field.value,
                                                        field.onChange,
                                                    )
                                                }
                                                className="rounded-full p-1 text-slate-gray hover:bg-secondary hover:text-foreground"
                                                aria-label={t(
                                                    "create.fields.removeStationAria",
                                                    { name: station.name },
                                                )}
                                            >
                                                <X className="size-3.5" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : null}
                    </div>
                )}
            />

            <Controller
                control={form.control}
                name="enabledPaymentBankKeys"
                render={({ field }) => (
                    <div className="pt-4 border-t border-hairline">
                        <p className="mb-1 text-[13px] font-medium">
                            {t("create.fields.paymentBanksTitle")}
                        </p>
                        <p className="mb-2.5 text-[11.5px] text-slate-gray">
                            {t("create.fields.paymentBanksHint")}
                        </p>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                            {bankCatalog.map(bank => {
                                const active = field.value.includes(bank.key);
                                return (
                                    <button
                                        key={bank.key}
                                        type="button"
                                        onClick={() => {
                                            const next = toggleAtLeastOne(
                                                field.value,
                                                bank.key,
                                            );
                                            if (next) field.onChange(next);
                                        }}
                                        className={cn(
                                            "rounded-[10px] border px-2.5 py-2 text-left text-[12.5px] font-medium transition-all",
                                            active
                                                ? "border-foreground bg-secondary/50"
                                                : "border-hairline bg-card hover:border-foreground/20",
                                        )}
                                    >
                                        {bank.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>
                )}
            />
        </div>
    );
}
