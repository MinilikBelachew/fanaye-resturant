import { z } from "zod";

const timeLocal = z.string().regex(/^\d{2}:\d{2}$/, "Use time like 07:00.");

export const shiftDefinitionSchema = z.object({
    name: z.string().trim().min(1, "Shift name is required."),
    startLocalTime: timeLocal,
    endLocalTime: timeLocal,
});

export type ShiftDefinitionFormValues = z.infer<typeof shiftDefinitionSchema>;

export const placeSchema = z.object({
    name: z.string().trim().min(1, "Place name is required."),
    isVip: z.boolean(),
});

export type PlaceFormValues = z.infer<typeof placeSchema>;

export const diningTableCreateSchema = z.object({
    displayNumber: z
        .string()
        .trim()
        .min(1, "Table number is required.")
        .max(40, "Keep the number short (max 40 characters)."),
    displayName: z.string().trim().max(100).optional().or(z.literal("")),
    locationId: z.string().min(1, "Select a place."),
    assignedWaiterMembershipId: z.string().optional().or(z.literal("")),
    isVip: z.boolean(),
});

export type DiningTableCreateValues = z.infer<typeof diningTableCreateSchema>;

export const diningTableBulkCreateSchema = z.object({
    locationId: z.string().min(1, "Select a place."),
    startNumber: z.number().int().min(1, "Start at 1 or higher.").max(9999),
    count: z
        .number()
        .int()
        .min(1, "Create at least 1 table.")
        .max(200, "Max 200 tables at once."),
    prefix: z
        .string()
        .trim()
        .max(20, "Prefix max 20 characters.")
        .optional()
        .or(z.literal("")),
    isVip: z.boolean(),
});

export type DiningTableBulkCreateValues = z.infer<
    typeof diningTableBulkCreateSchema
>;

export const diningTableEditSchema = z.object({
    displayNumber: z
        .string()
        .trim()
        .min(1, "Table number is required.")
        .max(40, "Keep the number short (max 40 characters)."),
    displayName: z.string().trim().min(1, "Table label is required."),
    locationId: z.string().min(1, "Select a place."),
    assignedWaiterMembershipId: z.string().optional().or(z.literal("")),
    isVip: z.boolean(),
});

export type DiningTableEditValues = z.infer<typeof diningTableEditSchema>;

export const tableCoverageSchema = z.object({
    shiftDefinitionId: z.string().min(1, "Select a shift."),
    tableIds: z.array(z.string()),
});

export type TableCoverageFormValues = z.infer<typeof tableCoverageSchema>;
