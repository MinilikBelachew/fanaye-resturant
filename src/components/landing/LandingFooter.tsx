"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const FOOTER_COLUMNS = [
    {
        titleKey: "colPlatform",
        links: [
            {
                labelKey: "linkFrontOfHouse",
                href: "#connected-platform",
            },
            {
                labelKey: "linkKitchenKds",
                href: "#connected-platform",
            },
            {
                labelKey: "linkInventoryStore",
                href: "#connected-platform",
            },
            {
                labelKey: "linkCashierZReport",
                href: "#how-it-works",
            },
            {
                labelKey: "linkDeliveryHotel",
                href: "#connected-platform",
            },
        ],
    },
    {
        titleKey: "colSolutions",
        links: [
            {
                labelKey: "linkRestaurantsLounges",
                href: "#connected-platform",
            },
            {
                labelKey: "linkHotelsResorts",
                href: "#connected-platform",
            },
            {
                labelKey: "linkCafesBakeries",
                href: "#connected-platform",
            },
            {
                labelKey: "linkMarketPrices",
                href: "/market-prices",
                isRoute: true,
            },
            {
                labelKey: "linkTestimonials",
                href: "#testimonials",
            },
        ],
    },
    {
        titleKey: "colRoles",
        links: [
            {
                labelKey: "linkOwnerAdmin",
                href: "/sign-in",
                isRoute: true,
            },
            {
                labelKey: "linkBranchManager",
                href: "/sign-in",
                isRoute: true,
            },
            {
                labelKey: "linkWaiterPos",
                href: "/sign-in",
                isRoute: true,
            },
            {
                labelKey: "linkKitchenBar",
                href: "/sign-in",
                isRoute: true,
            },
            {
                labelKey: "linkStoreCashier",
                href: "/sign-in",
                isRoute: true,
            },
        ],
    },
    {
        titleKey: "colResources",
        links: [
            {
                labelKey: "linkHowItWorks",
                href: "#how-it-works",
            },
            {
                labelKey: "linkTestimonials",
                href: "#testimonials",
            },
            {
                labelKey: "linkMarketPrices",
                href: "/market-prices",
                isRoute: true,
            },
            { labelKey: "linkFaqs", href: "#faq" },
            {
                labelKey: "linkGetStarted",
                href: "/sign-in",
                isRoute: true,
            },
        ],
    },
] as const;

export default function LandingFooter() {
    const t = useTranslations("landingExtra.footer");

    return (
        <footer className="relative overflow-hidden border-t border-border/60 bg-secondary/25 dark:bg-background text-foreground pt-16 sm:pt-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                {/* 5-Column Footer Links */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-8 sm:gap-10">
                    {FOOTER_COLUMNS.map(col => (
                        <div key={col.titleKey}>
                            <h4 className="text-sm font-semibold tracking-tight text-foreground">
                                {t(col.titleKey)}
                            </h4>
                            <ul className="mt-4 space-y-2.5 text-xs sm:text-[13px] text-muted-foreground">
                                {col.links.map(item => (
                                    <li key={item.labelKey}>
                                        {"isRoute" in item && item.isRoute ? (
                                            <Link
                                                href={item.href}
                                                className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                                            >
                                                {t(item.labelKey)}
                                            </Link>
                                        ) : (
                                            <a
                                                href={item.href}
                                                className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                                            >
                                                {t(item.labelKey)}
                                            </a>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}

                    {/* Contact Column */}
                    <div>
                        <h4 className="text-sm font-semibold tracking-tight text-foreground">
                            {t("contactHeading")}
                        </h4>
                        <ul className="mt-4 space-y-2.5 text-xs sm:text-[13px] text-muted-foreground">
                            <li>
                                <a
                                    href="mailto:hello@restorch.com"
                                    className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                                >
                                    hello@restorch.com
                                </a>
                            </li>
                            <li>
                                <a
                                    href="tel:+251911000000"
                                    className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors"
                                >
                                    +251 911 000 000
                                </a>
                            </li>
                            <li>{t("cityAddress")}</li>
                            <li>
                                <Link
                                    href="/sign-in"
                                    className="font-medium text-orange-600 dark:text-orange-400 hover:underline transition-colors"
                                >
                                    {t("launchWorkspace")}
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Hairline Divider */}
                <div className="mt-12 border-t border-border/60 pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                    <div className="space-y-1.5 text-xs sm:text-[13px] text-muted-foreground">
                        <p className="text-foreground/85">
                            {t("legalAddress")}
                        </p>
                        <p>
                            &copy; {new Date().getFullYear()} Restorch.{" "}
                            {t("copyrightSuffix")}
                        </p>
                    </div>

                    {/* Circular Social Icons */}
                    <div className="flex items-center gap-2.5">
                        <a
                            href="#faq"
                            aria-label="LinkedIn"
                            className="flex size-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition-all hover:border-orange-500/50 hover:text-orange-600 dark:hover:text-orange-400 hover:scale-105"
                        >
                            <span className="text-xs font-extrabold leading-none">
                                in
                            </span>
                        </a>
                        <a
                            href="#faq"
                            aria-label="X"
                            className="flex size-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition-all hover:border-orange-500/50 hover:text-orange-600 dark:hover:text-orange-400 hover:scale-105"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                className="size-3.5 fill-current"
                                aria-hidden="true"
                            >
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                            </svg>
                        </a>
                        <a
                            href="#faq"
                            aria-label="Instagram"
                            className="flex size-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition-all hover:border-orange-500/50 hover:text-orange-600 dark:hover:text-orange-400 hover:scale-105"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                className="size-3.5 fill-none stroke-current"
                                strokeWidth="2.2"
                                aria-hidden="true"
                            >
                                <rect
                                    x="3"
                                    y="3"
                                    width="18"
                                    height="18"
                                    rx="5"
                                />
                                <circle cx="12" cy="12" r="4" />
                                <circle
                                    cx="17.5"
                                    cy="6.5"
                                    r="0.8"
                                    className="fill-current"
                                />
                            </svg>
                        </a>
                        <a
                            href="#faq"
                            aria-label="Facebook"
                            className="flex size-8 items-center justify-center rounded-full border border-border bg-card text-foreground transition-all hover:border-orange-500/50 hover:text-orange-600 dark:hover:text-orange-400 hover:scale-105"
                        >
                            <span className="text-sm font-extrabold leading-none">
                                f
                            </span>
                        </a>
                    </div>
                </div>
            </div>

            {/* Oversized Bottom Brand Wordmark */}
            <div
                aria-hidden="true"
                className="pointer-events-none select-none mt-8 sm:mt-10 overflow-hidden text-center"
            >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <span className="block font-bold tracking-[-0.04em] leading-[0.82] text-foreground/[0.06] dark:text-white/[0.06] text-[20vw] sm:text-[17vw] lg:text-[185px] translate-y-2 sm:translate-y-4">
                        Restorch
                    </span>
                </div>
            </div>
        </footer>
    );
}
