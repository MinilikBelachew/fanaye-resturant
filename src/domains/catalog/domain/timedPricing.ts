/** Shared timed-pricing domain types (Happy Hour / peak). */

export const MENU_PRICE_SCHEDULE_KINDS = ["RECURRING", "ONE_OFF"] as const;
export type MenuPriceScheduleKind = (typeof MENU_PRICE_SCHEDULE_KINDS)[number];

export const MENU_PRICE_ADJUSTMENT_KINDS = [
    "PERCENT_OFF",
    "PERCENT_ON",
    "AMOUNT_OFF",
    "AMOUNT_ON",
    "FIXED_PRICE",
] as const;
export type MenuPriceAdjustmentKind =
    (typeof MENU_PRICE_ADJUSTMENT_KINDS)[number];

export const MENU_PRICE_SCOPE_KINDS = [
    "ALL_ITEMS",
    "CATEGORIES",
    "ITEMS",
] as const;
export type MenuPriceScopeKind = (typeof MENU_PRICE_SCOPE_KINDS)[number];

export const MENU_PRICE_RULE_STATUSES = [
    "DRAFT",
    "ACTIVE",
    "PAUSED",
    "ENDED",
] as const;
export type MenuPriceRuleStatus = (typeof MENU_PRICE_RULE_STATUSES)[number];

export type IsoWeekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type MenuPriceRuleTarget = {
    fixedPrice?: string | null;
    menuItemId: string | null;
    menuCategoryId: string | null;
};

export type MenuPriceRule = {
    id: string;
    name: string;
    status: MenuPriceRuleStatus;
    scheduleKind: MenuPriceScheduleKind;
    daysOfWeek: IsoWeekday[];
    startLocalTime: string | null;
    endLocalTime: string | null;
    startsAt: string | null;
    endsAt: string | null;
    adjustmentKind: MenuPriceAdjustmentKind;
    adjustmentValue: string;
    scopeKind: MenuPriceScopeKind;
    priority: number;
    targets: MenuPriceRuleTarget[];
    isActiveNow: boolean;
    createdAt: string;
    updatedAt: string;
};

export type CreateMenuPriceRuleBody = {
    name: string;
    scheduleKind: MenuPriceScheduleKind;
    daysOfWeek?: IsoWeekday[];
    startLocalTime?: string;
    endLocalTime?: string;
    startsAt?: string;
    endsAt?: string;
    adjustmentKind: MenuPriceAdjustmentKind;
    adjustmentValue: number;
    scopeKind: MenuPriceScopeKind;
    itemPrices?: Record<string, number>;
    menuItemIds?: string[];
    menuCategoryIds?: string[];
    priority?: number;
    status?: MenuPriceRuleStatus;
};

export type UpdateMenuPriceRuleBody = Partial<CreateMenuPriceRuleBody>;

export type MenuPriceRulePreviewItem = {
    id: string;
    name: string;
    basePrice: string;
    adjustedPrice: string;
    ruleId: string | null;
    ruleName: string | null;
};

export type MenuPriceRulePreview = {
    at: string;
    timeZone: string;
    items: MenuPriceRulePreviewItem[];
};

export function isMenuPriceAdjustmentKind(
    value: string,
): value is MenuPriceAdjustmentKind {
    return (MENU_PRICE_ADJUSTMENT_KINDS as readonly string[]).includes(value);
}

export function isMenuPriceScheduleKind(
    value: string,
): value is MenuPriceScheduleKind {
    return (MENU_PRICE_SCHEDULE_KINDS as readonly string[]).includes(value);
}

export function isMenuPriceScopeKind(
    value: string,
): value is MenuPriceScopeKind {
    return (MENU_PRICE_SCOPE_KINDS as readonly string[]).includes(value);
}

export function isMenuPriceRuleStatus(
    value: string,
): value is MenuPriceRuleStatus {
    return (MENU_PRICE_RULE_STATUSES as readonly string[]).includes(value);
}

export function menuPriceRuleToForm(
    rule: MenuPriceRule,
): CreateMenuPriceRuleBody {
    return {
        name: rule.name,
        scheduleKind: rule.scheduleKind,
        daysOfWeek: rule.daysOfWeek.length ? rule.daysOfWeek : [1, 2, 3, 4, 5],
        startLocalTime: rule.startLocalTime ?? "16:00",
        endLocalTime: rule.endLocalTime ?? "18:00",
        startsAt: rule.startsAt ?? undefined,
        endsAt: rule.endsAt ?? undefined,
        adjustmentKind: rule.adjustmentKind,
        adjustmentValue: Number(rule.adjustmentValue) || 0,
        scopeKind: rule.scopeKind,
        menuItemIds: rule.targets
            .map(t => t.menuItemId)
            .filter((id): id is string => Boolean(id)),
        menuCategoryIds: rule.targets
            .map(t => t.menuCategoryId)
            .filter((id): id is string => Boolean(id)),
        priority: rule.priority,
        status: rule.status === "ENDED" ? "ACTIVE" : rule.status,
    };
}

export function isIsoWeekday(value: number): value is IsoWeekday {
    return Number.isInteger(value) && value >= 1 && value <= 7;
}

/** Normalize API payload → strict MenuPriceRule (safe defaults, no throw). */
export function normalizeMenuPriceRule(
    raw: Record<string, unknown>,
): MenuPriceRule {
    const status = String(raw.status ?? "DRAFT");
    const scheduleKind = String(raw.scheduleKind ?? "RECURRING");
    const adjustmentKind = String(raw.adjustmentKind ?? "PERCENT_OFF");
    const scopeKind = String(raw.scopeKind ?? "ALL_ITEMS");
    const daysRaw = Array.isArray(raw.daysOfWeek) ? raw.daysOfWeek : [];
    const daysOfWeek = daysRaw.map(d => Number(d)).filter(isIsoWeekday);

    const targetsRaw = Array.isArray(raw.targets) ? raw.targets : [];
    const targets: MenuPriceRuleTarget[] = targetsRaw.map(t => {
        const row = (t ?? {}) as Record<string, unknown>;
        const rawFixedPrice = row.fixedPrice;
        const fixedPrice =
            typeof rawFixedPrice === "string" && rawFixedPrice.trim() !== ""
                ? rawFixedPrice
                : typeof rawFixedPrice === "number" &&
                    Number.isFinite(rawFixedPrice)
                  ? String(rawFixedPrice)
                  : null;
        return {
            fixedPrice,
            menuItemId:
                typeof row.menuItemId === "string" ? row.menuItemId : null,
            menuCategoryId:
                typeof row.menuCategoryId === "string"
                    ? row.menuCategoryId
                    : null,
        };
    });

    return {
        id: String(raw.id ?? ""),
        name: String(raw.name ?? ""),
        status: isMenuPriceRuleStatus(status) ? status : "DRAFT",
        scheduleKind: isMenuPriceScheduleKind(scheduleKind)
            ? scheduleKind
            : "RECURRING",
        daysOfWeek,
        startLocalTime:
            typeof raw.startLocalTime === "string" ? raw.startLocalTime : null,
        endLocalTime:
            typeof raw.endLocalTime === "string" ? raw.endLocalTime : null,
        startsAt: typeof raw.startsAt === "string" ? raw.startsAt : null,
        endsAt: typeof raw.endsAt === "string" ? raw.endsAt : null,
        adjustmentKind: isMenuPriceAdjustmentKind(adjustmentKind)
            ? adjustmentKind
            : "PERCENT_OFF",
        adjustmentValue: String(raw.adjustmentValue ?? "0"),
        scopeKind: isMenuPriceScopeKind(scopeKind) ? scopeKind : "ALL_ITEMS",
        priority: Number(raw.priority ?? 0) || 0,
        targets,
        isActiveNow: Boolean(raw.isActiveNow),
        createdAt: String(raw.createdAt ?? ""),
        updatedAt: String(raw.updatedAt ?? ""),
    };
}

export function validAdjustment(value: string, kind: MenuPriceAdjustmentKind) {
    return (
        /^\d+(?:\.\d{1,2})?$/.test(value) &&
        Number(value) <=
            (kind.startsWith("PERCENT") ? 100 : Number.MAX_SAFE_INTEGER / 100)
    );
}

// Calculate in hundredths, with the same half-up rounding as checkout.
export function previewItemPrice(
    price: string,
    kind: MenuPriceAdjustmentKind,
    value: string,
) {
    if (!validAdjustment(value, kind)) return null;
    const cents = (raw: string) => {
        const [whole, fraction = ""] = raw.split(".");
        return BigInt(whole + fraction.padEnd(2, "0").slice(0, 2));
    };
    const base = cents(price);
    const amount = cents(value);
    const delta = kind.endsWith("_OFF") ? -amount : amount;
    const adjusted =
        kind === "FIXED_PRICE"
            ? amount
            : kind.startsWith("PERCENT")
              ? (base * (BigInt(10000) + delta) + BigInt(5000)) / BigInt(10000)
              : base + delta;
    const digits = (adjusted < BigInt(0) ? BigInt(0) : adjusted)
        .toString()
        .padStart(3, "0");
    return digits.slice(0, -2) + "." + digits.slice(-2);
}
