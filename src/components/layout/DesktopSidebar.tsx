"use client";

import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import {
    getPostSignOutPath,
    performSignOut,
} from "@/domains/identity/application/signOut";
import SidebarNav from "@/components/layout/SidebarNav";
import { useSidebarUi } from "@/components/layout/SidebarUi";
import { useRoleNav } from "@/domains/identity/application/useRoleNav";
import { isStationRole } from "@/domains/identity/domain/role";
import { useCurrentStationQueue } from "@/domains/fulfillment/application/useCurrentStationQueue";
import RoleSwitcher from "@/domains/identity/ui/session/RoleSwitcher";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { Link, useRouter } from "@/i18n/navigation";
import { RestorchLogo } from "@/components/common/RestorchLogo";
import { cn } from "@/lib/utils";

function SidebarSkeleton({ collapsed }: { collapsed: boolean }) {
    if (collapsed) {
        return (
            <nav
                aria-busy="true"
                className="sidebar-scroll mt-5 flex min-h-0 flex-1 flex-col items-center gap-2 px-2 py-2"
            >
                {Array.from({ length: 6 }).map((_, i) => (
                    <div
                        key={i}
                        className="size-10 animate-pulse rounded-full bg-background/70"
                    />
                ))}
            </nav>
        );
    }
    return (
        <nav
            aria-busy="true"
            className="sidebar-scroll mt-4 flex min-h-0 flex-1 flex-col gap-2 px-3 pb-3"
        >
            {Array.from({ length: 7 }).map((_, i) => (
                <div
                    key={i}
                    className="h-9 animate-pulse rounded-full bg-background/70"
                />
            ))}
        </nav>
    );
}

export default function DesktopSidebar({ className }: { className?: string }) {
    const staff = useAppSelector(selectCurrentStaff);
    const router = useRouter();
    const dispatch = useAppDispatch();
    const tTopBar = useTranslations("topbar");
    const { collapsed } = useSidebarUi();
    const isStation = Boolean(staff && isStationRole(staff.role));
    const { counts: liveCounts, directOrderEnabled } = useCurrentStationQueue(
        staff?.role,
        isStation,
    );
    const { sections, navReady } = useRoleNav(staff?.role ?? null, {
        directOrderEnabled,
    });
    const counts = staff && isStationRole(staff.role) ? liveCounts : null;
    if (!staff) return null;

    async function logOut() {
        const role = staff?.role;
        await performSignOut(dispatch);
        router.push(getPostSignOutPath(role));
    }

    return (
        <aside
            className={cn(
                "flex h-svh shrink-0 flex-col bg-background p-3",
                collapsed ? "w-[88px]" : "w-[270px]",
                className,
            )}
        >
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border border-border bg-muted/50 shadow-sm dark:bg-card">
                <div
                    className={cn(
                        "flex shrink-0 items-center justify-between border-b border-border/40 py-3",
                        collapsed ? "justify-center px-2" : "px-4",
                    )}
                >
                    <Link
                        href="/"
                        className="flex items-center overflow-hidden transition-opacity hover:opacity-85"
                        title="Restorch OS"
                    >
                        {collapsed ? (
                            <RestorchLogo variant="mark" height={28} />
                        ) : (
                            <RestorchLogo variant="full" height={24} />
                        )}
                    </Link>
                </div>

                <div
                    className={cn(
                        "flex shrink-0 flex-col",
                        collapsed ? "items-center px-2.5 pt-3" : "px-4 pt-3",
                    )}
                >
                    <RoleSwitcher compact={collapsed} />
                </div>

                {navReady ? (
                    <SidebarNav
                        collapsed={collapsed}
                        sections={sections}
                        badges={counts ?? undefined}
                    />
                ) : (
                    <SidebarSkeleton collapsed={collapsed} />
                )}

                <div
                    className={cn(
                        "mt-auto shrink-0 border-t border-border",
                        collapsed ? "flex justify-center p-2.5" : "p-3",
                    )}
                >
                    <button
                        type="button"
                        title={tTopBar("logOut")}
                        aria-label={tTopBar("logOut")}
                        className={cn(
                            "flex items-center gap-3 rounded-full text-[13px] text-foreground/80 transition-colors",
                            "hover:bg-secondary hover:text-foreground",
                            collapsed
                                ? "size-10 justify-center"
                                : "h-9 w-full px-3",
                        )}
                        onClick={logOut}
                    >
                        <LogOut className="size-4 shrink-0 text-muted-foreground" />
                        {collapsed ? null : <span>{tTopBar("logOut")}</span>}
                    </button>
                </div>
            </div>
        </aside>
    );
}
