"use client";

import type { ReactNode } from "react";
import { LogOut, ShoppingBag } from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import AccountMenu from "@/components/layout/AccountMenu";
import { ThemeToggleButton } from "@/components/theme/ThemeSwitcher";
import { APP_CONTENT_MAX_CLASS } from "@/components/layout/contentWidth";
import {
    getPostSignOutPath,
    performSignOut,
} from "@/domains/identity/application/signOut";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { useRouter } from "@/i18n/navigation";

export default function PurchaserShell({ children }: { children: ReactNode }) {
    const t = useTranslations("purchaser");
    const tTopBar = useTranslations("topbar");
    const staff = useAppSelector(selectCurrentStaff);
    const dispatch = useAppDispatch();
    const router = useRouter();

    async function logOut() {
        const role = staff?.role;
        await performSignOut(dispatch);
        router.push(getPostSignOutPath(role));
    }

    return (
        <div className="flex h-svh flex-col overflow-hidden bg-slate-50 dark:bg-background">
            <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-hairline bg-white/95 px-3 backdrop-blur supports-[backdrop-filter]:bg-white/80 sm:px-4 dark:bg-card/90">
                <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary sm:size-9">
                        <ShoppingBag className="size-4 sm:size-5" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                            <span className="truncate text-[13px] font-bold tracking-tight text-foreground sm:text-[14px]">
                                {t("portalTitle")}
                            </span>
                            <span className="hidden rounded-full bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary sm:inline">
                                {t("portalBadge")}
                            </span>
                        </div>
                        <p className="line-clamp-1 text-[11px] text-slate-gray">
                            {staff?.name || t("defaultName")}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => void logOut()}
                        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-destructive/35 bg-destructive/10 px-2 text-[11px] font-semibold text-destructive transition-colors hover:bg-destructive/15"
                        title={tTopBar("logOut")}
                        aria-label={tTopBar("logOut")}
                    >
                        <LogOut className="size-3 shrink-0" />
                        <span className="truncate">{tTopBar("logOut")}</span>
                    </button>
                </div>

                <div className="ml-auto flex shrink-0 items-center gap-1.5">
                    <ThemeToggleButton />
                    <AccountMenu compact />
                </div>
            </header>

            <main className="app-scroll flex-1 overflow-y-auto">
                <div
                    className={`mx-auto w-full ${APP_CONTENT_MAX_CLASS} p-3 pb-10 sm:p-6`}
                >
                    {children}
                </div>
            </main>
        </div>
    );
}
