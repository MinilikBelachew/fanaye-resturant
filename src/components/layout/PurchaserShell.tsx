"use client";

import type { ReactNode } from "react";
import { ShoppingBag } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppSelector } from "@/context/hooks";
import AccountMenu from "@/components/layout/AccountMenu";
import { ThemeToggleButton } from "@/components/theme/ThemeSwitcher";
import { APP_CONTENT_MAX_CLASS } from "@/components/layout/contentWidth";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";

export default function PurchaserShell({ children }: { children: ReactNode }) {
    const t = useTranslations("purchaser");
    const staff = useAppSelector(selectCurrentStaff);

    return (
        <div className="flex h-svh flex-col overflow-hidden bg-slate-50 dark:bg-background">
            <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b border-hairline bg-white/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-white/80 dark:bg-card/90">
                <div className="flex items-center gap-2.5">
                    <div className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <ShoppingBag className="size-5" />
                    </div>
                    <div>
                        <div className="flex items-center gap-1.5">
                            <span className="text-[14px] font-bold tracking-tight text-foreground">
                                {t("portalTitle")}
                            </span>
                            <span className="rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
                                {t("portalBadge")}
                            </span>
                        </div>
                        <p className="text-[11px] text-slate-gray line-clamp-1">
                            {staff?.name || t("defaultName")}
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <ThemeToggleButton />
                    <AccountMenu />
                </div>
            </header>

            <main className="app-scroll flex-1 overflow-y-auto">
                <div
                    className={`mx-auto w-full ${APP_CONTENT_MAX_CLASS} p-4 pb-12 sm:p-6`}
                >
                    {children}
                </div>
            </main>
        </div>
    );
}
