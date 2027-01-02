"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import { useWaiterTablesQuery } from "@/context/services/floorApi";
import {
    getPostSignOutPath,
    performSignOut,
} from "@/domains/identity/application/signOut";
import SidebarNav from "@/components/layout/SidebarNav";
import { navForRole } from "@/domains/identity/application/nav";
import RoleSwitcher from "@/domains/identity/ui/session/RoleSwitcher";
import { RestorchLogo } from "@/components/common/RestorchLogo";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { useRouter } from "@/i18n/navigation";

export default function WaiterNavPanel({
    onNavigate,
    collapsed = false,
}: {
    onNavigate?: () => void;
    collapsed?: boolean;
}) {
    const staff = useAppSelector(selectCurrentStaff);
    const roomsEnabled = useAppSelector(
        state => state.identity.session?.roomsEnabled,
    );
    const waiterCanGenerateBill = useAppSelector(
        state => state.identity.session?.waiterCanGenerateBill,
    );
    const waiterFloorMode = useAppSelector(
        state => state.identity.session?.waiterFloorMode,
    );
    const waiterDetailHistoryEnabled = useAppSelector(
        state => state.identity.session?.waiterDetailHistoryEnabled,
    );
    const router = useRouter();
    const dispatch = useAppDispatch();
    const tTopBar = useTranslations("topbar");
    const polling = usePollingOptions("live");
    const { data: floor } = useWaiterTablesQuery("my", {
        skip: !staff,
        ...polling,
    });
    const readyCount =
        floor?.data.reduce((sum, table) => sum + table.readyItemCount, 0) ?? 0;
    if (!staff) return null;

    const waiterSections = navForRole("waiter", {
        roomsEnabled: roomsEnabled === true,
        waiterCanGenerateBill: waiterCanGenerateBill === true,
        waiterDetailHistoryEnabled: waiterDetailHistoryEnabled !== false,
        waiterFloorMode: waiterFloorMode === "ROSTER" ? "ROSTER" : "SHIFT",
    });
    const extraBadges: Record<string, number> =
        readyCount > 0 ? { "/waiter/ready": readyCount } : {};

    async function logOut() {
        await performSignOut(dispatch);
        router.push(getPostSignOutPath("waiter"));
    }

    if (collapsed) {
        return (
            <div className="flex h-full w-full flex-col bg-card py-3">
                <div className="flex flex-col items-center gap-2.5 pb-3 border-b border-border/60">
                    <RestorchLogo variant="mark" height={26} />
                    <RoleSwitcher compact />
                </div>
                <SidebarNav
                    collapsed
                    sections={waiterSections}
                    extraBadges={extraBadges}
                    onNavigate={onNavigate}
                />
                <div className="mt-auto flex justify-center border-t border-border/60 pt-3">
                    <button
                        type="button"
                        title={tTopBar("logOut")}
                        aria-label={tTopBar("logOut")}
                        className="flex size-10 items-center justify-center rounded-xl border border-transparent text-muted-foreground transition-colors hover:border-hairline hover:bg-secondary hover:text-foreground"
                        onClick={logOut}
                    >
                        <LogOut className="size-4" />
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex h-full w-full flex-col overflow-hidden rounded-[22px] border border-border/80 bg-card shadow-sm">
            <div className="shrink-0 p-3 border-b border-border/60">
                <div className="pb-2.5 mb-2.5 border-b border-border/40 flex items-center justify-between">
                    <RestorchLogo variant="full" height={22} />
                </div>
                <RoleSwitcher />
            </div>
            <SidebarNav
                sections={waiterSections}
                extraBadges={extraBadges}
                onNavigate={onNavigate}
            />
            <div className="shrink-0 border-t border-border/60 p-3">
                <button
                    type="button"
                    className="flex h-9 w-full items-center gap-2 rounded-xl border border-hairline bg-secondary/50 px-3 text-[12.5px] font-semibold text-foreground transition-colors hover:bg-secondary"
                    onClick={logOut}
                >
                    <LogOut className="size-3.5 shrink-0 text-muted-foreground" />
                    <span>{tTopBar("logOut")}</span>
                </button>
            </div>
        </div>
    );
}
