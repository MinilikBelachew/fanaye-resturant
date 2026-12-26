"use client";

import { Clock3, HandCoins, Phone, UserRound, Wallet } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const ITEMS = [
    {
        href: "/dispatcher",
        navKey: "calls" as const,
        fallback: "Calls",
        icon: Phone,
        exact: true as const,
    },
    {
        href: "/dispatcher/unpaid",
        navKey: "unpaid" as const,
        fallback: "Unpaid",
        icon: HandCoins,
    },
    {
        href: "/dispatcher/cash",
        navKey: "cashShort" as const,
        fallback: "Cash",
        icon: Wallet,
    },
    {
        href: "/dispatcher/shift",
        navKey: "shift" as const,
        fallback: "Shift",
        icon: Clock3,
    },
    {
        href: "/dispatcher/profile",
        navKey: "profileShort" as const,
        fallback: "Profile",
        icon: UserRound,
    },
];

export default function DispatcherBottomNav() {
    const pathname = usePathname();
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
                    const label =
                        typeof tNav.has === "function" && tNav.has(item.navKey)
                            ? tNav(item.navKey)
                            : item.fallback;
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
