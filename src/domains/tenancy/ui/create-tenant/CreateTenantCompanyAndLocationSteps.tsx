"use client";

import { Check } from "lucide-react";
import { Controller, type UseFormReturn } from "react-hook-form";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { ProvisionTenantValues } from "@/lib/validators/provisionTenant";
import { CITIES, CREATE_TENANT_FIELD_CLASS } from "./useCreateTenantWizard";

interface PlanItem {
    code: string;
    name: string;
    maxBranches: number;
}

interface ConceptOption {
    value: string;
    label: string;
}

export function CreateTenantCompanyStep({
    t,
    form,
    conceptOptions,
    plansLoading,
    catalog,
    autofillFromBrand,
}: {
    t: (key: string, params?: Record<string, string | number>) => string;
    form: UseFormReturn<ProvisionTenantValues>;
    conceptOptions: readonly ConceptOption[];
    plansLoading: boolean;
    catalog: PlanItem[];
    autofillFromBrand: (brandName: string) => void;
}) {
    return (
        <div className="space-y-3.5 animate-in fade-in duration-200">
            <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>
                            {t("create.fields.brandName")}{" "}
                            <span className="text-foreground">*</span>
                        </FormLabel>
                        <FormControl>
                            <Input
                                placeholder={t(
                                    "create.fields.brandNamePlaceholder",
                                )}
                                className={CREATE_TENANT_FIELD_CLASS}
                                {...field}
                                onChange={e =>
                                    autofillFromBrand(e.target.value)
                                }
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                    control={form.control}
                    name="legalName"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>
                                {t("create.fields.legalName")}
                            </FormLabel>
                            <FormControl>
                                <Input
                                    placeholder={t(
                                        "create.fields.legalNamePlaceholder",
                                    )}
                                    className={CREATE_TENANT_FIELD_CLASS}
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="concept"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("create.fields.concept")}</FormLabel>
                            <FormControl>
                                <select
                                    className={cn(
                                        CREATE_TENANT_FIELD_CLASS,
                                        "w-full border bg-card px-3",
                                    )}
                                    {...field}
                                >
                                    {conceptOptions.map(option => (
                                        <option
                                            key={option.value}
                                            value={option.value}
                                        >
                                            {option.label}
                                        </option>
                                    ))}
                                </select>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>

            <Controller
                control={form.control}
                name="planCode"
                render={({ field }) => (
                    <div>
                        <p className="mb-2.5 text-[13px] font-medium">
                            {t("create.fields.subscriptionPlan")}
                        </p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                            {plansLoading ? (
                                <p className="col-span-full text-[13px] text-slate-gray">
                                    {t("create.fields.loadingPlans")}
                                </p>
                            ) : catalog.length === 0 ? (
                                <p className="col-span-full text-[13px] text-slate-gray">
                                    {t("create.fields.noPlansAvailable")}
                                </p>
                            ) : (
                                catalog.map(plan => {
                                    const selected = field.value === plan.code;
                                    return (
                                        <button
                                            key={plan.code}
                                            type="button"
                                            onClick={() =>
                                                field.onChange(plan.code)
                                            }
                                            className={cn(
                                                "relative rounded-[16px] border p-4 text-left transition-all",
                                                selected
                                                    ? "border-foreground bg-secondary/60 ring-1 ring-foreground/15"
                                                    : "border-hairline bg-card hover:border-foreground/20",
                                            )}
                                        >
                                            <div className="flex items-start justify-between gap-2 pr-6">
                                                <span className="text-[14px] font-semibold">
                                                    {plan.name}
                                                </span>
                                                <span className="rounded-full bg-secondary px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-gray">
                                                    {plan.code}
                                                </span>
                                            </div>
                                            <p className="mt-2 text-[14px] font-medium text-foreground">
                                                {t(
                                                    "create.fields.branchCountLabel",
                                                    {
                                                        count: plan.maxBranches,
                                                        unit:
                                                            plan.maxBranches ===
                                                            1
                                                                ? t(
                                                                      "create.fields.branchSingular",
                                                                  )
                                                                : t(
                                                                      "create.fields.branchPlural",
                                                                  ),
                                                    },
                                                )}
                                            </p>
                                            <p className="mt-1 text-[12px] text-slate-gray">
                                                {t(
                                                    "create.fields.maxLocationsHint",
                                                )}
                                            </p>
                                            {selected ? (
                                                <span className="absolute top-3.5 right-3 flex size-5 items-center justify-center rounded-full bg-foreground text-background">
                                                    <Check className="size-3 stroke-[3]" />
                                                </span>
                                            ) : null}
                                        </button>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}
            />
        </div>
    );
}

export function CreateTenantLocationStep({
    t,
    form,
}: {
    t: (key: string, params?: Record<string, string | number>) => string;
    form: UseFormReturn<ProvisionTenantValues>;
}) {
    return (
        <div className="space-y-3.5 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <FormField
                    control={form.control}
                    name="branchName"
                    render={({ field }) => (
                        <FormItem className="sm:col-span-2">
                            <FormLabel>
                                {t("create.fields.branchName")}{" "}
                                <span className="text-foreground">*</span>
                            </FormLabel>
                            <FormControl>
                                <Input
                                    className={CREATE_TENANT_FIELD_CLASS}
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="branchCode"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>
                                {t("create.fields.branchCode")}
                            </FormLabel>
                            <FormControl>
                                <Input
                                    className={cn(
                                        CREATE_TENANT_FIELD_CLASS,
                                        "uppercase",
                                    )}
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField
                    control={form.control}
                    name="city"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("create.fields.city")}</FormLabel>
                            <FormControl>
                                <select
                                    className={cn(
                                        CREATE_TENANT_FIELD_CLASS,
                                        "w-full border bg-card px-3",
                                    )}
                                    {...field}
                                >
                                    {CITIES.map(city => (
                                        <option key={city} value={city}>
                                            {city}
                                        </option>
                                    ))}
                                </select>
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
                <FormField
                    control={form.control}
                    name="area"
                    render={({ field }) => (
                        <FormItem>
                            <FormLabel>{t("create.fields.area")}</FormLabel>
                            <FormControl>
                                <Input
                                    className={CREATE_TENANT_FIELD_CLASS}
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>

            <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>
                            {t("create.fields.address")}{" "}
                            <span className="text-foreground">*</span>
                        </FormLabel>
                        <FormControl>
                            <Input
                                className={CREATE_TENANT_FIELD_CLASS}
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />

            <FormField
                control={form.control}
                name="hours"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>{t("create.fields.hours")}</FormLabel>
                        <FormControl>
                            <Input
                                className={CREATE_TENANT_FIELD_CLASS}
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />

            <FormField
                control={form.control}
                name="serviceMode"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>
                            {t("create.fields.branchTypeLabel")}
                        </FormLabel>
                        <div className="grid grid-cols-2 gap-2">
                            {(
                                [
                                    [
                                        "RESTAURANT",
                                        t("create.fields.branchTypeRestaurant"),
                                    ],
                                    [
                                        "BAKERY",
                                        t("create.fields.branchTypeBakery"),
                                    ],
                                ] as const
                            ).map(([value, label]) => (
                                <button
                                    key={value}
                                    type="button"
                                    onClick={() => field.onChange(value)}
                                    className={cn(
                                        "h-9 rounded-[10px] border text-[13px] font-medium",
                                        field.value === value
                                            ? "border-foreground bg-foreground text-background"
                                            : "border-hairline bg-card",
                                    )}
                                >
                                    {label}
                                </button>
                            ))}
                        </div>
                        <FormMessage />
                    </FormItem>
                )}
            />
        </div>
    );
}
