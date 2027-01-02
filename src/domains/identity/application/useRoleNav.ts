"use client";

import { useMemo } from "react";
import { useAppSelector } from "@/context/hooks";
import { useGetInventoryNetworkStatusQuery } from "@/context/services/inventoryApi";
import { useGetTenantSiteQuery } from "@/context/services/siteApi";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import { isStationRole, type Role } from "../domain/role";
import { navForRole, type NavSection } from "./nav";
import { pickRoleAccessNavOptions } from "./pickRoleAccessGrants";

/**
 * Shared role navigation builder for desktop sidebar, tablet rails, and mobile drawer.
 * Prevents sidebar flicker by reading session-hydrated abilityRules and feature flags,
 * and signals `navReady=false` while required permissions are still loading.
 */
export function useRoleNav(
    role: Role | null | undefined,
    options?: { directOrderEnabled?: boolean },
): { sections: NavSection[]; navReady: boolean } {
    const session = useAppSelector(state => state.identity.session);
    const storeAbilityRules = useAppSelector(
        state => state.identity.abilityRules,
    );
    const abilityRules = storeAbilityRules ?? session?.abilityRules ?? null;

    const isInventoryRole =
        role === "owner" ||
        role === "manager" ||
        role === "fnb_manager" ||
        role === "store_manager";
    const isStation = Boolean(role && isStationRole(role));
    const needsChefSettings =
        role === "cashier" || role === "supervisor" || isStation;
    const needsBlockingChefSettings =
        role === "cashier" || role === "supervisor";

    const { data: networkRes } = useGetInventoryNetworkStatusQuery(undefined, {
        skip: !isInventoryRole || !role,
    });
    const { data: siteRes } = useGetTenantSiteQuery(undefined, {
        skip: !role,
    });
    const { data: chefSettings } = useGetChefSettingsQuery(undefined, {
        skip: !needsChefSettings || !role,
    });

    const site = siteRes?.data;
    const hasMainWarehouse =
        networkRes?.data?.hasMainWarehouse ??
        session?.hasMainWarehouse === true;
    const directOrderEnabled = options?.directOrderEnabled;

    const navReady = Boolean(
        role &&
            abilityRules !== null &&
            (!needsBlockingChefSettings || chefSettings !== undefined),
    );

    const sections = useMemo(() => {
        if (!role || !navReady) return [];
        return navForRole(role, {
            serviceMode: session?.serviceMode,
            roomsEnabled: session?.roomsEnabled === true,
            waiterCanGenerateBill: session?.waiterCanGenerateBill === true,
            waiterDetailHistoryEnabled:
                session?.waiterDetailHistoryEnabled !== false,
            waiterFloorMode:
                session?.waiterFloorMode === "ROSTER" ? "ROSTER" : "SHIFT",
            hasMainWarehouse,
            featureInventory:
                site?.featureInventory ?? session?.featureInventory,
            featureCentralWarehouse:
                site?.featureCentralWarehouse ??
                session?.featureCentralWarehouse,
            featureTelegramBackup:
                site?.featureTelegramBackup ?? session?.featureTelegramBackup,
            featureAiAdvisor:
                site?.featureAiAdvisor ?? session?.featureAiAdvisor,
            featureOutsideOrders:
                site?.featureOutsideOrders ?? session?.featureOutsideOrders,
            ...pickRoleAccessNavOptions(chefSettings),
            stationInventoryEnabled:
                (chefSettings?.stationInventoryEnabled ??
                    session?.stationInventoryEnabled) === true,
            directOrderEnabled,
            abilityRules,
        });
    }, [
        role,
        navReady,
        session?.serviceMode,
        session?.roomsEnabled,
        session?.waiterCanGenerateBill,
        session?.waiterDetailHistoryEnabled,
        session?.waiterFloorMode,
        session?.featureInventory,
        session?.featureCentralWarehouse,
        session?.featureTelegramBackup,
        session?.featureAiAdvisor,
        session?.featureOutsideOrders,
        session?.stationInventoryEnabled,
        hasMainWarehouse,
        site?.featureInventory,
        site?.featureCentralWarehouse,
        site?.featureTelegramBackup,
        site?.featureAiAdvisor,
        site?.featureOutsideOrders,
        chefSettings,
        directOrderEnabled,
        abilityRules,
    ]);

    return { sections, navReady };
}
