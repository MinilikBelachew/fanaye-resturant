"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Menu, X } from "lucide-react";
import { useAppSelector } from "@/context/hooks";
import AccountMenu from "@/components/layout/AccountMenu";
import { ThemeToggleButton } from "@/components/theme/ThemeSwitcher";
import AppTopBar from "@/components/layout/AppTopBar";
import WaiterBottomNav from "@/components/layout/WaiterBottomNav";
import WaiterNavPanel from "@/components/layout/WaiterNavPanel";
import { useSidebarUi } from "@/components/layout/SidebarUi";
import ShiftTopBarPill from "@/components/layout/ShiftTopBarPill";
import OpsNotificationsBell from "@/domains/notifications/ui/OpsNotificationsBell";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { APP_CONTENT_MAX_CLASS } from "@/components/layout/contentWidth";
import { usePathname } from "@/i18n/navigation";
import { useTranslations } from "next-intl";

export default function WaiterShell({ children }: { children: ReactNode }) {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();
    const { collapsed } = useSidebarUi();
    const staff = useAppSelector(selectCurrentStaff);
    const t = useTranslations("waiter");

    useEffect(() => {
        setOpen(false);
    }, [pathname]);

    const title = pathname.startsWith("/waiter/ready")
        ? t("navReady")
        : pathname.startsWith("/waiter/notifications")
          ? t("navNotifications")
          : pathname.startsWith("/waiter/shift")
            ? t("navShift")
            : pathname.startsWith("/waiter/profile")
              ? t("navProfile")
              : pathname.startsWith("/waiter/tables/")
                ? t("navTable")
                : t("navTables");

    return (
        <div className="flex h-svh overflow-hidden bg-white dark:bg-background">
            <aside
                className={
                    collapsed
                        ? "hidden h-svh w-16 shrink-0 border-r border-hairline bg-white dark:bg-card lg:flex"
                        : "hidden h-svh w-[280px] shrink-0 p-3 bg-white dark:bg-background lg:flex"
                }
            >
                <WaiterNavPanel collapsed={collapsed} />
            </aside>

            {open ? (
                <div className="fixed inset-0 z-50 lg:hidden">
                    <button
                        type="button"
                        aria-label={t("closeMenu")}
                        className="absolute inset-0 bg-black/40"
                        onClick={() => setOpen(false)}
                    />
                    <aside className="absolute top-0 left-0 h-full w-[min(86vw,320px)] p-3 bg-white dark:bg-background">
                        <WaiterNavPanel onNavigate={() => setOpen(false)} />
                    </aside>
                </div>
            ) : null}

            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white dark:bg-background lg:border-l lg:border-hairline">
                <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-black/[0.08] bg-white px-2.5 sm:px-4 dark:border-white/[0.1] dark:bg-background lg:hidden">
                    <button
                        type="button"
                        className="flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-secondary"
                        onClick={() => setOpen(true)}
                        aria-label={t("openMenu")}
                    >
                        {open ? (
                            <X className="size-4" />
                        ) : (
                            <Menu className="size-4" />
                        )}
                    </button>
                    <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-semibold tracking-tight">
                            {title}
                        </p>
                        {staff ? (
                            <p className="truncate text-[10px] text-slate-gray">
                                {staff.name}
                            </p>
                        ) : null}
                    </div>
                    <div className="shrink-0">
                        <ShiftTopBarPill />
                    </div>
                    <OpsNotificationsBell />
                    <ThemeToggleButton />
                    <AccountMenu compact />
                </header>

                <AppTopBar className="hidden bg-white dark:bg-background lg:flex" />

                <main
                    className={`app-scroll mx-auto w-full ${APP_CONTENT_MAX_CLASS} flex-1 bg-white p-4 md:p-6 md:pb-8 dark:bg-background lg:p-8`}
                >
                    {children}
                </main>

                <div className="shrink-0 md:hidden">
                    <WaiterBottomNav />
                </div>
            </div>
        </div>
    );
}
