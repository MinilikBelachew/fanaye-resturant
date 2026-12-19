import type {
    FetchArgs,
    FetchBaseQueryError,
    QueryReturnValue,
} from "@reduxjs/toolkit/query";

type Page = { page: number; limit: number; total: number; totalPages: number };
type Response = { data: unknown[]; pagination?: Page; meta?: Page };
type Result = QueryReturnValue<unknown, FetchBaseQueryError>;
type FetchPage = (args: FetchArgs) => Result | PromiseLike<Result>;

// Tables request one page. Existing selectors and print views require the full set.
export async function pagedLookup<T extends Response>(
    fetchPage: FetchPage,
    url: string,
    params: { page?: number; limit?: number } & Record<string, unknown> = {},
): Promise<QueryReturnValue<T, FetchBaseQueryError, undefined>> {
    const single = params.page != null || params.limit != null;
    let combined: T | undefined;
    for (let page = 1; ; page++) {
        const result = await fetchPage({
            url,
            params: single ? params : { ...params, page, limit: 100 },
        });
        if (result.error) return { error: result.error };
        const batch = result.data as T;
        if (single) return { data: batch };
        const meta = batch.pagination ?? batch.meta;
        if (!combined) combined = { ...batch, data: [...batch.data] };
        else combined.data.push(...batch.data);
        if (!meta) return { data: combined };
        if (
            meta.page !== page ||
            (!batch.data.length && page < meta.totalPages)
        ) {
            return {
                error: { status: "CUSTOM_ERROR", error: "Invalid lookup page" },
            };
        }
        if (page >= meta.totalPages) {
            // Combined lookup results are not a single server page.
            delete combined.pagination;
            delete combined.meta;
            return { data: combined };
        }
    }
}
