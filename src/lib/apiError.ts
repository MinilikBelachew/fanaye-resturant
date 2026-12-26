/** Narrow unknown catch values from RTK Query / fetch / DOM errors. */
import { localizeApiError } from "@/lib/localizeApiError";

export type ApiErrorLike = {
    data?: {
        message?: string;
        code?: string;
        itemNames?: string;
        canDecide?: boolean;
        errors?: Record<string, unknown>;
        [key: string]: unknown;
    };
    message?: string;
    status?: number;
    name?: string;
};

export function asApiError(err: unknown): ApiErrorLike {
    return err && typeof err === "object" ? (err as ApiErrorLike) : {};
}

function firstFieldError(errors: unknown): string | undefined {
    if (!errors || typeof errors !== "object") return undefined;
    for (const v of Object.values(errors as Record<string, unknown>)) {
        if (typeof v === "string" && v.trim()) return v.trim();
    }
    return undefined;
}

export function apiErrorMessage(
    err: unknown,
    fallback = "Something went wrong. Try again.",
): string {
    const e = asApiError(err);
    return localizeApiError({
        code: e.data?.code,
        message:
            e.data?.message ?? firstFieldError(e.data?.errors) ?? e.message,
        fallback,
    });
}
