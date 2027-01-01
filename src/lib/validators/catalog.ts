import { z } from "zod";
import { fallbackValidationT, type ValidationT } from "./validationT";

export function buildMenuItemFormSchema(t: ValidationT = fallbackValidationT) {
    return z
        .object({
            name: z
                .string()
                .trim()
                .min(1, t("itemNameRequired"))
                .max(100, t("itemNameMax100")),
            description: z
                .string()
                .trim()
                .max(300, t("descriptionMax300"))
                .optional()
                .or(z.literal("")),
            price: z
                .string()
                .trim()
                .min(1, t("priceRequired"))
                .refine(
                    value => !Number.isNaN(Number(value)) && Number(value) >= 0,
                    {
                        message: t("priceValidNumber"),
                    },
                ),
            stationId: z.string(),
            requiresPreparation: z.boolean(),
            category: z.string().trim().optional().or(z.literal("")),
            expectedPrepMinutes: z.coerce
                .number()
                .int()
                .min(0)
                .max(180, t("prepMinutesTooHigh")),
            available: z.boolean(),
        })
        .superRefine((values, ctx) => {
            if (values.requiresPreparation && !values.stationId.trim()) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["stationId"],
                    message: t("selectPrepStation"),
                });
            }
            if (values.requiresPreparation && values.expectedPrepMinutes < 1) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["expectedPrepMinutes"],
                    message: t("prepMinutesMin1"),
                });
            }
        });
}

export const menuItemFormSchema = buildMenuItemFormSchema();

export type MenuItemFormValues = z.infer<typeof menuItemFormSchema>;

export function buildModifierGroupFormSchema(
    t: ValidationT = fallbackValidationT,
) {
    return z.object({
        name: z.string().trim().min(1, t("groupNameRequired")),
        kind: z.enum(["included", "extra", "choice"]),
        options: z
            .array(
                z.object({
                    id: z.string(),
                    name: z.string().min(1),
                    ticketLabel: z.string().min(1),
                    priceDelta: z.number(),
                }),
            )
            .min(1, t("optionAtLeastOne")),
    });
}

export const modifierGroupFormSchema = buildModifierGroupFormSchema();

export type ModifierGroupFormValues = z.infer<typeof modifierGroupFormSchema>;

export function buildModifierOptionDraftSchema(
    t: ValidationT = fallbackValidationT,
) {
    return z.object({
        name: z.string().trim().min(1, t("optionNameRequired")),
        priceDelta: z.coerce.number().min(0, t("priceCannotBeNegative")),
    });
}

export const modifierOptionDraftSchema = buildModifierOptionDraftSchema();
