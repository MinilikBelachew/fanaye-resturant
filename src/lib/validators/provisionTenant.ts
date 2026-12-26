import { z } from "zod";
import { FALLBACK_PAYMENT_BANK_KEYS } from "@/lib/paymentBanks";
import { fallbackValidationT, type ValidationT } from "./validationT";

const etPhone = (t: ValidationT) =>
    z
        .string()
        .trim()
        .refine(value => {
            const digits = value.replace(/\D/g, "");
            return digits.length === 12 && /^251[79]\d{8}$/.test(digits);
        }, t("fullEtPhone"));

const optionalEtPhone = (t: ValidationT) =>
    z
        .string()
        .trim()
        .optional()
        .or(z.literal(""))
        .refine(value => {
            if (!value || value === "+251 ") return true;
            const digits = value.replace(/\D/g, "");
            return digits.length === 12 && /^251[79]\d{8}$/.test(digits);
        }, t("fullEtPhone"));

const optionalEmail = (t: ValidationT) =>
    z
        .union([z.literal(""), z.string().trim().email(t("emailInvalid"))])
        .optional();

const tempPassword = (t: ValidationT) =>
    z
        .string()
        .min(8, t("passwordMin8"))
        .regex(/[A-Za-z]/, t("includeLetter"))
        .regex(/\d/, t("includeNumber"));

export function buildProvisionCompanySchema(
    t: ValidationT = fallbackValidationT,
) {
    return z.object({
        name: z.string().trim().min(2, t("brandNameRequired")),
        legalName: z.string().trim().optional().or(z.literal("")),
        concept: z.string().trim().min(1, t("conceptRequired")),
        planCode: z.string().trim().min(1, t("planRequired")),
    });
}

export const provisionCompanySchema = buildProvisionCompanySchema();

export function buildProvisionLocationSchema(
    t: ValidationT = fallbackValidationT,
) {
    return z.object({
        branchName: z.string().trim().min(2, t("branchNameRequired")),
        branchCode: z.string().trim().optional().or(z.literal("")),
        city: z.string().trim().min(2, t("cityRequired")),
        area: z.string().trim().min(1, t("areaRequired")),
        address: z.string().trim().min(2, t("addressRequired")),
        hours: z.string().trim().min(1, t("hoursRequired")),
        serviceMode: z.enum(["RESTAURANT", "BAKERY"]).default("RESTAURANT"),
    });
}

export const provisionLocationSchema = buildProvisionLocationSchema();

export function buildProvisionManagerSchema(
    t: ValidationT = fallbackValidationT,
) {
    return z.object({
        ownerName: z.string().trim().min(2, t("ownerNameRequired")),
        ownerEmail: optionalEmail(t),
        ownerPhone: etPhone(t),
        ownerPassword: tempPassword(t),
        managerName: z.string().trim().min(2, t("managerNameRequired")),
        managerEmail: optionalEmail(t),
        managerPhone: etPhone(t),
        managerPassword: tempPassword(t),
    });
}

export const provisionManagerSchema = buildProvisionManagerSchema();

export function buildProvisionOpsSchema(t: ValidationT = fallbackValidationT) {
    return z.object({
        tableCount: z.coerce
            .number()
            .int()
            .min(1, t("tablesMin1"))
            .max(60, t("tablesMax60")),
        activeStations: z.array(z.string()).min(1, t("selectKdsStation")),
        enabledPaymentBankKeys: z
            .array(z.string())
            .min(1, t("selectPaymentBank")),
    });
}

export const provisionOpsSchema = buildProvisionOpsSchema();

export function buildProvisionTenantSchema(
    t: ValidationT = fallbackValidationT,
) {
    return buildProvisionCompanySchema(t)
        .and(buildProvisionLocationSchema(t))
        .and(buildProvisionManagerSchema(t))
        .and(buildProvisionOpsSchema(t));
}

export const provisionTenantSchema = buildProvisionTenantSchema();

export type ProvisionTenantValues = z.infer<typeof provisionTenantSchema>;

export function buildEditTenantSchema(t: ValidationT = fallbackValidationT) {
    return z.object({
        name: z.string().trim().min(2, t("brandNameRequired")),
        legalName: z.string().trim().optional().or(z.literal("")),
        concept: z.string().trim().min(1, t("conceptRequired")),
        planCode: z.string().trim().min(1, t("planRequired")),
        branchName: z.string().trim().min(2, t("branchNameRequired")),
        branchCode: z.string().trim().optional().or(z.literal("")),
        city: z.string().trim().min(2, t("cityRequired")),
        area: z.string().trim().min(1, t("areaRequired")),
        address: z.string().trim().min(2, t("addressRequired")),
        hours: z.string().trim().min(1, t("hoursRequired")),

        // Owner management
        removeOwner: z.boolean().default(false),
        ownerName: z.string().trim().optional().or(z.literal("")),
        ownerEmail: optionalEmail(t),
        ownerPhone: optionalEtPhone(t),
        ownerPassword: z.union([z.literal(""), tempPassword(t)]).optional(),

        // Manager management
        removeManager: z.boolean().default(false),
        managerName: z.string().trim().optional().or(z.literal("")),
        managerEmail: optionalEmail(t),
        managerPhone: optionalEtPhone(t),
        managerPassword: z.union([z.literal(""), tempPassword(t)]).optional(),
    });
}

export const editTenantSchema = buildEditTenantSchema();

export type EditTenantValues = z.infer<typeof editTenantSchema>;

export function buildCreateBranchFormSchema(
    t: ValidationT = fallbackValidationT,
) {
    return z.object({
        name: z
            .string()
            .trim()
            .min(2, t("branchNameRequired"))
            .max(80, t("branchNameTooLong")),
        displayCode: z
            .string()
            .trim()
            .max(8, t("branchCodeMax8"))
            .regex(/^[A-Za-z0-9]*$/, t("lettersAndNumbersOnly"))
            .optional()
            .or(z.literal("")),
        tableCount: z.coerce
            .number()
            .int()
            .min(0, t("tablesCannotBeNegative"))
            .max(60, t("tablesMax60")),
        copyFromBranchId: z.string().optional().or(z.literal("")),
        serviceMode: z.enum(["RESTAURANT", "BAKERY"]).default("RESTAURANT"),
        managerName: z.string().trim().min(2, t("managerNameRequired")),
        managerEmail: optionalEmail(t),
        managerPhone: etPhone(t),
        managerPassword: tempPassword(t),
    });
}

export const createBranchFormSchema = buildCreateBranchFormSchema();

export type CreateBranchFormValues = z.infer<typeof createBranchFormSchema>;

export const provisionTenantDefaults: ProvisionTenantValues = {
    name: "",
    legalName: "",
    concept: "Casual Dining",
    planCode: "PRO",
    branchName: "",
    branchCode: "",
    city: "Addis Ababa",
    area: "Bole",
    address: "",
    hours: "08:00 – 23:00",
    serviceMode: "RESTAURANT",
    ownerName: "",
    ownerEmail: "",
    ownerPhone: "+251 ",
    ownerPassword: "",
    managerName: "",
    managerEmail: "",
    managerPhone: "+251 ",
    managerPassword: "",
    tableCount: 16,
    activeStations: ["KITCHEN", "BARISTA", "CAKES", "SOFT_DRINKS"],
    enabledPaymentBankKeys: [...FALLBACK_PAYMENT_BANK_KEYS],
};

/** Format Ethiopian mobile as +251 9X XXX XXXX while typing. */
export function nationalEthiopianDigits(input: string): string {
    let digits = input.replace(/\D/g, "");

    if (digits.startsWith("251")) {
        digits = digits.slice(3);
    } else if (digits.startsWith("0")) {
        digits = digits.slice(1);
    }

    return digits.slice(0, 9);
}

export function maskEthiopianPhone(input: string): string {
    const rest = nationalEthiopianDigits(input);
    if (rest.length === 0) return "+251 ";
    if (rest.length <= 2) return `+251 ${rest}`;
    if (rest.length <= 5) return `+251 ${rest.slice(0, 2)} ${rest.slice(2)}`;
    return `+251 ${rest.slice(0, 2)} ${rest.slice(2, 5)} ${rest.slice(5, 9)}`;
}
