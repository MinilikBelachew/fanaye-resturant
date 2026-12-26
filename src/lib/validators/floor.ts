import { z } from "zod";
import { fallbackValidationT, type ValidationT } from "./validationT";

const timeLocal = (t: ValidationT) =>
    z.string().regex(/^\d{2}:\d{2}$/, t("timeLocalFormat"));

export function buildShiftDefinitionSchema(
    t: ValidationT = fallbackValidationT,
) {
    return z.object({
        name: z.string().trim().min(1, t("shiftNameRequired")),
        startLocalTime: timeLocal(t),
        endLocalTime: timeLocal(t),
    });
}

export const shiftDefinitionSchema = buildShiftDefinitionSchema();

export type ShiftDefinitionFormValues = z.infer<typeof shiftDefinitionSchema>;

export function buildPlaceSchema(t: ValidationT = fallbackValidationT) {
    return z.object({
        name: z.string().trim().min(1, t("placeNameRequired")),
        isVip: z.boolean(),
    });
}

export const placeSchema = buildPlaceSchema();

export type PlaceFormValues = z.infer<typeof placeSchema>;

export function buildDiningTableCreateSchema(
    t: ValidationT = fallbackValidationT,
) {
    return z.object({
        displayNumber: z
            .string()
            .trim()
            .min(1, t("tableNumberRequired"))
            .max(40, t("tableNumberMax40")),
        displayName: z.string().trim().max(100).optional().or(z.literal("")),
        locationId: z.string().min(1, t("selectPlaceRequired")),
        assignedWaiterMembershipId: z.string().optional().or(z.literal("")),
        isVip: z.boolean(),
    });
}

export const diningTableCreateSchema = buildDiningTableCreateSchema();

export type DiningTableCreateValues = z.infer<typeof diningTableCreateSchema>;

export function buildDiningTableBulkCreateSchema(
    t: ValidationT = fallbackValidationT,
) {
    return z.object({
        locationId: z.string().min(1, t("selectPlaceRequired")),
        startNumber: z.number().int().min(1, t("bulkStartMin1")).max(9999),
        count: z
            .number()
            .int()
            .min(1, t("bulkCountMin1"))
            .max(200, t("bulkCountMax200")),
        prefix: z
            .string()
            .trim()
            .max(20, t("prefixMax20"))
            .optional()
            .or(z.literal("")),
        isVip: z.boolean(),
    });
}

export const diningTableBulkCreateSchema = buildDiningTableBulkCreateSchema();

export type DiningTableBulkCreateValues = z.infer<
    typeof diningTableBulkCreateSchema
>;

export function buildDiningTableEditSchema(
    t: ValidationT = fallbackValidationT,
) {
    return z.object({
        displayNumber: z
            .string()
            .trim()
            .min(1, t("tableNumberRequired"))
            .max(40, t("tableNumberMax40")),
        displayName: z.string().trim().min(1, t("tableLabelRequired")),
        locationId: z.string().min(1, t("selectPlaceRequired")),
        assignedWaiterMembershipId: z.string().optional().or(z.literal("")),
        isVip: z.boolean(),
    });
}

export const diningTableEditSchema = buildDiningTableEditSchema();

export type DiningTableEditValues = z.infer<typeof diningTableEditSchema>;

export function buildTableCoverageSchema(t: ValidationT = fallbackValidationT) {
    return z.object({
        shiftDefinitionId: z.string().min(1, t("selectShiftRequired")),
        tableIds: z.array(z.string()),
    });
}

export const tableCoverageSchema = buildTableCoverageSchema();

export type TableCoverageFormValues = z.infer<typeof tableCoverageSchema>;
