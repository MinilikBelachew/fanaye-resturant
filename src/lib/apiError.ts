/** Narrow unknown catch values from RTK Query / fetch / DOM errors. */
export type ApiErrorLike = {
    data?: {
        message?: string;
        code?: string;
        itemNames?: string;
        canDecide?: boolean;
        [key: string]: unknown;
    };
    message?: string;
    status?: number;
    name?: string;
};

export function asApiError(err: unknown): ApiErrorLike {
    return err && typeof err === "object" ? (err as ApiErrorLike) : {};
}

export function apiErrorMessage(
    err: unknown,
    fallback = "Something went wrong. Try again.",
): string {
    const e = asApiError(err);
    return e.data?.message || e.message || fallback;
}
