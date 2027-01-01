export type AdminModifierOption = {
    id: string;
    name: string;
    priceDelta: string;
    currencyCode: string;
};

export type AdminModifierGroup = {
    id: string;
    name: string;
    kind: "included" | "extra" | "choice";
    minSelections: number;
    maxSelections: number;
    required: boolean;
    options: AdminModifierOption[];
};

export type AdminRecipeLine = {
    ingredientId: string;
    ingredientName?: string;
    unit?: string;
    ingredientUnit?: string;
    quantityPerServing: number;
};

export type AdminMenuItem = {
    id: string;
    menuId: string;
    name: string;
    description: string | null;
    price: string;
    currencyCode: string;
    soldOut: boolean;
    available: boolean;
    categoryId: string | null;
    categoryName: string;
    requiresPreparation: boolean;
    preparationStationId: string | null;
    stationName: string;
    expectedPrepMinutes: number | null;
    status: string;
    version: number;
    imageKey: string | null;
    imageFileId: string | null;
    imageUrl: string | null;
    badge?: string | null;
    showOnQrMenu?: boolean;
    /** Null = inherit house default VIP % */
    vipPercent?: string | null;
    modifierGroups: AdminModifierGroup[];
    recipeLines?: AdminRecipeLine[];
    hasRecipe?: boolean;
};

export type VipPricingItem = {
    id: string;
    name: string;
    price: string;
    currencyCode: string;
    categoryName: string;
    vipPercent: string | null;
    effectiveVipPercent: string;
};

export type VipPricingResponse = {
    defaultVipPercent: string;
    items: VipPricingItem[];
};

export type ScannedMenuItem = {
    name: string;
    description?: string;
    price: string;
    categoryName?: string;
    preparationStationId?: string;
    suggestedStationName?: string;
    expectedPrepMinutes?: number;
    selected?: boolean;
};

export type AdminMenuMeta = {
    menuId: string;
    defaultPeriodId: string | null;
    stations: Array<{
        id: string;
        name: string;
        code: string | null;
        status: string;
    }>;
    categories: Array<{
        id: string;
        name: string;
        sortOrder: number;
    }>;
};

export type CreateAdminMenuItemBody = {
    name: string;
    description?: string;
    price: string;
    requiresPreparation?: boolean;
    preparationStationId?: string | null;
    categoryName?: string;
    categoryId?: string;
    expectedPrepMinutes?: number;
    available?: boolean;
    imageKey?: string | null;
    imageFileId?: string | null;
    badge?: string | null;
    modifierGroupIds?: string[];
    modifierGroups?: Array<{
        name: string;
        kind?: "included" | "extra" | "choice";
        options: Array<{ name: string; priceDelta?: string }>;
    }>;
    recipeLines?: Array<{
        ingredientId: string;
        quantityPerServing: number;
        unit?: string;
    }>;
};

export type UpdateAdminMenuItemBody = Partial<CreateAdminMenuItemBody> & {
    expectedVersion?: number;
    /** Null clears override (inherit house default) */
    vipPercent?: number | null;
};

export type CreateAdminModifierGroupBody = {
    name: string;
    kind?: "included" | "extra" | "choice";
    options: Array<{ name: string; priceDelta?: string }>;
};

export type {
    CreateMenuPriceRuleBody,
    MenuPriceAdjustmentKind,
    MenuPriceRule,
    MenuPriceRulePreview,
    MenuPriceRulePreviewItem,
    MenuPriceRuleStatus,
    MenuPriceRuleTarget,
    MenuPriceScheduleKind,
    MenuPriceScopeKind,
    UpdateMenuPriceRuleBody,
} from "./timedPricing";
