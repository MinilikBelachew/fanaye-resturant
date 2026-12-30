import { api } from "./index";

export interface SupplierProductMarketItem {
    id: string;
    name: string;
    slug: string;
    categoryName: string;
    unitCode: string;
    averagePrice: number | null;
}

export interface SupplierProductItem {
    id: string;
    supplierId: string;
    marketItemId: string | null;
    marketItem: SupplierProductMarketItem | null;
    marketUnitId: string | null;
    marketUnit: { id: string; code: string; label: string } | null;
    name: string;
    photoUrl: string | null;
    unitLabel: string;
    price: number;
    discountPercent: number | null;
    discountPrice: number | null;
    effectivePrice: number;
    savingsAmount: number;
    hasDiscount: boolean;
    isQuoteOnly?: boolean;
    deliveryIncluded: boolean;
    deliveryOverride: boolean | null;
    minOrderNote: string | null;
    description: string | null;
    inStock: boolean;
    isActive: boolean;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
}

export interface SupplierRecentRating {
    id: string;
    tenantName: string | null;
    ratedByName: string | null;
    rating: number;
    comment: string | null;
    updatedAt: string;
}

export interface SupplierItem {
    id: string;
    name: string;
    slug: string;
    logoUrl: string | null;
    contactPerson: string | null;
    phone: string | null;
    altPhone: string | null;
    whatsapp: string | null;
    email: string | null;
    website: string | null;
    city: string | null;
    area: string | null;
    address: string | null;
    deliveryIncluded: boolean;
    deliveryNote: string | null;
    adminRating: number | null;
    averageRating: number;
    ratingCount: number;
    myRating: {
        rating: number;
        comment: string | null;
        updatedAt: string;
    } | null;
    recentRatings: SupplierRecentRating[];
    description: string | null;
    isVerified: boolean;
    isActive: boolean;
    sortOrder: number;
    products: SupplierProductItem[];
    createdAt: string;
    updatedAt: string;
}

export interface SuppliersListResponse {
    items: SupplierItem[];
    total: number;
}

export interface SupplierCatalogMarketItemOption {
    id: string;
    name: string;
    slug: string;
    photoUrl: string | null;
    categoryName: string;
    unitId: string;
    unitCode: string;
    unitLabel: string;
    averagePrice: number | null;
}

export interface SupplierCatalogOptionsResponse {
    marketItems: SupplierCatalogMarketItemOption[];
    units: Array<{ id: string; code: string; label: string }>;
}

export interface ListSuppliersParams {
    search?: string;
    deliveryIncluded?: boolean;
    hasDiscountOnly?: boolean;
    inStockOnly?: boolean;
    marketItemId?: string;
}

export interface UpsertSupplierPayload {
    name: string;
    logoUrl?: string | null;
    contactPerson?: string | null;
    phone?: string | null;
    altPhone?: string | null;
    whatsapp?: string | null;
    email?: string | null;
    website?: string | null;
    city?: string | null;
    area?: string | null;
    address?: string | null;
    deliveryIncluded?: boolean;
    deliveryNote?: string | null;
    adminRating?: number | null;
    description?: string | null;
    isVerified?: boolean;
    isActive?: boolean;
    sortOrder?: number;
}

export interface UpsertSupplierProductPayload {
    marketItemId?: string | null;
    marketUnitId?: string | null;
    name: string;
    photoUrl?: string | null;
    unitLabel: string;
    price: number;
    discountPercent?: number | null;
    discountPrice?: number | null;
    deliveryIncluded?: boolean | null;
    minOrderNote?: string | null;
    description?: string | null;
    inStock?: boolean;
    isActive?: boolean;
    sortOrder?: number;
}

export const suppliersApi = api.injectEndpoints({
    endpoints: builder => ({
        listSupplierCatalogOptions: builder.query<
            SupplierCatalogOptionsResponse,
            void
        >({
            query: () => "/suppliers/tenant/catalog-options",
            providesTags: ["Suppliers", "MarketPrices"],
        }),
        listTenantSuppliers: builder.query<
            SuppliersListResponse,
            ListSuppliersParams | void
        >({
            query: params => ({
                url: "/suppliers/tenant",
                params: params || undefined,
            }),
            providesTags: ["Suppliers"],
        }),
        rateSupplier: builder.mutation<
            SupplierItem,
            { id: string; rating: number; comment?: string | null }
        >({
            query: ({ id, ...body }) => ({
                url: `/suppliers/tenant/${id}/rating`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Suppliers", "MarketPrices"],
        }),
        listAdminSuppliers: builder.query<
            SuppliersListResponse,
            { search?: string } | void
        >({
            query: params => ({
                url: "/suppliers/admin",
                params: params || undefined,
            }),
            providesTags: ["Suppliers"],
        }),
        seedDefaultSuppliers: builder.mutation<
            { insertedSuppliers: number; insertedProducts: number },
            void
        >({
            query: () => ({
                url: "/suppliers/admin/seed-defaults",
                method: "POST",
            }),
            invalidatesTags: ["Suppliers", "MarketPrices"],
        }),
        createAdminSupplier: builder.mutation<
            SupplierItem,
            UpsertSupplierPayload
        >({
            query: body => ({
                url: "/suppliers/admin",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Suppliers", "MarketPrices"],
        }),
        updateAdminSupplier: builder.mutation<
            SupplierItem,
            { id: string; body: Partial<UpsertSupplierPayload> }
        >({
            query: ({ id, body }) => ({
                url: `/suppliers/admin/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Suppliers", "MarketPrices"],
        }),
        deleteAdminSupplier: builder.mutation<
            { deleted: boolean; id: string },
            string
        >({
            query: id => ({
                url: `/suppliers/admin/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Suppliers", "MarketPrices"],
        }),
        createSupplierProduct: builder.mutation<
            SupplierItem,
            { supplierId: string; body: UpsertSupplierProductPayload }
        >({
            query: ({ supplierId, body }) => ({
                url: `/suppliers/admin/${supplierId}/products`,
                method: "POST",
                body,
            }),
            invalidatesTags: ["Suppliers", "MarketPrices"],
        }),
        updateSupplierProduct: builder.mutation<
            SupplierItem,
            { productId: string; body: Partial<UpsertSupplierProductPayload> }
        >({
            query: ({ productId, body }) => ({
                url: `/suppliers/admin/products/${productId}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Suppliers", "MarketPrices"],
        }),
        deleteSupplierProduct: builder.mutation<SupplierItem, string>({
            query: productId => ({
                url: `/suppliers/admin/products/${productId}`,
                method: "DELETE",
            }),
            invalidatesTags: ["Suppliers", "MarketPrices"],
        }),
    }),
});

export const {
    useListSupplierCatalogOptionsQuery,
    useListTenantSuppliersQuery,
    useRateSupplierMutation,
    useListAdminSuppliersQuery,
    useSeedDefaultSuppliersMutation,
    useCreateAdminSupplierMutation,
    useUpdateAdminSupplierMutation,
    useDeleteAdminSupplierMutation,
    useCreateSupplierProductMutation,
    useUpdateSupplierProductMutation,
    useDeleteSupplierProductMutation,
} = suppliersApi;
