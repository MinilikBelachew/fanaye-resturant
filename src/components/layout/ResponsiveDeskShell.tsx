"use client";

import { useState, useRef, useEffect, useMemo, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ChevronRight, LogOut, PanelLeft, X } from "lucide-react";
import AccountMenu from "@/components/layout/AccountMenu";
import { ThemeToggleButton } from "@/components/theme/ThemeSwitcher";
import AppTopBar from "@/components/layout/AppTopBar";
import DesktopSidebar from "@/components/layout/DesktopSidebar";
import SidebarNav from "@/components/layout/SidebarNav";
import StationKdsNav from "@/components/layout/StationKdsNav";
import StationTopBarTools from "@/components/layout/StationTopBarTools";
import { useCurrentStationQueue } from "@/domains/fulfillment/application/useCurrentStationQueue";
import ShiftTopBarPill from "@/components/layout/ShiftTopBarPill";
import OpsNotificationsBell from "@/domains/notifications/ui/OpsNotificationsBell";
import BranchSwitcher from "@/components/layout/BranchSwitcher";
import { navForRole } from "@/domains/identity/application/nav";
import { pickRoleAccessNavOptions } from "@/domains/identity/application/pickRoleAccessGrants";
import { useGetInventoryNetworkStatusQuery } from "@/context/services/inventoryApi";
import { useGetTenantSiteQuery } from "@/context/services/siteApi";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import { homePathForRole } from "@/domains/identity/application/homePath";
import { isStationRole, type Role } from "@/domains/identity/domain/role";
import RoleSwitcher from "@/domains/identity/ui/session/RoleSwitcher";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import {
    getPostSignOutPath,
    performSignOut,
} from "@/domains/identity/application/signOut";
import { APP_CONTENT_MAX_CLASS } from "@/components/layout/contentWidth";
import { cn } from "@/lib/utils";
import { LocaleSwitcher } from "@/components/theme/LocaleSwitcher";
import { RestorchLogo } from "@/components/common/RestorchLogo";
import { useAppDispatch, useAppSelector } from "@/context/hooks";

const NAV_LABEL_KEYS: Record<string, string> = {
    Dashboard: "dashboard",
    "Live Ops": "liveOps",
    "Live Operations": "liveOps",
    "Fresh Prep": "freshPrep",
    Tenants: "tenants",
    "Staff Directory": "staffDirectory",
    "Roles & Permissions": "rolesPermissions",
    "Platform Audit": "audit",
    Audit: "audit",
    Branches: "branches",
    Reports: "reports",
    "Reports & Audits": "reports",
    "Daily Close": "dailyClose",
    Settings: "settings",
    Website: "website",
    Menu: "menu",
    "Menu catalog": "menu",
    "Menu Items": "menuItems",
    "QR Menu Builder": "qrMenu",
    "Print Menu Builder": "printMenu",
    "VIP Pricing": "vipPricing",
    "Menu Engineering": "menuEngineering",
    Feedback: "feedback",
    Customers: "customers",
    Stations: "stations",
    Tables: "tables",
    Butchery: "butchery",
    "Butchery & Meat Counter": "butcheryMeatCounter",
    Rooms: "rooms",
    "Outside Orders": "outsideOrders",
    "Front desk": "frontDesk",
    "Front Desk": "frontDesk",
    Staff: "staff",
    HR: "staff",
    Directory: "staffDirectory",
    "Active Shifts": "activeShifts",
    "Shift Handovers": "shiftHandovers",
    Schedule: "schedule",
    Shifts: "shift",
    Attendance: "attendance",
    Leave: "leave",
    "My leave": "leave",
    Finance: "finance",
    Overview: "overview",
    Cash: "cash",
    "Cash custody": "cash",
    Closes: "closes",
    Payroll: "payroll",
    Waiters: "waiters",
    Approvals: "approvals",
    Payments: "payments",
    "Bill requests": "billRequests",
    "Live Tables": "liveTables",
    "System Health": "systemHealth",
    "New sale": "newSale",
    "Bakery POS": "bakeryPos",
    "Counter POS": "counterPos",
    "Spot Orders": "counterPos",
    "Cash drops": "cashDrops",
    "Closed Bills": "closedBills",
    Reconciliation: "reconciliation",
    Ready: "ready",
    Shift: "shift",
    Profile: "profile",
    "All tickets": "allTickets",
    New: "new",
    "In progress": "preparing",
    Exceptions: "exceptions",
    Notifications: "notifications",
    Alerts: "alerts",
    Inventory: "inventory",
    "Stock & Items": "stockItems",
    "Returnable Materials": "materials",
    Materials: "materials",
    "Branch Supply": "branchSupply",
    "Receiving & Audit": "receivingAudit",
    "Central Prep": "centralPrep",
    Prep: "centralPrep",
    Analytics: "analytics",
    Plans: "plans",
    "Tenant Activity": "tenantActivity",
    Marketing: "marketing",
    Talent: "talent",
    "Market Prices": "marketPrices",
    Testimonials: "testimonials",
    "Automated Backups": "automatedBackups",
    "Backup & Restore": "backupRestore",
    "AI Advisor": "aiAdvisor",
    "Station Stock": "stationStock",
    "Station menu": "stationMenu",
    "Customers & Loyalty": "customersLoyalty",
    Outside: "outside",
    Board: "board",
    "In house": "inHouse",
    "Shipments & Transfers": "shipmentsTransfers",
};

/** Short labels for the phone bottom nav so long titles don’t clip. */
const MOBILE_NAV_SHORT_LABEL: Record<string, string> = {
    "Reports & Audits": "Reports",
    "Live Operations": "Live Ops",
    "Menu catalog": "Menu",
    "QR Menu Builder": "QR menu",
    "Print Menu Builder": "Print menu",
    "Menu Engineering": "Engineering",
    "Butchery & Meat Counter": "Butchery",
    "Outside Orders": "Outside",
    "Front Desk": "Front desk",
    Notifications: "Alerts",
    Settings: "Settings",
};

type NavSections = ReturnType<typeof navForRole>;
type NavItem = NavSections[number]["items"][number];

function flattenNavItems(sections: NavSections): NavItem[] {
    return sections.flatMap(section => section.items);
}

function findActiveNavParent(
    items: NavItem[],
    pathname: string,
    home: string,
): NavItem | null {
    for (const item of items) {
        const pathOnly = item.href.split("?")[0];
        if (pathname === pathOnly) return item;
        if (
            item.children?.some(c => {
                const cPath = c.href.split("?")[0];
                return (
                    pathname === cPath ||
                    (cPath !== home && pathname.startsWith(`${cPath}/`))
                );
            })
        ) {
            return item;
        }
        if (pathOnly !== home && pathname.startsWith(`${pathOnly}/`)) {
            return item;
        }
    }
    if (pathname === home) {
        return items.find(item => item.href === home) ?? null;
    }
    return null;
}

function useNavLabel() {
    const tNav = useTranslations("appNav");
    return (label: string) => {
        const key = NAV_LABEL_KEYS[label];
        if (key && tNav.has(key)) return tNav(key);
        return label;
    };
}

function isNavChildActive(
    pathname: string,
    childHref: string,
    siblings: Array<{ href: string }>,
): boolean {
    const cPath = childHref.split("?")[0];
    if (pathname === cPath) return true;
    if (!pathname.startsWith(`${cPath}/`)) return false;
    // Prefer the longest matching sibling (e.g. /finance/cash over /finance)
    return !siblings.some(other => {
        if (other.href === childHref) return false;
        const oPath = other.href.split("?")[0];
        return (
            oPath.length > cPath.length &&
            (pathname === oPath || pathname.startsWith(`${oPath}/`))
        );
    });
}

/** Phone bottom nav: main sections + circular sub-nav when the active section has children. */
function MobileMainBottomNav({
    items,
    activeParent,
    home,
}: {
    items: NavItem[];
    activeParent: NavItem | null;
    home: string;
}) {
    const pathname = usePathname();
    const translateLabel = useNavLabel();
    const primaryScrollRef = useRef<HTMLDivElement | null>(null);
    const activePrimaryRef = useRef<HTMLAnchorElement | null>(null);
    const activeChildRef = useRef<HTMLAnchorElement | null>(null);
    const [scrollHint, setScrollHint] = useState({
        left: false,
        right: false,
        ratio: 0,
        thumb: 1,
    });

    const children = activeParent?.children ?? [];
    const hasSubNav = children.length > 0;

    const updateScrollHint = () => {
        const el = primaryScrollRef.current;
        if (!el) return;
        const max = Math.max(1, el.scrollWidth - el.clientWidth);
        const left = el.scrollLeft > 4;
        const right = el.scrollLeft < max - 4;
        const ratio = el.scrollLeft / max;
        const thumb = Math.min(1, el.clientWidth / Math.max(1, el.scrollWidth));
        setScrollHint({ left, right, ratio, thumb });
    };

    useEffect(() => {
        updateScrollHint();
        activePrimaryRef.current?.scrollIntoView({
            behavior: "smooth",
            inline: "center",
            block: "nearest",
        });
        activeChildRef.current?.scrollIntoView({
            behavior: "smooth",
            inline: "center",
            block: "nearest",
        });
        const onResize = () => updateScrollHint();
        window.addEventListener("resize", onResize);
        return () => window.removeEventListener("resize", onResize);
    }, [pathname, activeParent?.href, items.length]);

    if (items.length === 0) return null;

    const thumbWidthPct = Math.max(18, scrollHint.thumb * 100);
    const thumbLeftPct =
        scrollHint.thumb >= 0.999
            ? 0
            : scrollHint.ratio * (100 - thumbWidthPct);

    const canScrollMain = scrollHint.thumb < 0.98;

    return (
        <div className="fixed inset-x-0 bottom-0 z-40 md:hidden">
            {/* Sub-nav — icon circles + short label */}
            {hasSubNav ? (
                <div className="border-t border-hairline/60 bg-background/90 px-3 pb-1.5 pt-2 backdrop-blur-md">
                    <div className="mx-auto flex max-w-lg items-center gap-2.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                        {children.map(child => {
                            const isChildActive = isNavChildActive(
                                pathname,
                                child.href,
                                children,
                            );
                            const Icon = child.icon;
                            const fullLabel = translateLabel(child.label);
                            const label =
                                MOBILE_NAV_SHORT_LABEL[child.label] ??
                                fullLabel;
                            return (
                                <Link
                                    key={child.href}
                                    href={child.href}
                                    ref={isChildActive ? activeChildRef : null}
                                    title={fullLabel}
                                    className="flex w-[3.75rem] shrink-0 flex-col items-center gap-1 active:scale-95"
                                >
                                    <span
                                        className={cn(
                                            "relative flex size-8 items-center justify-center rounded-full border transition-colors",
                                            isChildActive
                                                ? "border-accent bg-accent text-accent-foreground shadow-xs"
                                                : "border-hairline bg-card text-muted-foreground",
                                        )}
                                    >
                                        <Icon className="size-3.5" />
                                    </span>
                                    <span
                                        className={cn(
                                            "line-clamp-2 w-full text-center text-[8.5px] font-normal leading-[1.15]",
                                            isChildActive
                                                ? "text-foreground"
                                                : "text-slate-gray",
                                        )}
                                    >
                                        {label}
                                    </span>
                                </Link>
                            );
                        })}
                    </div>
                </div>
            ) : null}

            {/* Main — circular icon tabs */}
            <nav
                aria-label="Main"
                className="border-t border-hairline bg-card/95 pb-[max(0.35rem,env(safe-area-inset-bottom))] shadow-[0_-4px_18px_rgba(0,0,0,0.06)] backdrop-blur-md dark:bg-card/95"
            >
                <div
                    ref={primaryScrollRef}
                    onScroll={updateScrollHint}
                    className="mx-auto flex max-w-lg items-start gap-2.5 overflow-x-auto px-3 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                    {items.map(item => {
                        const pathOnly = item.href.split("?")[0];
                        const isActive =
                            activeParent?.href === item.href ||
                            pathname === pathOnly ||
                            (pathOnly !== home &&
                                pathname.startsWith(`${pathOnly}/`));
                        const fullLabel = translateLabel(item.label);
                        const label =
                            MOBILE_NAV_SHORT_LABEL[item.label] ?? fullLabel;
                        const Icon = item.icon;
                        const hasKids = Boolean(
                            item.children && item.children.length > 0,
                        );

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                ref={isActive ? activePrimaryRef : null}
                                title={fullLabel}
                                className="flex w-[3.85rem] shrink-0 flex-col items-center gap-1 active:scale-95"
                            >
                                <span
                                    className={cn(
                                        "relative flex size-9 items-center justify-center rounded-full border transition-colors",
                                        isActive
                                            ? "border-accent bg-accent text-accent-foreground shadow-xs"
                                            : "border-hairline bg-secondary/50 text-muted-foreground",
                                    )}
                                >
                                    <Icon className="size-3.5" />
                                    {hasKids ? (
                                        <span
                                            className={cn(
                                                "absolute right-0.5 top-0.5 size-1.5 rounded-full ring-2 ring-card",
                                                isActive
                                                    ? "bg-accent-foreground/80"
                                                    : "bg-muted-foreground/50",
                                            )}
                                        />
                                    ) : null}
                                </span>
                                <span
                                    className={cn(
                                        "line-clamp-2 w-full text-center text-[8.5px] font-normal leading-[1.15]",
                                        isActive
                                            ? "text-foreground"
                                            : "text-slate-gray",
                                    )}
                                >
                                    {label}
                                </span>
                            </Link>
                        );
                    })}
                </div>

                {/* Custom slim scroll indicator (only when overflow) */}
                {canScrollMain ? (
                    <div
                        className="mx-auto flex max-w-[5.5rem] justify-center px-3 pb-1 pt-1"
                        aria-hidden
                    >
                        <div className="relative h-[2px] w-full overflow-hidden rounded-full bg-muted-foreground/15">
                            <div
                                className="absolute top-0 h-full rounded-full bg-muted-foreground/45 transition-[left,width] duration-150 ease-out"
                                style={{
                                    width: `${Math.max(22, thumbWidthPct)}%`,
                                    left: `${thumbLeftPct}%`,
                                }}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="h-1" aria-hidden />
                )}
            </nav>
        </div>
    );
}

function ResponsiveNavRails({
    role,
    sections,
}: {
    role: Role;
    sections: NavSections;
}) {
    const pathname = usePathname();
    const translateLabel = useNavLabel();
    const home = homePathForRole(role);

    const items = useMemo(() => flattenNavItems(sections), [sections]);

    const activeParent = useMemo(
        () => findActiveNavParent(items, pathname, home),
        [items, pathname, home],
    );

    // Primary Rail scrolling
    const activePrimaryRef = useRef<HTMLAnchorElement | null>(null);
    const primaryScrollRef = useRef<HTMLDivElement | null>(null);
    const [canScrollLeftPrimary, setCanScrollLeftPrimary] = useState(false);
    const [canScrollRightPrimary, setCanScrollRightPrimary] = useState(false);

    const updatePrimaryScroll = () => {
        const el = primaryScrollRef.current;
        if (!el) return;
        setCanScrollLeftPrimary(el.scrollLeft > 6);
        setCanScrollRightPrimary(
            el.scrollLeft < el.scrollWidth - el.clientWidth - 6,
        );
    };

    useEffect(() => {
        updatePrimaryScroll();
        if (activePrimaryRef.current) {
            activePrimaryRef.current.scrollIntoView({
                behavior: "smooth",
                inline: "center",
                block: "nearest",
            });
        }
    }, [pathname]);

    // Secondary Rail scrolling
    const activeChildRef = useRef<HTMLAnchorElement | null>(null);
    const childScrollRef = useRef<HTMLDivElement | null>(null);
    const [canScrollLeftChild, setCanScrollLeftChild] = useState(false);
    const [canScrollRightChild, setCanScrollRightChild] = useState(false);

    const updateChildScroll = () => {
        const el = childScrollRef.current;
        if (!el) return;
        setCanScrollLeftChild(el.scrollLeft > 6);
        setCanScrollRightChild(
            el.scrollLeft < el.scrollWidth - el.clientWidth - 6,
        );
    };

    useEffect(() => {
        updateChildScroll();
        if (activeChildRef.current) {
            activeChildRef.current.scrollIntoView({
                behavior: "smooth",
                inline: "center",
                block: "nearest",
            });
        }
    }, [pathname, activeParent]);

    const hasChildren = Boolean(
        activeParent?.children && activeParent.children.length > 0,
    );

    return (
        <div className="flex flex-col gap-1 w-full">
            {/* Primary Rail */}
            <div className="relative w-full overflow-hidden">
                <div
                    className={cn(
                        "pointer-events-none absolute left-0 top-0 bottom-0 z-10 w-6 bg-gradient-to-r from-white to-transparent dark:from-card transition-opacity duration-200",
                        canScrollLeftPrimary ? "opacity-100" : "opacity-0",
                    )}
                />
                <nav
                    ref={primaryScrollRef}
                    onScroll={updatePrimaryScroll}
                    className="no-scrollbar scrollbar-none flex items-center gap-1.5 sm:gap-2 overflow-x-auto scroll-smooth px-1 py-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                >
                    {items.map(item => {
                        const pathOnly = item.href.split("?")[0];
                        const isActive =
                            activeParent?.href === item.href ||
                            pathname === pathOnly ||
                            (pathOnly !== home &&
                                pathname.startsWith(`${pathOnly}/`));
                        const label = translateLabel(item.label);
                        const Icon = item.icon;

                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                ref={isActive ? activePrimaryRef : null}
                                className={cn(
                                    "group flex shrink-0 items-center gap-1.5 rounded-[12px] border px-2.5 py-1.5 text-[12px] font-medium transition-all active:scale-95 sm:gap-2 sm:px-3 sm:py-2 sm:text-[13px]",
                                    isActive
                                        ? "border-transparent bg-accent text-accent-foreground font-semibold shadow-xs"
                                        : "border-hairline bg-card text-slate-gray hover:bg-muted/70 hover:text-foreground",
                                )}
                            >
                                <Icon className="size-3.5 sm:size-4 shrink-0" />
                                <span>{label}</span>
                                {item.children && item.children.length > 0 && (
                                    <span
                                        className={cn(
                                            "size-1.5 rounded-full shrink-0 transition-opacity",
                                            isActive
                                                ? "bg-accent-foreground opacity-60"
                                                : "bg-muted-foreground/40 group-hover:bg-foreground/50",
                                        )}
                                        title="Has sub-pages"
                                    />
                                )}
                            </Link>
                        );
                    })}
                </nav>
                <div
                    className={cn(
                        "pointer-events-none absolute right-0 top-0 bottom-0 z-10 w-6 bg-gradient-to-l from-white to-transparent dark:from-card transition-opacity duration-200",
                        canScrollRightPrimary ? "opacity-100" : "opacity-0",
                    )}
                />
            </div>

            {/* Secondary Sub-Nav Rail (tablet+ when mobile uses bottom nav) */}
            {hasChildren && activeParent?.children && (
                <div className="relative rounded-xl border-t border-border/40 bg-muted/20 px-1 py-1">
                    <div
                        className={cn(
                            "pointer-events-none absolute bottom-0 left-0 top-0 z-10 w-6 bg-gradient-to-r from-muted/80 to-transparent transition-opacity duration-200",
                            canScrollLeftChild ? "opacity-100" : "opacity-0",
                        )}
                    />
                    <div
                        ref={childScrollRef}
                        onScroll={updateChildScroll}
                        className="no-scrollbar scrollbar-none flex items-center gap-1 overflow-x-auto scroll-smooth px-1 py-0.5 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-1.5 [&::-webkit-scrollbar]:hidden"
                    >
                        <span className="flex shrink-0 items-center gap-1 pl-1 pr-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                            <span>{translateLabel(activeParent.label)}</span>
                            <ChevronRight className="size-3 opacity-60" />
                        </span>

                        {activeParent.children.map(child => {
                            const isChildActive = isNavChildActive(
                                pathname,
                                child.href,
                                activeParent.children!,
                            );
                            const Icon = child.icon;
                            const label = translateLabel(child.label);

                            return (
                                <Link
                                    key={child.href}
                                    href={child.href}
                                    ref={isChildActive ? activeChildRef : null}
                                    className={cn(
                                        "flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-all active:scale-95 sm:text-[12px]",
                                        isChildActive
                                            ? "border-primary/40 bg-primary/15 font-semibold text-primary shadow-2xs dark:bg-primary/25 dark:text-primary-foreground"
                                            : "border-transparent bg-transparent text-slate-gray hover:bg-muted/80 hover:text-foreground",
                                    )}
                                >
                                    <Icon className="size-3 shrink-0 sm:size-3.5" />
                                    <span>{label}</span>
                                </Link>
                            );
                        })}
                    </div>
                    <div
                        className={cn(
                            "pointer-events-none absolute bottom-0 right-0 top-0 z-10 w-6 bg-gradient-to-l from-muted/80 to-transparent transition-opacity duration-200",
                            canScrollRightChild ? "opacity-100" : "opacity-0",
                        )}
                    />
                </div>
            )}
        </div>
    );
}

export default function ResponsiveDeskShell({
    role,
    children,
}: {
    role: Role;
    children: ReactNode;
}) {
    const pathname = usePathname();
    const router = useRouter();
    const dispatch = useAppDispatch();
    const tRoles = useTranslations("roleLabels");
    const tTopBar = useTranslations("topbar");
    const station = isStationRole(role);
    const home = homePathForRole(role);
    const stationQueueHome = station && pathname === home;
    const contentMaxClass =
        role === "super_admin" &&
        (pathname === "/super-admin" || pathname.endsWith("/super-admin"))
            ? "max-w-none"
            : APP_CONTENT_MAX_CLASS;
    const sessionStationName = useAppSelector(
        state => state.identity.session?.stationName,
    );
    const roleKey = String(role ?? "").toLowerCase();
    const roleLabel =
        station && sessionStationName?.trim()
            ? sessionStationName.trim()
            : tRoles.has(roleKey)
              ? tRoles(roleKey)
              : roleKey || String(role ?? "");

    const [drawerOpen, setDrawerOpen] = useState(false);

    const staff = useAppSelector(selectCurrentStaff);
    const serviceMode = useAppSelector(
        state => state.identity.session?.serviceMode,
    );
    const roomsEnabled = useAppSelector(
        state => state.identity.session?.roomsEnabled,
    );
    const waiterCanGenerateBill = useAppSelector(
        state => state.identity.session?.waiterCanGenerateBill,
    );
    const waiterFloorMode = useAppSelector(
        state => state.identity.session?.waiterFloorMode,
    );
    const isInventoryRole =
        role === "owner" ||
        role === "manager" ||
        role === "fnb_manager" ||
        role === "store_manager";
    const abilityRules = useAppSelector(state => state.identity.abilityRules);

    const { data: networkRes } = useGetInventoryNetworkStatusQuery(undefined, {
        skip: !isInventoryRole,
    });
    const { data: siteRes } = useGetTenantSiteQuery();
    const site = siteRes?.data;
    const isStation = isStationRole(role);
    const { directOrderEnabled } = useCurrentStationQueue(role, isStation);
    const needsChefSettings =
        role === "cashier" || role === "supervisor" || isStation;
    const { data: chefSettings } = useGetChefSettingsQuery(undefined, {
        skip: !needsChefSettings,
    });

    const sessionHasMain = useAppSelector(
        state => state.identity.session?.hasMainWarehouse,
    );
    const hasMainWarehouse =
        networkRes?.data?.hasMainWarehouse ?? sessionHasMain === true;

    const hideNotifications = serviceMode === "BAKERY" && role === "cashier";

    const sections = useMemo(
        () =>
            navForRole(role, {
                serviceMode,
                roomsEnabled: roomsEnabled === true,
                waiterCanGenerateBill: waiterCanGenerateBill === true,
                waiterFloorMode:
                    waiterFloorMode === "ROSTER" ? "ROSTER" : "SHIFT",
                hasMainWarehouse,
                featureInventory: site?.featureInventory,
                featureCentralWarehouse: site?.featureCentralWarehouse,
                featureTelegramBackup: site?.featureTelegramBackup,
                featureAiAdvisor: site?.featureAiAdvisor,
                featureOutsideOrders: site?.featureOutsideOrders,
                ...pickRoleAccessNavOptions(chefSettings),
                stationInventoryEnabled:
                    chefSettings?.stationInventoryEnabled === true,
                directOrderEnabled,
                abilityRules,
            }),
        [
            role,
            serviceMode,
            roomsEnabled,
            waiterCanGenerateBill,
            waiterFloorMode,
            hasMainWarehouse,
            site?.featureInventory,
            site?.featureCentralWarehouse,
            site?.featureTelegramBackup,
            site?.featureAiAdvisor,
            site?.featureOutsideOrders,
            chefSettings,
            directOrderEnabled,
            abilityRules,
        ],
    );

    const navItems = useMemo(() => flattenNavItems(sections), [sections]);
    const activeNavParent = useMemo(
        () => findActiveNavParent(navItems, pathname, home),
        [navItems, pathname, home],
    );
    const showMobileMainBottomNav = Boolean(!station && navItems.length > 0);

    // Close mobile drawer on route change
    useEffect(() => {
        setDrawerOpen(false);
    }, [pathname]);

    // Handle ESC to close drawer
    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") setDrawerOpen(false);
        };
        if (drawerOpen) {
            window.addEventListener("keydown", onKeyDown);
            return () => window.removeEventListener("keydown", onKeyDown);
        }
    }, [drawerOpen]);

    return (
        <div className="flex h-svh overflow-hidden bg-white dark:bg-background">
            <DesktopSidebar className="hidden xl:flex" />

            <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-white dark:bg-background">
                {/* Non-Desktop Header (Tablets, iPads, Phones < xl) */}
                <header className="relative z-30 shrink-0 border-b border-black/[0.08] bg-white dark:border-white/[0.1] dark:bg-card xl:hidden">
                    <div
                        className={`mx-auto flex w-full ${contentMaxClass} flex-col gap-2 px-3 py-2 sm:gap-2.5 sm:px-4 md:px-6`}
                    >
                        {/* Top Bar Row — keep tools from colliding on narrow phones */}
                        <div className="flex h-10 min-w-0 items-center gap-2">
                            {/* Left: Drawer Toggle Button & Logo */}
                            <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">
                                <button
                                    type="button"
                                    onClick={() => setDrawerOpen(true)}
                                    aria-label="Open navigation menu"
                                    title="Open navigation menu"
                                    className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-muted-foreground transition-all hover:bg-muted hover:text-foreground active:scale-95"
                                >
                                    <PanelLeft className="size-4" />
                                </button>
                                <div className="flex min-w-0 items-center gap-1.5">
                                    <RestorchLogo variant="mark" height={22} />
                                    <h1 className="truncate text-[14px] font-semibold tracking-tight text-foreground sm:text-[15px]">
                                        {roleLabel}
                                    </h1>
                                </div>
                            </div>

                            {/* Right: essential tools only (locale/theme/logout live in drawer) */}
                            <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-1.5">
                                <ShiftTopBarPill />
                                {stationQueueHome ? (
                                    <StationTopBarTools search={false} />
                                ) : hideNotifications ? null : (
                                    <OpsNotificationsBell />
                                )}
                                <BranchSwitcher compact showAlways />
                                <LocaleSwitcher className="hidden origin-right sm:inline-flex" />
                                <ThemeToggleButton className="hidden sm:inline-flex" />
                                <AccountMenu compact />
                            </div>
                        </div>

                        {stationQueueHome ? (
                            <StationTopBarTools notify={false} />
                        ) : null}

                        {/* Role switcher from tablet up; phone identity lives in AccountMenu / drawer */}
                        <div className="hidden pb-0.5 sm:block">
                            <RoleSwitcher />
                        </div>

                        {/* Top nav rails: tablet+ only — phones use bottom nav */}
                        {station ? (
                            <StationKdsNav role={role} />
                        ) : (
                            <div className="hidden md:block">
                                <ResponsiveNavRails
                                    role={role}
                                    sections={sections}
                                />
                            </div>
                        )}
                    </div>
                </header>

                {/* Mobile / Tablet Full Navigation Drawer */}
                {drawerOpen && (
                    <div
                        className="fixed inset-0 z-[70] flex animate-in fade-in duration-200"
                        role="dialog"
                        aria-modal="true"
                    >
                        {/* Backdrop */}
                        <div
                            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
                            onClick={() => setDrawerOpen(false)}
                        />

                        {/* Drawer Panel */}
                        <div className="relative z-10 flex h-full w-[295px] max-w-[85vw] flex-col bg-background p-3.5 shadow-2xl border-r border-border animate-in slide-in-from-left duration-200">
                            {/* Drawer Header */}
                            <div className="flex shrink-0 items-center justify-between border-b border-border/40 pb-3">
                                <Link
                                    href="/"
                                    onClick={() => setDrawerOpen(false)}
                                    className="flex items-center gap-2"
                                    title="Restorch OS"
                                >
                                    <RestorchLogo variant="full" height={22} />
                                </Link>
                                <button
                                    type="button"
                                    onClick={() => setDrawerOpen(false)}
                                    aria-label="Close menu"
                                    className="flex size-8 items-center justify-center rounded-lg border border-border text-muted-foreground hover:bg-muted hover:text-foreground active:scale-95 transition-all"
                                >
                                    <X className="size-4" />
                                </button>
                            </div>

                            {/* Staff Identity in Drawer */}
                            <div className="shrink-0 pt-3 pb-1">
                                <RoleSwitcher />
                            </div>

                            {/* Full Hierarchical Nav with Sections and Children */}
                            <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                                <SidebarNav
                                    sections={sections}
                                    onNavigate={() => setDrawerOpen(false)}
                                />
                            </div>

                            {/* Drawer Footer with Branch Info and Sign Out */}
                            <div className="flex shrink-0 flex-col gap-2 border-t border-border/60 pt-3">
                                <div className="flex items-center justify-between gap-2">
                                    <BranchSwitcher
                                        compact
                                        showAlways
                                        placement="top-start"
                                    />
                                    <div className="flex items-center gap-1">
                                        <LocaleSwitcher />
                                        <ThemeToggleButton />
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        setDrawerOpen(false);
                                        const r = staff?.role;
                                        await performSignOut(dispatch);
                                        router.push(getPostSignOutPath(r));
                                    }}
                                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-hairline bg-card px-2.5 py-2 text-xs font-medium text-foreground transition-colors hover:bg-secondary"
                                >
                                    <LogOut className="size-3.5 text-muted-foreground" />
                                    <span>{tTopBar("logOut")}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                <AppTopBar className="hidden bg-white dark:bg-background xl:flex" />

                <main
                    className={cn(
                        `app-scroll mx-auto w-full ${contentMaxClass} flex-1 bg-white p-3 sm:p-4 md:p-6 dark:bg-background xl:px-6 xl:pb-8 xl:pt-5`,
                        showMobileMainBottomNav &&
                            (activeNavParent?.children?.length
                                ? "pb-36 md:pb-6 xl:pb-8"
                                : "pb-24 md:pb-6 xl:pb-8"),
                    )}
                >
                    {children}
                </main>
            </div>

            {showMobileMainBottomNav ? (
                <MobileMainBottomNav
                    items={navItems}
                    activeParent={activeNavParent}
                    home={home}
                />
            ) : null}
        </div>
    );
}
