import { tRuntime } from "@/lib/i18nRuntime";

type PatternVars = Record<string, string | number>;
type PatternMatch = {
    key: string;
    vars?: PatternVars;
};
type PatternRule = {
    re: RegExp;
    map: (m: RegExpExecArray) => PatternMatch;
};

function localizeStatusToken(raw: string): string {
    const trimmed = raw.trim();
    const upper = trimmed.toUpperCase().replace(/\s+/g, "_");
    return tRuntime("apiErrors", `statuses.${upper}`) ?? trimmed;
}

function localizeFieldName(rawField: string): string {
    const cleaned = rawField.trim();
    const byKey = tRuntime("apiErrors", `fields.${cleaned}`);
    if (byKey) return byKey;
    return cleaned.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
}

const VALIDATOR_RULES: Array<{
    re: RegExp;
    key: string;
    extra?: (m: RegExpExecArray) => PatternVars;
}> = [
    { re: /^(.+?)\s+should not be empty$/i, key: "shouldNotBeEmpty" },
    { re: /^(.+?)\s+must be a string$/i, key: "mustBeString" },
    { re: /^(.+?)\s+must be an integer number$/i, key: "mustBeInt" },
    {
        re: /^(.+?)\s+must be a number(?:\s+conforming to the specified constraints)?$/i,
        key: "mustBeNumber",
    },
    { re: /^(.+?)\s+must be a boolean value$/i, key: "mustBeBoolean" },
    { re: /^(.+?)\s+must be an email$/i, key: "mustBeEmail" },
    { re: /^(.+?)\s+must be a UUID$/i, key: "mustBeUuid" },
    {
        re: /^(.+?)\s+must not be less than\s+([^\s.]+)$/i,
        key: "minValue",
        extra: m => ({ limit: m[2] }),
    },
    {
        re: /^(.+?)\s+must not be greater than\s+([^\s.]+)$/i,
        key: "maxValue",
        extra: m => ({ limit: m[2] }),
    },
    {
        re: /^(.+?)\s+must be longer than or equal to\s+(\d+)\s+characters$/i,
        key: "minLength",
        extra: m => ({ limit: m[2] }),
    },
    {
        re: /^(.+?)\s+must be shorter than or equal to\s+(\d+)\s+characters$/i,
        key: "maxLength",
        extra: m => ({ limit: m[2] }),
    },
    {
        re: /^(.+?)\s+must be one of the following values:\s+.+$/i,
        key: "mustBeIn",
    },
    { re: /^(.+?)\s+must be an array$/i, key: "mustBeArray" },
    { re: /^(.+?)\s+must be an object$/i, key: "mustBeObject" },
];

export function matchValidatorMessage(msg: string): string | null {
    for (const rule of VALIDATOR_RULES) {
        const m = rule.re.exec(msg.trim());
        if (!m) continue;
        const field = localizeFieldName(m[1]);
        const vars: PatternVars = {
            field,
            ...(rule.extra ? rule.extra(m) : {}),
        };
        const out = tRuntime("apiErrors", `validators.${rule.key}`, vars);
        if (out) return out;
    }
    return null;
}

const PATTERN_RULES: PatternRule[] = [
    {
        re: /^"([^"]+)" is a built-in unit and cannot be redefined\.?$/,
        map: m => ({ key: "builtInUnitRedefine", vars: { code: m[1] } }),
    },
    {
        re: /^"([^"]+)" is currently sold out\.?$/,
        map: m => ({ key: "itemSoldOutNamed", vars: { item: m[1] } }),
    },
    {
        re: /^"([^"]+)" is unavailable [—-] its prep station is offline\.?$/,
        map: m => ({ key: "itemStationOfflineNamed", vars: { item: m[1] } }),
    },
    {
        re: /^(.+?) has a ([a-z_ ]+) cash drop\.?$/i,
        map: m => ({
            key: "waiterCashDropStatus",
            vars: { waiter: m[1], status: localizeStatusToken(m[2]) },
        }),
    },
    {
        re: /^(\d+)[x×]\s+(.+?)\s+on\s+(.+?)\s+is still\s+([A-Z_]+)\.?$/,
        map: m => ({
            key: "ticketStillOnSeat",
            vars: {
                qty: m[1],
                item: m[2],
                seat: m[3],
                state: localizeStatusToken(m[4]),
            },
        }),
    },
    {
        re: /^(Cash collection|Waiter) reports are restricted for F&B Manager\.?$/,
        map: m => ({ key: "reportsRestrictedFnb", vars: { section: m[1] } }),
    },
    {
        re: /^(.+?) has not submitted reconciliation\.?$/,
        map: m => ({ key: "cashierNoRecon", vars: { cashier: m[1] } }),
    },
    {
        re: /^(.+?) reconciliation is flagged\.?$/,
        map: m => ({ key: "cashierReconFlagged", vars: { cashier: m[1] } }),
    },
    {
        re: /^(.+?) is still open from ([^.]+)\. Close it before lock\.?$/,
        map: m => ({
            key: "seatStillOpenFromDate",
            vars: { seat: m[1], date: m[2] },
        }),
    },
    {
        re: /^(.+?) is still ([A-Z_]+)\.?$/,
        map: m => ({
            key: "tableStillStatus",
            vars: { seat: m[1], status: localizeStatusToken(m[2]) },
        }),
    },
    {
        re: /^(.+?) is assigned to (.+?) for this shift\.?$/,
        map: m => ({
            key: "tableAssignedToWaiter",
            vars: { table: m[1], waiter: m[2] },
        }),
    },
    {
        re: /^(.+?) is currently served by (.+?)\.?$/,
        map: m => ({
            key: "tableServedByWaiter",
            vars: { table: m[1], waiter: m[2] },
        }),
    },
    {
        re: /^(.+?) has a pending transfer of ([^.]+)\.?$/,
        map: m => ({
            key: "tablePendingTransfer",
            vars: { table: m[1], amount: m[2] },
        }),
    },
    {
        re: /^(.+?) still holds ([^\s]+) ETB\.?$/,
        map: m => ({
            key: "waiterHoldsUndropped",
            vars: { waiter: m[1], amount: m[2] },
        }),
    },
    {
        re: /^(.+?) ended at ([^.]+)\. This shift has expired;/,
        map: m => ({
            key: "shiftExpired",
            vars: { shift: m[1], time: m[2] },
        }),
    },
    {
        re: /^Shift has not started yet\. (.+?) starts at ([^(\s]+) \(clock-in opens in (\d+) min\)\.?$/,
        map: m => ({
            key: "shiftNotStartedYet",
            vars: { shift: m[1], start: m[2], mins: m[3] },
        }),
    },
    {
        re: /^Cashier (.+?) has an open drawer and has not clocked out\./,
        map: m => ({
            key: "cashierDrawerOpenPrevShift",
            vars: { cashier: m[1] },
        }),
    },
    {
        re: /^Receipt amount cannot be less than the bill amount \(ETB ([^)]+)\)\.?$/,
        map: m => ({
            key: "receiptLessThanBill",
            vars: { amount: m[1] },
        }),
    },
    {
        re: /^Guest still owes ETB ([^.]+)\. Collect payment before checkout or enable manager unpaid override\.?$/,
        map: m => ({ key: "guestStillOwesOverride", vars: { amount: m[1] } }),
    },
    {
        re: /^Guest still owes ETB ([^.]+)\. Collect payment before checkout\.?$/,
        map: m => ({ key: "guestStillOwesCheckout", vars: { amount: m[1] } }),
    },
    {
        re: /^Verified ([^\s]+) ETB for this scan, but waiter entered ([^\s]+) ETB\. Short by ([^\s]+) ETB\. Bill still has ([^\s]+) ETB remaining\.?$/,
        map: m => ({
            key: "transferShortfallDetailed",
            vars: {
                verified: m[1],
                claimed: m[2],
                shortfall: m[3],
                due: m[4],
            },
        }),
    },
    {
        re: /^This bank transfer was completed ([^(]+) ago\b/,
        map: m => ({
            key: "transferCompletedTooOld",
            vars: { age: m[1].trim() },
        }),
    },
    {
        re: /^This transfer occurred at ([^,]+), before this visit began at ([^.]+)\./,
        map: m => ({
            key: "transferPredatesVisit",
            vars: { transferTime: m[1].trim(), sessionTime: m[2].trim() },
        }),
    },
    {
        re: /^Not enough "([^"]+)" at main warehouse \(have ([^,]+), need ([^)]+)\)\.?$/,
        map: m => ({
            key: "notEnoughMainWarehouse",
            vars: { item: m[1], have: m[2], need: m[3] },
        }),
    },
    {
        re: /^Not enough "([^"]+)" in Back Store \(have (\S+) ([^,]+), need (\S+) ([^)]+)\)\.?$/,
        map: m => ({
            key: "notEnoughBackStore",
            vars: {
                item: m[1],
                have: m[2],
                unit: m[3],
                need: m[4],
                needUnit: m[5],
            },
        }),
    },
    {
        re: /^Not enough "([^"]+)" at (.+?) for this yield test \(have ([^,]+), purchased ([^)]+)\)\./,
        map: m => ({
            key: "notEnoughYieldTest",
            vars: {
                item: m[1],
                location: m[2],
                have: m[3],
                purchased: m[4],
            },
        }),
    },
    {
        re: /^Not enough "([^"]+)" at (.+?) for "([^"]+)" \(have ([^,]+), need ([^)]+)\)\.?$/,
        map: m => ({
            key: "notEnoughAtLocationForDish",
            vars: {
                item: m[1],
                location: m[2],
                dish: m[3],
                have: m[4],
                need: m[5],
            },
        }),
    },
    {
        re: /^Not enough "([^"]+)" at (.+?) \(have ([^,]+), need ([^)]+)\)\.?$/,
        map: m => ({
            key: "notEnoughAtLocation",
            vars: {
                item: m[1],
                location: m[2],
                have: m[3],
                need: m[4],
            },
        }),
    },
    {
        re: /^Only (\d+) left for (.+)\.?$/,
        map: m => ({
            key: "onlyRemainingLeft",
            vars: { qty: m[1], item: m[2] },
        }),
    },
    {
        re: /^Please select required modifier for (.+)\.?$/,
        map: m => ({ key: "selectRequiredModifierItem", vars: { item: m[1] } }),
    },
    {
        re: /^Room ([^\s]+) needs cleaning first\./,
        map: m => ({ key: "roomNeedsCleaningFirst", vars: { room: m[1] } }),
    },
    {
        re: /^Room ([^\s]+) still has (.+?) checked in\.?$/,
        map: m => ({
            key: "roomStillHasGuest",
            vars: { room: m[1], guest: m[2] },
        }),
    },
    {
        re: /^Room already (occupied|reserved) by (.+?) \(([^→]+) → ([^)]+)\)\.?$/,
        map: m => ({
            key: "roomAlreadyClash",
            vars: {
                status: localizeStatusToken(m[1]),
                guest: m[2],
                from: m[3].trim(),
                to: m[4].trim(),
            },
        }),
    },
    {
        re: /^Plan allows (\d+) active branch\(es\)\./,
        map: m => ({ key: "planBranchLimit", vars: { count: m[1] } }),
    },
    {
        re: /^Table number "([^"]+)" is already used by (.+)\.?$/,
        map: m => ({
            key: "tableNumberAlreadyUsed",
            vars: { num: m[1], name: m[2] },
        }),
    },
    {
        re: /^Cannot convert ([^\s]+) to ([^.(]+)/,
        map: m => ({
            key: "unitConversionIncompatible",
            vars: { fromUnit: m[1], toUnit: m[2].trim() },
        }),
    },
    {
        re: /^A conversion for ([^\s]+) [→-] ([^\s]+) already exists\.?$/,
        map: m => ({
            key: "conversionExists",
            vars: { fromUnit: m[1], toUnit: m[2] },
        }),
    },
    {
        re: /^Bank "([^"]+)" is not enabled for this branch\.?$/,
        map: m => ({ key: "bankNotEnabledBranch", vars: { bank: m[1] } }),
    },
    {
        re: /^Bank key "([^"]+)" already exists\.?$/,
        map: m => ({ key: "bankKeyExists", vars: { bank: m[1] } }),
    },
    {
        re: /^Category "([^"]+)" already exists\.?$/,
        map: m => ({ key: "categoryCodeExists", vars: { code: m[1] } }),
    },
    {
        re: /^Unit "([^"]+)" already exists\.?$/,
        map: m => ({ key: "unitCodeExists", vars: { code: m[1] } }),
    },
    {
        re: /^Unknown unit "([^"]+)"\. Create it under Units first\.?$/,
        map: m => ({ key: "unknownUnitCreateFirst", vars: { code: m[1] } }),
    },
    {
        re: /^Unknown unit "([^"]+)"\. Pick a unit/,
        map: m => ({ key: "unknownUnitCatalog", vars: { code: m[1] } }),
    },
    {
        re: /^Only SUBMITTED requests can be approved \(current: ([^)]+)\)\.?$/,
        map: m => ({
            key: "onlySubmittedApprove",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Only pending or approved requests can be rejected \(current: ([^)]+)\)\.?$/,
        map: m => ({
            key: "onlyPendingReject",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Only PREPARING or APPROVED requests can be dispatched \(current: ([^)]+)\)\.?$/,
        map: m => ({
            key: "onlyPreparingDispatch",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Only SENT, IN_TRANSIT, or ARRIVED transfers can be accepted \(current: ([^)]+)\)\.?$/,
        map: m => ({
            key: "onlyTransferAcceptStates",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Only SENT or IN_TRANSIT transfers can be rejected \(current: ([^)]+)\)\.?$/,
        map: m => ({
            key: "onlyTransferRejectStates",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Only SENT transfers can be dispatched to a driver \(current: ([^)]+)\)\.?$/,
        map: m => ({
            key: "onlyTransferDispatchStates",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Transfer must be IN_TRANSIT before recording arrival \(current: ([^)]+)\)\.?$/,
        map: m => ({
            key: "transferMustInTransitArrived",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Cannot start preparing: request is ([^.]+)\./,
        map: m => ({
            key: "cannotStartPrepStatus",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Received qty for a line must be between 0 and ([^.]+)\.?$/,
        map: m => ({ key: "receivedQtyRange", vars: { sent: m[1] } }),
    },
    {
        re: /^Request already ([^.]+)\.?$/,
        map: m => ({
            key: "requestAlreadyStatus",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Transfer already ([^.]+)\.?$/,
        map: m => ({
            key: "transferAlreadyStatus",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^This handover has already been ([^.]+)\.?$/,
        map: m => ({
            key: "handoverAlreadyStatus",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Sale is already ([^.]+)\.?$/,
        map: m => ({
            key: "saleAlreadyStatus",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Item #(\d+) is not active on (.+)\.?$/,
        map: m => ({
            key: "itemNotActiveOnStation",
            vars: { num: m[1], station: m[2] },
        }),
    },
    {
        re: /^Item #(\d+) is not available\.?$/,
        map: m => ({ key: "itemIndexNotAvailable", vars: { num: m[1] } }),
    },
    {
        re: /^Item is already ([^.]+)\.?$/,
        map: m => ({
            key: "itemAlreadyStatus",
            vars: { status: localizeStatusToken(m[1]) },
        }),
    },
    {
        re: /^Invalid date "([^"]+)"\. Expected format YYYY-MM-DD\.?$/,
        map: m => ({ key: "invalidDateExpectedFormat", vars: { raw: m[1] } }),
    },
    {
        re: /^Invalid date:\s*(.+)$/,
        map: m => ({ key: "invalidDateRaw", vars: { raw: m[1].trim() } }),
    },
    {
        re: /^(.+?) is sold out\.?$/,
        map: m => ({ key: "itemIsSoldOut", vars: { item: m[1] } }),
    },
];

export function matchDynamicErrorPattern(msg: string): string | null {
    const trimmed = msg.trim();
    for (const rule of PATTERN_RULES) {
        const m = rule.re.exec(trimmed);
        if (!m) continue;
        const { key, vars } = rule.map(m);
        const translated = tRuntime("apiErrors", `patterns.${key}`, vars);
        if (translated) return translated;
    }
    return matchValidatorMessage(trimmed);
}
