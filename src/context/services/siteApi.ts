import { api } from "@/context/services";
import { useAppSelector } from "@/context/hooks";
import { canDo } from "@/domains/identity/domain/ability";

export interface SiteTheme {
    primaryColor: string;
    accentColor: string;
    backgroundColor: string;
    textColor: string;
    logoUrl?: string | null;
    fontDisplay?: string;
    fontBody?: string;
    backgroundType?: "solid" | "gradient" | "image" | null;
    backgroundGradient?: string | null;
    backgroundImageUrl?: string | null;
    backgroundOverlayOpacity?: number | null;
    borderRadius?: "none" | "md" | "xl" | "full" | null;
}

export interface TenantProfile {
    phone?: string | null;
    email?: string | null;
    address?: string | null;
    city?: string | null;
    hours?: string | null;
    tagline?: string | null;
    story?: string | null;
    instagram?: string | null;
    facebook?: string | null;
    tiktok?: string | null;
    telegram?: string | null;
}

export interface TenantSite {
    id: string;
    tenantId: string;
    tenantName: string;
    slug: string;
    status: string;
    theme: SiteTheme;
    profile?: TenantProfile;
    draftData: Record<string, unknown>;
    publishedData?: Record<string, unknown> | null;
    publishedAt?: string | null;
    publicPath: string;
    publicUrl?: string;
    calendarPreference?: "ETHIOPIAN" | "GREGORIAN" | string;
    payrollMode?: "SIMPLE_NET" | "ETHIOPIAN_TAX" | string;
    autoApproveSupplyRequests?: boolean;
    requireDriverForDispatch?: boolean;
    featureInventory?: boolean;
    featureCentralWarehouse?: boolean;
    featureTelegramBackup?: boolean;
    featureAiAdvisor?: boolean;
    featureOutsideOrders?: boolean;
}

export interface SiteResponse {
    data: TenantSite;
}

export interface PublicMenuItem {
    id: string;
    name: string;
    description: string;
    price: number;
    currencyCode: string;
    imageUrl?: string | null;
    categoryId: string;
    categoryName: string;
    soldOut: boolean;
}

export interface PublicSite {
    slug: string;
    tenantName: string;
    theme: SiteTheme;
    profile?: TenantProfile;
    data: Record<string, unknown>;
    phone?: string | null;
    email?: string | null;
    city?: string | null;
    address?: string | null;
    hours?: string | null;
    menuItems: PublicMenuItem[];
}

export interface PublicSiteResponse {
    data: PublicSite;
}

export interface UpdateSitePayload {
    tenantName?: string;
    slug?: string;
    theme?: Partial<SiteTheme>;
    profile?: Partial<TenantProfile>;
    draftData?: Record<string, unknown>;
    calendarPreference?: "ETHIOPIAN" | "GREGORIAN" | string;
    payrollMode?: "SIMPLE_NET" | "ETHIOPIAN_TAX" | string;
    autoApproveSupplyRequests?: boolean;
    requireDriverForDispatch?: boolean;
    featureInventory?: boolean;
    featureCentralWarehouse?: boolean;
    featureTelegramBackup?: boolean;
    featureAiAdvisor?: boolean;
    featureOutsideOrders?: boolean;
}

export const siteApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        getTenantSite: builder.query<SiteResponse, void>({
            query: () => ({ url: "/site", method: "GET" }),
            providesTags: ["Site"],
        }),
        updateTenantSite: builder.mutation<SiteResponse, UpdateSitePayload>({
            query: body => ({ url: "/site", method: "PUT", body }),
            invalidatesTags: ["Site", "Floor"],
        }),
        publishTenantSite: builder.mutation<SiteResponse, void>({
            query: () => ({ url: "/site/publish", method: "POST" }),
            invalidatesTags: ["Site"],
        }),
        unpublishTenantSite: builder.mutation<SiteResponse, void>({
            query: () => ({ url: "/site/unpublish", method: "POST" }),
            invalidatesTags: ["Site"],
        }),
        getPublicSite: builder.query<PublicSiteResponse, string>({
            query: slug => ({
                url: `/site/public/${encodeURIComponent(slug)}`,
                method: "GET",
            }),
        }),
    }),
});

const rawUseGetTenantSiteQuery = siteApi.useGetTenantSiteQuery;

/**
 * Skips GET /site unless the active session holds tenant site-management access
 * (`site.manage` / OWNER_ADMIN with a tenantId), avoiding 403s in shared shells.
 */
export function useGetTenantSiteQuery(
    arg?: Parameters<typeof rawUseGetTenantSiteQuery>[0],
    options?: Parameters<typeof rawUseGetTenantSiteQuery>[1],
): ReturnType<typeof rawUseGetTenantSiteQuery> {
    const canManageSite = useAppSelector(state => {
        const session = state.identity.session;
        if (!session?.tenantId) return false;
        if (state.identity.abilityRules !== null) {
            return canDo(state.identity.abilityRules, "manage", "Site");
        }
        return (
            session.roleCode === "OWNER_ADMIN" ||
            session.permissions?.includes("site.manage") === true
        );
    });
    return rawUseGetTenantSiteQuery(
        arg as Parameters<typeof rawUseGetTenantSiteQuery>[0],
        {
            ...options,
            skip: Boolean(options?.skip) || !canManageSite,
        },
    );
}

export const {
    useUpdateTenantSiteMutation,
    usePublishTenantSiteMutation,
    useUnpublishTenantSiteMutation,
    useGetPublicSiteQuery,
    useLazyGetPublicSiteQuery,
} = siteApi;
