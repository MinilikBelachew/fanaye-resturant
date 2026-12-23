"use client";

import { useEffect } from "react";
import { useAppSelector } from "@/context/hooks";
import { useAbilityQuery } from "@/context/services/authApi";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import {
    homePathForRole,
    roleAllowsPath,
} from "@/domains/identity/application/homePath";
import { pickRoleAccessPathGrants } from "@/domains/identity/application/pickRoleAccessGrants";
import DispatcherShell from "@/components/layout/DispatcherShell";
import DriverShell from "@/components/layout/DriverShell";
import PurchaserShell from "@/components/layout/PurchaserShell";
import ResponsiveDeskShell from "@/components/layout/ResponsiveDeskShell";
import WaiterShell from "@/components/layout/WaiterShell";
import { SidebarUiProvider } from "@/components/layout/SidebarUi";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import SingleTabGuard from "@/components/pwa/SingleTabGuard";
import ImpersonationBanner from "@/domains/identity/ui/session/ImpersonationBanner";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { usePathname, useRouter } from "@/i18n/navigation";

const BAKERY_REDIRECT: Record<string, string> = {
    "/manager/tables": "/manager/menu",
    "/manager/waiters": "/manager/menu",
    "/manager/stations": "/manager/menu",
    "/manager/live": "/manager/menu",
    "/cashier/bills": "/cashier/sale",
    "/cashier/notifications": "/cashier",
    "/cashier/cash-drops": "/cashier",
};

export default function AppShell({ children }: { children: React.ReactNode }) {
    const staff = useAppSelector(selectCurrentStaff);
    const hydrated = useAppSelector(state => state.identity.hydrated);
    const serviceMode = useAppSelector(
        state => state.identity.session?.serviceMode,
    );
    const abilityRules = useAppSelector(state => state.identity.abilityRules);
    useAbilityQuery(undefined, { skip: !staff });
    const needsFloorGrants =
        staff?.role === "supervisor" || staff?.role === "cashier";
    const { data: chefSettings } = useGetChefSettingsQuery(undefined, {
        skip: !staff || !needsFloorGrants,
    });
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        if (!hydrated) return;
        if (!staff) {
            router.replace("/sign-in");
            return;
        }
        if (abilityRules === null) return;
        if (needsFloorGrants && chefSettings === undefined) return;
        const home = homePathForRole(staff.role);
        const grants = pickRoleAccessPathGrants(chefSettings);
        if (!roleAllowsPath(staff.role, pathname, abilityRules, grants)) {
            router.replace(home);
            return;
        }
        // Bakery redirects manager floor routes to menu — skip for supervisor
        // (they have no menu access; keep live/waiters/tables).
        if (serviceMode === "BAKERY" && staff.role !== "supervisor") {
            const rest = pathname.replace(/^\/(en|am|ru|uz)/, "") || "/";
            for (const [from, to] of Object.entries(BAKERY_REDIRECT)) {
                if (rest === from || rest.startsWith(`${from}/`)) {
                    router.replace(to);
                    return;
                }
            }
        }
    }, [
        hydrated,
        staff,
        pathname,
        router,
        serviceMode,
        abilityRules,
        needsFloorGrants,
        chefSettings,
    ]);

    if (!hydrated) {
        return (
            <div className="flex h-svh w-full items-center justify-center bg-background">
                <RestorchLoader
                    variant="reveal"
                    size="xl"
                    label="Restorch OS"
                    subLabel="Initializing session..."
                />
            </div>
        );
    }

    if (!staff) return null;

    const content =
        staff.role === "waiter" ? (
            <WaiterShell>{children}</WaiterShell>
        ) : staff.role === "dispatcher" ? (
            <DispatcherShell>{children}</DispatcherShell>
        ) : staff.role === "driver" ? (
            <DriverShell>{children}</DriverShell>
        ) : staff.role === "purchaser" ? (
            <PurchaserShell>{children}</PurchaserShell>
        ) : (
            <ResponsiveDeskShell role={staff.role}>
                {children}
            </ResponsiveDeskShell>
        );

    const guardedContent = (
        <>
            <ImpersonationBanner />
            {content}
        </>
    );

    return (
        <SidebarUiProvider>
            {staff.role === "super_admin" ? (
                guardedContent
            ) : (
                <SingleTabGuard>{guardedContent}</SingleTabGuard>
            )}
        </SidebarUiProvider>
    );
}
