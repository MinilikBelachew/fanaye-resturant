import { z } from "zod";
import { fallbackValidationT, type ValidationT } from "./validationT";

export const stationWorkflowModes = ["FULL_PREP", "QUICK_SERVE"] as const;

export function buildStationFormSchema(t: ValidationT = fallbackValidationT) {
    return z.object({
        name: z.string().trim().min(1, t("stationNameRequired")),
        code: z.string().trim().optional().or(z.literal("")),
        avgPrepMin: z
            .number()
            .int()
            .min(1, t("prepMinutesMin1"))
            .max(120, t("prepMinutesTooHigh")),
        workflowMode: z.enum(stationWorkflowModes),
        directOrderEnabled: z.boolean(),
        enabled: z.boolean(),
    });
}

export const stationFormSchema = buildStationFormSchema();

export type StationFormValues = z.infer<typeof stationFormSchema>;

export const stationFormDefaults: StationFormValues = {
    name: "",
    code: "",
    avgPrepMin: 10,
    workflowMode: "FULL_PREP",
    directOrderEnabled: false,
    enabled: true,
};
