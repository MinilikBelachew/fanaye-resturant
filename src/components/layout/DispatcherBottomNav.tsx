"use client";

import { Clock3, HandCoins, Phone, UserRound, Wallet } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
    {
        href: "/dispatcher",
        en: "Calls",
        am: "ጥሪዎች",
        icon: Phone,
        exact: true as const,
    },
    {
        href: "/dispatcher/unpaid",
        en: "Unpaid",
        am: "ያልተከፈለ",
        icon: HandCoins,
    },
    {
        href: "/dispatcher/cash",
        en: "Cash",
        am: "ጥሬ ገንዘብ",
        icon: Wallet,
    },
    {
        href: "/dispatcher/shift",
        en: "Shift",
        am: "ፈረቃ",
        icon: Clock3,
    },
    {
        href: "/dispatcher/profile",
        en: "Profile",
        am: "መገለጫ",
        icon: UserRound,
    },
];

export default function DispatcherBottomNav() {
    const pathname = usePathname();
    const isAm = useLocale() === "am";
    const tNav = useTranslations("appNav");

    return (
        <nav className="border-t border-hairline bg-card/95 backdrop-blur">
            <ul className="mx-auto grid max-w-lg grid-cols-5">
                {ITEMS.map(item => {
                    const Icon = item.icon;
                    const active =
                        "exact" in item && item.exact
                            ? pathname === item.href ||
                              pathname.startsWith("/dispatcher/calls")
                            : pathname.startsWith(item.href);
                    const navKey =
                        item.href === "/dispatcher"
                            ? "calls"
                            : item.href === "/dispatcher/unpaid"
                              ? "unpaid"
                              : item.href === "/dispatcher/shift"
                                ? "shift"
                                : item.href === "/dispatcher/profile"
                                  ? "profile"
                                  : null;
                    const label =
                        navKey && tNav.has(navKey)
                            ? tNav(navKey)
                            : isAm
                              ? item.am
                              : item.en;
                    return (
                        <li key={item.href}>
                            <Link
                                href={item.href}
                                className={cn(
                                    "relative flex flex-col items-center gap-1 py-3 text-[11px] font-medium transition-colors sm:text-[12px]",
                                    active ? "text-brand" : "text-slate-gray",
                                )}
                            >
                                <Icon className="size-5" />
                                {label}
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </nav>
    );
}
