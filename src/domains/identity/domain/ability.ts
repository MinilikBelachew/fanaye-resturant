import { useMemo } from "react";
import { useAppSelector } from "@/context/hooks";
import type { AbilityRule } from "./authContext";

export type AppAction =
    | "manage"
    | "create"
    | "read"
    | "update"
    | "delete"
    | "request"
    | "generate"
    | "collect"
    | "extract"
    | "initiate"
    | "receive"
    | "resolve"
    | "reconcile"
    | "prepare"
    | "approve"
    | "lock"
    | "operate"
    | "acknowledge"
    | "start_prep"
    | "mark_ready"
    | "report_cannot"
    | "serve"
    | "send_kitchen"
    | "override"
    | "assign"
    | "issue"
    | "return"
    | "count"
    | "waste"
    | "catalog"
    | "view_cost"
    | "create_item"
    | "purchase";

export type AppSubject =
    | "all"
    | "Menu"
    | "Catalog"
    | "Site"
    | "Inventory"
    | "InventoryMaterial"
    | "Order"
    | "WaiterMenu"
    | "Bill"
    | "BillQueue"
    | "Payment"
    | "Receipt"
    | "CashDrop"
    | "CashPouch"
    | "CashierDrawer"
    | "Table"
    | "Floor"
    | "Room"
    | "RoomStay"
    | "RoomSession"
    | "Station"
    | "Staff"
    | "Shift"
    | "Approval"
    | "Report"
    | "Dashboard"
    | "WaiterPerformance"
    | "QrMenuAdmin"
    | "Finance"
    | "DailyClose"
    | "Audit"
    | "Marketing"
    | "Talent"
    | "MarketPrices";

function asArray(val: string | string[] | undefined): string[] {
    if (!val) return [];
    return Array.isArray(val) ? val : [val];
}

/**
 * Evaluates CASL rules fetched from GET /auth/ability.
 * Mirrors CASL's rule matching order (later rules override earlier ones,
 * 'manage' matches any action, 'all' matches any subject).
 */
export function canDo(
    rules: readonly AbilityRule[] | undefined | null,
    action: AppAction,
    subject: AppSubject,
): boolean {
    if (!Array.isArray(rules) || rules.length === 0) return false;
    let allowed = false;
    for (const rule of rules) {
        const actions = asArray(rule.action);
        const subjects = asArray(rule.subject);
        const actionMatches =
            actions.includes(action) || actions.includes("manage");
        const subjectMatches =
            subjects.length === 0 ||
            subjects.includes(subject) ||
            subjects.includes("all");
        if (actionMatches && subjectMatches) {
            allowed = !rule.inverted;
        }
    }
    return allowed;
}

export function canDoAny(
    rules: readonly AbilityRule[] | undefined | null,
    checks: ReadonlyArray<readonly [AppAction, AppSubject]>,
): boolean {
    return checks.some(([action, subject]) => canDo(rules, action, subject));
}

/**
 * Evaluates a permission explicitly without letting subject-level "manage"
 * act as a wildcard (only "manage" on "all" still matches everything).
 */
export function canDoExact(
    rules: readonly AbilityRule[] | undefined | null,
    action: AppAction,
    subject: AppSubject,
): boolean {
    if (!Array.isArray(rules) || rules.length === 0) return false;
    let allowed = false;
    for (const rule of rules) {
        const actions = asArray(rule.action);
        const subjects = asArray(rule.subject);
        const subjectMatches =
            subjects.length === 0 ||
            subjects.includes(subject) ||
            subjects.includes("all");
        const actionMatches =
            actions.includes(action) ||
            (actions.includes("manage") && subjects.includes("all"));
        if (actionMatches && subjectMatches) {
            allowed = !rule.inverted;
        }
    }
    return allowed;
}

export function useAppAbility() {
    const abilityRules = useAppSelector(state => state.identity.abilityRules);

    return useMemo(
        () => ({
            rules: abilityRules ?? [],
            loaded: abilityRules !== null,
            can: (action: AppAction, subject: AppSubject) =>
                canDo(abilityRules, action, subject),
            canAny: (checks: ReadonlyArray<readonly [AppAction, AppSubject]>) =>
                canDoAny(abilityRules, checks),
            canExact: (action: AppAction, subject: AppSubject) =>
                canDoExact(abilityRules, action, subject),
        }),
        [abilityRules],
    );
}
