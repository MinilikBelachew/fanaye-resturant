import type enShared from "@/locales/en/shared.json";

export type ValidationKey = keyof typeof enShared.validation;
export type ValidationT = (key: ValidationKey) => string;

export const fallbackValidationT: ValidationT = key => key;
