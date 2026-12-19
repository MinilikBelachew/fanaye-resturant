import { pagedLookup } from "./pagedLookup";
import type {
    AdminMenuItem,
    AdminMenuMeta,
    AdminModifierGroup,
    CreateAdminMenuItemBody,
    CreateAdminModifierGroupBody,
    CreateMenuPriceRuleBody,
    MenuPriceRule,
    MenuPriceRulePreview,
    ScannedMenuItem,
    UpdateAdminMenuItemBody,
    UpdateMenuPriceRuleBody,
    VipPricingResponse,
} from "@/domains/catalog/domain/menuApi";
import { normalizeMenuPriceRule } from "@/domains/catalog/domain/timedPricing";
import { api } from "./index";

type MenuPage = {
    data: AdminMenuItem[];
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
    counts?: { total: number; available: number; soldOut: number };
};

export const menuApi = api.injectEndpoints({
    endpoints: builder => ({
        adminMenuMeta: builder.query<{ data: AdminMenuMeta }, void>({
            query: () => ({
                url: "/admin/menu-meta",
                method: "GET",
            }),
            providesTags: ["Menu"],
        }),
        adminMenuItems: builder.query<
            MenuPage,
            {
                q?: string;
                stationId?: string;
                page?: number;
                limit?: number;
            } | void
        >({
            queryFn: (params, _, __, fetchPage) =>
                pagedLookup<MenuPage>(fetchPage, "/admin/menu-items", {
                    ...params,
                    q: params?.q?.trim() || undefined,
                    stationId:
                        params?.stationId === "all"
                            ? undefined
                            : params?.stationId,
                }),
            providesTags: ["Menu"],
        }),
        vipPricing: builder.query<VipPricingResponse, void>({
            query: () => ({
                url: "/admin/vip-pricing",
                method: "GET",
            }),
            providesTags: ["Menu"],
        }),
        updateDefaultVipPercent: builder.mutation<
            VipPricingResponse,
            { defaultVipPercent: number }
        >({
            query: body => ({
                url: "/admin/vip-pricing/default",
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Menu"],
        }),
        adminModifierGroups: builder.query<
            { data: AdminModifierGroup[] },
            void
        >({
            query: () => ({
                url: "/admin/modifier-groups",
                method: "GET",
            }),
            providesTags: ["Menu"],
        }),
        createAdminModifierGroup: builder.mutation<
            { data: AdminModifierGroup },
            CreateAdminModifierGroupBody
        >({
            query: body => ({
                url: "/admin/modifier-groups",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Menu"],
        }),
        updateAdminModifierGroup: builder.mutation<
            { data: AdminModifierGroup },
            { id: string; body: CreateAdminModifierGroupBody }
        >({
            query: ({ id, body }) => ({
                url: `/admin/modifier-groups/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Menu"],
        }),
        deleteAdminModifierGroup: builder.mutation<
            { success: boolean },
            { id: string }
        >({
            query: ({ id }) => ({
                url: `/admin/modifier-groups/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Menu"],
        }),
        createAdminMenuItem: builder.mutation<
            { data: AdminMenuItem },
            CreateAdminMenuItemBody
        >({
            query: body => ({
                url: "/admin/menu-items",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Menu"],
        }),
        updateAdminMenuItem: builder.mutation<
            { data: AdminMenuItem },
            { id: string; body: UpdateAdminMenuItemBody }
        >({
            query: ({ id, body }) => ({
                url: `/admin/menu-items/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Menu"],
        }),
        uploadMenuImage: builder.mutation<
            { file: { id: string; path: string } },
            File
        >({
            query: file => {
                const body = new FormData();
                body.append("file", file);
                return {
                    url: "/files/upload",
                    method: "POST",
                    body,
                };
            },
        }),
        scanMenuFromImage: builder.mutation<
            {
                data: ScannedMenuItem[];
                itemCount: number;
                rawText?: string | null;
            },
            File
        >({
            query: file => {
                const body = new FormData();
                body.append("file", file);
                return {
                    url: "/admin/menu-items/scan-from-image",
                    method: "POST",
                    body,
                };
            },
        }),
        importScannedMenu: builder.mutation<
            {
                createdCount: number;
                createdIds: string[];
                errors?: string[];
            },
            { items: ScannedMenuItem[] }
        >({
            query: body => ({
                url: "/admin/menu-items/import-scanned",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Menu"],
        }),
        markMenuItemSoldOut: builder.mutation<
            { data: AdminMenuItem },
            { id: string }
        >({
            query: ({ id }) => ({
                url: `/admin/menu-items/${id}/sold-out`,
                method: "POST",
                body: {},
            }),
            invalidatesTags: ["Menu"],
        }),
        clearMenuItemSoldOut: builder.mutation<
            { data: AdminMenuItem },
            { id: string }
        >({
            query: ({ id }) => ({
                url: `/admin/menu-items/${id}/sold-out`,
                method: "DELETE",
            }),
            invalidatesTags: ["Menu"],
        }),
        updateAdminCategory: builder.mutation<
            { id: string; name: string },
            { id: string; name: string }
        >({
            query: ({ id, name }) => ({
                url: `/menu/categories/${id}`,
                method: "PATCH",
                body: { name },
            }),
            invalidatesTags: ["Menu"],
        }),
        deleteAdminCategory: builder.mutation<
            { success: boolean },
            { id: string }
        >({
            query: ({ id }) => ({
                url: `/menu/categories/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Menu"],
        }),
        deleteAdminMenuItem: builder.mutation<
            { success: boolean },
            { id: string }
        >({
            query: ({ id }) => ({
                url: `/menu/items/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Menu"],
        }),
        menuPriceRule: builder.query<{ data: MenuPriceRule }, string>({
            query: id => ({
                url: `/admin/menu/price-rules/${id}`,
                method: "GET",
            }),
            transformResponse: (response: { data: unknown }) => ({
                data: normalizeMenuPriceRule(
                    (response?.data ?? {}) as Record<string, unknown>,
                ),
            }),
            providesTags: ["Menu"],
        }),
        menuPriceRules: builder.query<{ data: MenuPriceRule[] }, void>({
            query: () => ({
                url: "/admin/menu/price-rules",
                method: "GET",
            }),
            transformResponse: (response: { data: unknown[] }) => ({
                data: (response?.data ?? []).map(row =>
                    normalizeMenuPriceRule(
                        (row ?? {}) as Record<string, unknown>,
                    ),
                ),
            }),
            providesTags: ["Menu"],
        }),
        menuPriceRulePreview: builder.query<
            MenuPriceRulePreview,
            { at?: string } | void
        >({
            query: params => ({
                url: "/admin/menu/price-rules/active-preview",
                method: "GET",
                params: params?.at ? { at: params.at } : undefined,
            }),
            providesTags: ["Menu"],
        }),
        createMenuPriceRule: builder.mutation<
            { data: MenuPriceRule },
            CreateMenuPriceRuleBody
        >({
            query: body => ({
                url: "/admin/menu/price-rules",
                method: "POST",
                body,
            }),
            transformResponse: (response: { data: unknown }) => ({
                data: normalizeMenuPriceRule(
                    (response?.data ?? {}) as Record<string, unknown>,
                ),
            }),
            invalidatesTags: ["Menu"],
        }),
        updateMenuPriceRule: builder.mutation<
            { data: MenuPriceRule },
            { id: string; body: UpdateMenuPriceRuleBody }
        >({
            query: ({ id, body }) => ({
                url: `/admin/menu/price-rules/${id}`,
                method: "PATCH",
                body,
            }),
            transformResponse: (response: { data: unknown }) => ({
                data: normalizeMenuPriceRule(
                    (response?.data ?? {}) as Record<string, unknown>,
                ),
            }),
            invalidatesTags: ["Menu"],
        }),
        endMenuPriceRule: builder.mutation<
            { success: boolean },
            { id: string }
        >({
            query: ({ id }) => ({
                url: `/admin/menu/price-rules/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Menu"],
        }),
    }),
});

export const {
    useAdminMenuMetaQuery,
    useAdminMenuItemsQuery,
    useVipPricingQuery,
    useUpdateDefaultVipPercentMutation,
    useAdminModifierGroupsQuery,
    useCreateAdminModifierGroupMutation,
    useUpdateAdminModifierGroupMutation,
    useDeleteAdminModifierGroupMutation,
    useCreateAdminMenuItemMutation,
    useUpdateAdminMenuItemMutation,
    useUploadMenuImageMutation,
    useScanMenuFromImageMutation,
    useImportScannedMenuMutation,
    useMarkMenuItemSoldOutMutation,
    useClearMenuItemSoldOutMutation,
    useUpdateAdminCategoryMutation,
    useDeleteAdminCategoryMutation,
    useDeleteAdminMenuItemMutation,
    useMenuPriceRuleQuery,
    useMenuPriceRulesQuery,
    useMenuPriceRulePreviewQuery,
    useCreateMenuPriceRuleMutation,
    useUpdateMenuPriceRuleMutation,
    useEndMenuPriceRuleMutation,
} = menuApi;
