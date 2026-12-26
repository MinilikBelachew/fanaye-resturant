"use client";

import type { UseFormReturn } from "react-hook-form";
import { EthiopianPhoneInput } from "@/components/ui/ethiopian-phone-input";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PasswordLiveChecks } from "@/components/ui/password-live-checks";
import { cn } from "@/lib/utils";
import type { ProvisionTenantValues } from "@/lib/validators/provisionTenant";
import { CREATE_TENANT_FIELD_CLASS } from "./useCreateTenantWizard";

interface AccountFieldsConfig {
    sectionTitle: string;
    nameField: "ownerName" | "managerName";
    nameLabel: string;
    emailField: "ownerEmail" | "managerEmail";
    emailLabel: string;
    phoneField: "ownerPhone" | "managerPhone";
    phoneLabel: string;
    passwordField: "ownerPassword" | "managerPassword";
    passwordLabel: string;
    passwordPlaceholder: string;
    passwordValue: string | undefined;
}

function AccountCredentialsSection({
    form,
    cfg,
}: {
    form: UseFormReturn<ProvisionTenantValues>;
    cfg: AccountFieldsConfig;
}) {
    return (
        <div className="space-y-3 rounded-[12px] border border-hairline bg-card p-3.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-slate-gray">
                {cfg.sectionTitle}
            </p>
            <FormField
                control={form.control}
                name={cfg.nameField}
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>
                            {cfg.nameLabel}{" "}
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
                name={cfg.emailField}
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>{cfg.emailLabel}</FormLabel>
                        <FormControl>
                            <Input
                                type="email"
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
                name={cfg.phoneField}
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>
                            {cfg.phoneLabel}{" "}
                            <span className="text-foreground">*</span>
                        </FormLabel>
                        <FormControl>
                            <EthiopianPhoneInput
                                value={field.value}
                                onChange={field.onChange}
                                onBlur={field.onBlur}
                                name={field.name}
                                ref={field.ref}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
            <FormField
                control={form.control}
                name={cfg.passwordField}
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>
                            {cfg.passwordLabel}{" "}
                            <span className="text-foreground">*</span>
                        </FormLabel>
                        <FormControl>
                            <Input
                                type="password"
                                autoComplete="new-password"
                                placeholder={cfg.passwordPlaceholder}
                                className={cn(
                                    CREATE_TENANT_FIELD_CLASS,
                                    "font-mono",
                                )}
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                        <PasswordLiveChecks value={cfg.passwordValue ?? ""} />
                    </FormItem>
                )}
            />
        </div>
    );
}

export function CreateTenantManagerStep({
    t,
    form,
    values,
}: {
    t: (key: string) => string;
    form: UseFormReturn<ProvisionTenantValues>;
    values: ProvisionTenantValues;
}) {
    return (
        <div className="grid gap-3 md:grid-cols-2 animate-in fade-in duration-200">
            <AccountCredentialsSection
                form={form}
                cfg={{
                    sectionTitle: t("create.fields.ownerSection"),
                    nameField: "ownerName",
                    nameLabel: t("create.fields.ownerFullName"),
                    emailField: "ownerEmail",
                    emailLabel: t("create.fields.ownerEmail"),
                    phoneField: "ownerPhone",
                    phoneLabel: t("create.fields.ownerPhone"),
                    passwordField: "ownerPassword",
                    passwordLabel: t("create.fields.ownerPassword"),
                    passwordPlaceholder: t(
                        "create.fields.passwordMinPlaceholder",
                    ),
                    passwordValue: values.ownerPassword,
                }}
            />
            <AccountCredentialsSection
                form={form}
                cfg={{
                    sectionTitle: t("create.fields.managerSection"),
                    nameField: "managerName",
                    nameLabel: t("create.fields.managerFullName"),
                    emailField: "managerEmail",
                    emailLabel: t("create.fields.workEmail"),
                    phoneField: "managerPhone",
                    phoneLabel: t("create.fields.phone"),
                    passwordField: "managerPassword",
                    passwordLabel: t("create.fields.temporaryPassword"),
                    passwordPlaceholder: t(
                        "create.fields.passwordMinPlaceholder",
                    ),
                    passwordValue: values.managerPassword,
                }}
            />
        </div>
    );
}
