import type { LucideIcon } from "lucide-react";
import type { AbilityRule } from "../domain/authContext";
import { canDo, canDoAny, canDoExact } from "../domain/ability";
import {
    Activity,
    AlertTriangle,
    ArrowRightLeft,
    Banknote,
    BarChart3,
    BedDouble,
    Beef,
    Bell,
    BookOpen,
    Bot,
    Boxes,
    Building2,
    CalendarDays,
    CheckCircle2,
    ChefHat,
    ClipboardCheck,
    Clock3,
    ConciergeBell,
    CreditCard,
    Crown,
    Flame,
    Globe,
    HandCoins,
    HardDriveDownload,
    Inbox,
    Landmark,
    Laptop,
    LayoutDashboard,
    LayoutGrid,
    Megaphone,
    MessageSquareQuote,
    Package,
    Phone,
    PlayCircle,
    QrCode,
    Radio,
    Receipt,
    Ticket,
    History,
    ScrollText,
    Settings,
    Shield,
    ShoppingBag,
    Store,
    TrendingUp,
    Truck,
    UserPlus,
    UserRound,
    Users,
    UtensilsCrossed,
    Wallet,
    Warehouse,
} from "lucide-react";
import type { Role } from "../domain/role";
import { homePathForRole } from "./homePath";

export interface NavItem {
    href: string;
    label: string;
    icon: LucideIcon;
    filter?: "all" | "new" | "preparing" | "ready" | "exceptions";
    badgeKey?: "new" | "preparing" | "ready" | "exceptions";
    children?: NavItem[];
}

export interface NavSection {
    title: string;
    items: NavItem[];
}

function stationQueueNav(home: string): NavSection[] {
    return [
        {
            title: "Queue",
            items: [
                {
                    href: home,
                    label: "All tickets",
                    icon: LayoutGrid,
                    filter: "all",
                },
                {
                    href: `${home}/history`,
                    label: "Order History",
                    icon: Clock3,
                },
            ],
        },
        {
            title: "Station",
            items: [
                {
                    href: `${home}/counter`,
                    label: "Spot Orders",
                    icon: ShoppingBag,
                },
                {
                    href: `${home}/materials`,
                    label: "Returnable Materials",
                    icon: Boxes,
                },
                {
                    href: `${home}/inventory`,
                    label: "Station Stock",
                    icon: Warehouse,
                },
                {
                    href: `${home}/menu`,
                    label: "Station menu",
                    icon: UtensilsCrossed,
                },
                {
                    href: `${home}/leave`,
                    label: "My leave",
                    icon: CalendarDays,
                },
                {
                    href: `${home}/profile`,
                    label: "Profile",
                    icon: UserRound,
                },
            ],
        },
        {
            title: "Alerts",
            items: [
                {
                    href: `${home}/notifications`,
                    label: "Notifications",
                    icon: Bell,
                },
            ],
        },
    ];
}

function navSectionsForRole(role: Role): NavSection[] {
    switch (role) {
        case "super_admin":
            return [
                {
                    title: "Overview",
                    items: [
                        {
                            href: "/super-admin",
                            label: "Dashboard",
                            icon: LayoutDashboard,
                        },
                        {
                            href: "/super-admin/ai",
                            label: "Platform AI",
                            icon: Bot,
                        },
                        {
                            href: "/super-admin/live-ops",
                            label: "Live Ops",
                            icon: Radio,
                        },
                        {
                            href: "/super-admin/activity",
                            label: "Tenant Activity",
                            icon: Activity,
                        },
                        {
                            href: "/super-admin/transactions",
                            label: "Transactions",
                            icon: Receipt,
                        },
                    ],
                },
                {
                    title: "Platform",
                    items: [
                        {
                            href: "/super-admin/tenants",
                            label: "Tenants",
                            icon: Building2,
                        },
                        {
                            href: "/super-admin/offline-access",
                            label: "Offline Access",
                            icon: Laptop,
                        },
                        {
                            href: "/super-admin/plans",
                            label: "Plans",
                            icon: CreditCard,
                        },
                        {
                            href: "/super-admin/payment-banks",
                            label: "Payment Banks",
                            icon: Landmark,
                        },
                        {
                            href: "/super-admin/marketing",
                            label: "Marketing",
                            icon: Megaphone,
                        },
                        {
                            href: "/super-admin/talent",
                            label: "Talent",
                            icon: UserPlus,
                        },
                        {
                            href: "/super-admin/market-prices",
                            label: "Market Prices",
                            icon: TrendingUp,
                        },
                        {
                            href: "/super-admin/suppliers",
                            label: "Suppliers",
                            icon: ShoppingBag,
                        },
                        {
                            href: "/super-admin/testimonials",
                            label: "Testimonials",
                            icon: MessageSquareQuote,
                        },
                        {
                            href: "/super-admin/help-videos",
                            label: "Help Videos",
                            icon: PlayCircle,
                        },
                        {
                            href: "/super-admin/staff",
                            label: "Staff Directory",
                            icon: Users,
                        },
                        {
                            href: "/super-admin/roles",
                            label: "Roles & Permissions",
                            icon: Shield,
                        },
                        {
                            href: "/super-admin/backups",
                            label: "Automated Backups",
                            icon: HardDriveDownload,
                        },
                    ],
                },
                {
                    title: "Trust",
                    items: [
                        {
                            href: "/super-admin/audit",
                            label: "Platform Audit",
                            icon: ScrollText,
                        },
                        {
                            href: "/super-admin/monitoring",
                            label: "System Health",
                            icon: AlertTriangle,
                        },
                        {
                            href: "/super-admin/profile",
                            label: "Profile & Security",
                            icon: Settings,
                        },
                    ],
                },
            ];
        case "market_reporter":
            return [
                {
                    title: "Market",
                    items: [
                        {
                            href: "/super-admin/market-prices",
                            label: "Market Prices",
                            icon: TrendingUp,
                        },
                        {
                            href: "/super-admin/testimonials",
                            label: "Testimonials",
                            icon: MessageSquareQuote,
                        },
                        {
                            href: "/super-admin/help-videos",
                            label: "Help Videos",
                            icon: PlayCircle,
                        },
                        {
                            href: "/super-admin/account",
                            label: "Profile",
                            icon: UserRound,
                        },
                    ],
                },
            ];
        case "owner":
            return [
                {
                    title: "Business",
                    items: [
                        {
                            href: "/owner",
                            label: "Dashboard",
                            icon: LayoutDashboard,
                        },
                        {
                            href: "/owner/ai",
                            label: "AI Advisor",
                            icon: Bot,
                        },
                        {
                            href: "/owner/live",
                            label: "Live Operations",
                            icon: Activity,
                        },
                        {
                            href: "/owner/notifications",
                            label: "Notifications",
                            icon: Bell,
                        },
                        {
                            href: "/owner/website",
                            label: "Website",
                            icon: Globe,
                        },
                        /*
                        {
                            href: "/owner/marketing",
                            label: "Marketing",
                            icon: Megaphone,
                        },
                        {
                            href: "/owner/talent",
                            label: "Talent",
                            icon: UserPlus,
                        },
                        {
                            href: "/owner/market-prices",
                            label: "Market Prices",
                            icon: TrendingUp,
                        },
                        */
                        {
                            href: "/owner/feedback",
                            label: "Feedback",
                            icon: MessageSquareQuote,
                        },
                        {
                            href: "/owner/branches",
                            label: "Branches",
                            icon: Building2,
                        },
                        {
                            href: "/owner/backup",
                            label: "Backup & Restore",
                            icon: HardDriveDownload,
                        },
                    ],
                },
                {
                    title: "House",
                    items: [
                        {
                            href: "/owner/menu",
                            label: "Menu catalog",
                            icon: UtensilsCrossed,
                            children: [
                                {
                                    href: "/owner/menu",
                                    label: "Menu Items",
                                    icon: UtensilsCrossed,
                                },
                                {
                                    href: "/owner/qr-menu",
                                    label: "QR Menu Builder",
                                    icon: QrCode,
                                },
                                {
                                    href: "/owner/print-menu",
                                    label: "Print Menu Builder",
                                    icon: BookOpen,
                                },
                                {
                                    href: "/owner/menu/vip-pricing",
                                    label: "VIP Pricing",
                                    icon: Crown,
                                },
                                {
                                    href: "/owner/menu/timed-pricing",
                                    label: "Timed pricing",
                                    icon: Clock3,
                                },
                                {
                                    href: "/owner/menu-engineering",
                                    label: "Menu Engineering",
                                    icon: BarChart3,
                                },
                            ],
                        },
                        {
                            href: "/owner/stations",
                            label: "Stations",
                            icon: Warehouse,
                        },
                        {
                            href: "/owner/tables",
                            label: "Tables",
                            icon: Store,
                        },
                        {
                            href: "/owner/front-desk",
                            label: "Rooms",
                            icon: BedDouble,
                            children: [
                                {
                                    href: "/owner/front-desk",
                                    label: "Front desk",
                                    icon: ConciergeBell,
                                },
                                {
                                    href: "/owner/rooms",
                                    label: "Rooms & Rates",
                                    icon: BedDouble,
                                },
                                {
                                    href: "/owner/rooms/reports",
                                    label: "Revenue & Cash",
                                    icon: BarChart3,
                                },
                            ],
                        },
                        {
                            href: "/owner/waiters",
                            label: "Waiters",
                            icon: UserRound,
                        },
                        {
                            href: "/owner/approvals",
                            label: "Approvals",
                            icon: ClipboardCheck,
                        },
                        {
                            href: "/owner/credit",
                            label: "Credit",
                            icon: HandCoins,
                        },
                        {
                            href: "/owner/audit",
                            label: "Audit",
                            icon: ScrollText,
                        },
                        {
                            href: "/owner/reports",
                            label: "Reports & Audits",
                            icon: ScrollText,
                        },
                    ],
                },
                {
                    title: "People & Money",
                    items: [
                        {
                            href: "/owner/staff",
                            label: "HR",
                            icon: Users,
                            children: [
                                {
                                    href: "/owner/staff",
                                    label: "Directory",
                                    icon: Users,
                                },
                                {
                                    href: "/owner/staff/active-shifts",
                                    label: "Active Shifts",
                                    icon: Activity,
                                },
                                {
                                    href: "/owner/staff/handovers",
                                    label: "Shift Handovers",
                                    icon: ArrowRightLeft,
                                },
                                {
                                    href: "/owner/staff/schedule",
                                    label: "Schedule",
                                    icon: LayoutGrid,
                                },
                                {
                                    href: "/owner/staff/shifts",
                                    label: "Shifts",
                                    icon: Clock3,
                                },
                                {
                                    href: "/owner/staff/attendance",
                                    label: "Attendance",
                                    icon: ClipboardCheck,
                                },
                                {
                                    href: "/owner/staff/leave",
                                    label: "Leave",
                                    icon: Inbox,
                                },
                            ],
                        },
                        {
                            href: "/owner/finance",
                            label: "Finance",
                            icon: Wallet,
                            children: [
                                {
                                    href: "/owner/finance",
                                    label: "Overview",
                                    icon: LayoutDashboard,
                                },
                                {
                                    href: "/owner/finance/cash",
                                    label: "Cash",
                                    icon: Banknote,
                                },
                                {
                                    href: "/owner/finance/closes",
                                    label: "Closes",
                                    icon: ClipboardCheck,
                                },
                                {
                                    href: "/owner/finance/closed-bills",
                                    label: "Closed Bills",
                                    icon: Receipt,
                                },
                                {
                                    href: "/owner/finance/payroll",
                                    label: "Payroll",
                                    icon: HandCoins,
                                },
                            ],
                        },
                        {
                            href: "/owner/inventory",
                            label: "Inventory",
                            icon: Package,
                            children: [
                                {
                                    href: "/owner/inventory/analytics",
                                    label: "Analytics",
                                    icon: BarChart3,
                                },
                                {
                                    href: "/owner/inventory",
                                    label: "Stock & Items",
                                    icon: Boxes,
                                },
                                {
                                    href: "/owner/inventory/materials",
                                    label: "Materials",
                                    icon: UtensilsCrossed,
                                },
                                {
                                    href: "/owner/inventory/transfers",
                                    label: "Branch Supply",
                                    icon: Truck,
                                },
                                {
                                    href: "/owner/inventory/receiving",
                                    label: "Receiving & Audit",
                                    icon: ClipboardCheck,
                                },
                                {
                                    href: "/owner/inventory/food-log",
                                    label: "Food log",
                                    icon: ScrollText,
                                },
                                {
                                    href: "/owner/inventory/prep",
                                    label: "Central Prep",
                                    icon: ChefHat,
                                },
                            ],
                        },
                        /*
                        {
                            href: "/owner/suppliers",
                            label: "Suppliers",
                            icon: ShoppingBag,
                        },
                        */
                        {
                            href: "/owner/settings",
                            label: "Settings",
                            icon: Store,
                        },
                    ],
                },
            ];
        case "supervisor":
            return [
                {
                    title: "Overview",
                    items: [
                        {
                            href: "/manager/live",
                            label: "Live Operations",
                            icon: Activity,
                        },
                        {
                            href: "/manager",
                            label: "Dashboard",
                            icon: LayoutDashboard,
                        },
                        {
                            href: "/manager/waiters",
                            label: "Waiters",
                            icon: UserRound,
                        },
                        {
                            href: "/manager/approvals",
                            label: "Approvals",
                            icon: Shield,
                        },
                        {
                            href: "/manager/reports",
                            label: "Reports",
                            icon: BarChart3,
                        },
                    ],
                },
                {
                    title: "Floor",
                    items: [
                        {
                            href: "/manager/staff",
                            label: "Assign tables",
                            icon: Users,
                        },
                        {
                            href: "/manager/tables",
                            label: "Tables",
                            icon: Store,
                        },
                        {
                            href: "/manager/front-desk",
                            label: "Front desk",
                            icon: ConciergeBell,
                        },
                        {
                            href: "/manager/stations",
                            label: "Stations",
                            icon: Flame,
                        },
                    ],
                },
                {
                    title: "Operations",
                    items: [
                        {
                            href: "/manager/menu",
                            label: "Menu",
                            icon: UtensilsCrossed,
                            children: [
                                {
                                    href: "/manager/menu",
                                    label: "Menu Items",
                                    icon: UtensilsCrossed,
                                },
                                {
                                    href: "/manager/qr-menu",
                                    label: "QR Menu Builder",
                                    icon: QrCode,
                                },
                                {
                                    href: "/manager/print-menu",
                                    label: "Print Menu Builder",
                                    icon: BookOpen,
                                },
                                {
                                    href: "/manager/menu/vip-pricing",
                                    label: "VIP Pricing",
                                    icon: Crown,
                                },
                                {
                                    href: "/manager/menu/timed-pricing",
                                    label: "Timed pricing",
                                    icon: Clock3,
                                },
                                {
                                    href: "/manager/menu-engineering",
                                    label: "Menu Engineering",
                                    icon: BarChart3,
                                },
                            ],
                        },
                        {
                            href: "/manager/inventory",
                            label: "Inventory",
                            icon: Package,
                            children: [
                                {
                                    href: "/manager/inventory/analytics",
                                    label: "Analytics",
                                    icon: BarChart3,
                                },
                                {
                                    href: "/manager/inventory",
                                    label: "Stock & Items",
                                    icon: Boxes,
                                },
                                {
                                    href: "/manager/inventory/materials",
                                    label: "Materials",
                                    icon: UtensilsCrossed,
                                },
                                {
                                    href: "/manager/inventory/transfers",
                                    label: "Branch Supply",
                                    icon: Truck,
                                },
                                {
                                    href: "/manager/inventory/receiving",
                                    label: "Receiving & Audit",
                                    icon: ClipboardCheck,
                                },
                                {
                                    href: "/manager/inventory/food-log",
                                    label: "Food log",
                                    icon: ScrollText,
                                },
                                {
                                    href: "/manager/inventory/prep",
                                    label: "Central Prep",
                                    icon: ChefHat,
                                },
                            ],
                        },
                        {
                            href: "/manager/finance",
                            label: "Finance",
                            icon: Wallet,
                            children: [
                                {
                                    href: "/manager/finance",
                                    label: "Overview",
                                    icon: LayoutDashboard,
                                },
                                {
                                    href: "/manager/finance/cash",
                                    label: "Cash",
                                    icon: Banknote,
                                },
                                {
                                    href: "/manager/finance/closes",
                                    label: "Closes",
                                    icon: ClipboardCheck,
                                },
                                {
                                    href: "/manager/finance/closed-bills",
                                    label: "Closed Bills",
                                    icon: Receipt,
                                },
                                {
                                    href: "/manager/finance/payroll",
                                    label: "Payroll",
                                    icon: HandCoins,
                                },
                            ],
                        },
                        {
                            href: "/manager/finance/payroll",
                            label: "Payroll",
                            icon: HandCoins,
                        },
                        {
                            href: "/manager/marketing",
                            label: "Promotions",
                            icon: Megaphone,
                        },
                        {
                            href: "/manager/talent",
                            label: "Staff HR",
                            icon: UserPlus,
                        },
                        {
                            href: "/manager/staff/schedule",
                            label: "Scheduling",
                            icon: CalendarDays,
                        },
                        {
                            href: "/manager/audit",
                            label: "Audit",
                            icon: ScrollText,
                        },
                        {
                            href: "/manager/settings",
                            label: "Settings",
                            icon: Settings,
                        },
                    ],
                },
                {
                    title: "Control",
                    items: [
                        {
                            href: "/manager/notifications",
                            label: "Notifications",
                            icon: Bell,
                        },
                        {
                            href: "/manager/profile",
                            label: "Profile",
                            icon: UserRound,
                        },
                    ],
                },
            ];
        case "manager":
            return [
                {
                    title: "Overview",
                    items: [
                        {
                            href: "/manager",
                            label: "Dashboard",
                            icon: LayoutDashboard,
                        },
                        {
                            href: "/manager/live",
                            label: "Live Operations",
                            icon: Activity,
                        },
                        /* {
                            href: "/manager/fresh-prep",
                            label: "Fresh Prep",
                            icon: ChefHat,
                        }, */
                    ],
                },
                {
                    title: "House",
                    items: [
                        {
                            href: "/manager/menu",
                            label: "Menu",
                            icon: UtensilsCrossed,
                            children: [
                                {
                                    href: "/manager/menu",
                                    label: "Menu Items",
                                    icon: UtensilsCrossed,
                                },
                                {
                                    href: "/manager/qr-menu",
                                    label: "QR Menu Builder",
                                    icon: QrCode,
                                },
                                {
                                    href: "/manager/print-menu",
                                    label: "Print Menu Builder",
                                    icon: BookOpen,
                                },
                                {
                                    href: "/manager/menu/vip-pricing",
                                    label: "VIP Pricing",
                                    icon: Crown,
                                },
                                {
                                    href: "/manager/menu/timed-pricing",
                                    label: "Timed pricing",
                                    icon: Clock3,
                                },
                                {
                                    href: "/manager/menu-engineering",
                                    label: "Menu Engineering",
                                    icon: BarChart3,
                                },
                            ],
                        },
                        /*
                        {
                            href: "/manager/marketing",
                            label: "Marketing",
                            icon: Megaphone,
                        },
                        {
                            href: "/manager/talent",
                            label: "Talent",
                            icon: UserPlus,
                        },
                        {
                            href: "/manager/market-prices",
                            label: "Market Prices",
                            icon: TrendingUp,
                        },
                        */
                        {
                            href: "/manager/stations",
                            label: "Stations",
                            icon: Warehouse,
                        },
                        {
                            href: "/manager/inventory",
                            label: "Inventory",
                            icon: Package,
                            children: [
                                {
                                    href: "/manager/inventory/analytics",
                                    label: "Analytics",
                                    icon: BarChart3,
                                },
                                {
                                    href: "/manager/inventory",
                                    label: "Stock & Items",
                                    icon: Boxes,
                                },
                                {
                                    href: "/manager/inventory/materials",
                                    label: "Materials",
                                    icon: UtensilsCrossed,
                                },
                                {
                                    href: "/manager/inventory/transfers",
                                    label: "Branch Supply",
                                    icon: Truck,
                                },
                                {
                                    href: "/manager/inventory/receiving",
                                    label: "Receiving & Audit",
                                    icon: ClipboardCheck,
                                },
                                {
                                    href: "/manager/inventory/food-log",
                                    label: "Food log",
                                    icon: ScrollText,
                                },
                                {
                                    href: "/manager/inventory/prep",
                                    label: "Central Prep",
                                    icon: ChefHat,
                                },
                            ],
                        },
                        /*
                        {
                            href: "/manager/suppliers",
                            label: "Suppliers",
                            icon: ShoppingBag,
                        },
                        */
                        {
                            href: "/manager/tables",
                            label: "Tables",
                            icon: Store,
                        },
                        {
                            href: "/manager/front-desk",
                            label: "Rooms",
                            icon: BedDouble,
                            children: [
                                {
                                    href: "/manager/front-desk",
                                    label: "Front desk",
                                    icon: ConciergeBell,
                                },
                                {
                                    href: "/manager/rooms",
                                    label: "Rooms & Rates",
                                    icon: BedDouble,
                                },
                                {
                                    href: "/manager/rooms/reports",
                                    label: "Revenue & Cash",
                                    icon: BarChart3,
                                },
                            ],
                        },
                        {
                            href: "/manager/outside",
                            label: "Outside Orders",
                            icon: Building2,
                        },
                        {
                            href: "/manager/staff",
                            label: "HR",
                            icon: Users,
                            children: [
                                {
                                    href: "/manager/staff",
                                    label: "Directory",
                                    icon: Users,
                                },
                                {
                                    href: "/manager/staff/active-shifts",
                                    label: "Active Shifts",
                                    icon: Activity,
                                },
                                {
                                    href: "/manager/staff/handovers",
                                    label: "Shift Handovers",
                                    icon: ArrowRightLeft,
                                },
                                {
                                    href: "/manager/staff/schedule",
                                    label: "Schedule",
                                    icon: LayoutGrid,
                                },
                                {
                                    href: "/manager/staff/shifts",
                                    label: "Shifts",
                                    icon: Clock3,
                                },
                                {
                                    href: "/manager/staff/attendance",
                                    label: "Attendance",
                                    icon: ClipboardCheck,
                                },
                                {
                                    href: "/manager/staff/leave",
                                    label: "Leave",
                                    icon: Inbox,
                                },
                            ],
                        },
                        {
                            href: "/manager/finance",
                            label: "Finance",
                            icon: Wallet,
                            children: [
                                {
                                    href: "/manager/finance",
                                    label: "Overview",
                                    icon: LayoutDashboard,
                                },
                                {
                                    href: "/manager/finance/cash",
                                    label: "Cash",
                                    icon: Banknote,
                                },
                                {
                                    href: "/manager/finance/closes",
                                    label: "Closes",
                                    icon: ClipboardCheck,
                                },
                                {
                                    href: "/manager/finance/closed-bills",
                                    label: "Closed Bills",
                                    icon: Receipt,
                                },
                                {
                                    href: "/manager/finance/payroll",
                                    label: "Payroll",
                                    icon: HandCoins,
                                },
                            ],
                        },
                        {
                            href: "/manager/waiters",
                            label: "Waiters",
                            icon: UserRound,
                        },
                        {
                            href: "/manager/website",
                            label: "Website",
                            icon: Globe,
                        },
                        {
                            href: "/manager/feedback",
                            label: "Feedback",
                            icon: MessageSquareQuote,
                        },
                        /* {
                            href: "/manager/customers",
                            label: "Customers & Loyalty",
                            icon: Users,
                        }, */
                    ],
                },
                {
                    title: "Control",
                    items: [
                        {
                            href: "/manager/approvals",
                            label: "Approvals",
                            icon: ClipboardCheck,
                        },
                        {
                            href: "/manager/credit",
                            label: "Credit",
                            icon: HandCoins,
                        },
                        {
                            href: "/manager/reports",
                            label: "Reports",
                            icon: ScrollText,
                        },
                        {
                            href: "/manager/audit",
                            label: "Audit",
                            icon: ScrollText,
                        },
                        {
                            href: "/manager/notifications",
                            label: "Notifications",
                            icon: Bell,
                        },
                        {
                            href: "/manager/settings",
                            label: "Settings",
                            icon: Store,
                        },
                    ],
                },
            ];
        case "fnb_manager":
            return [
                {
                    title: "Overview",
                    items: [
                        {
                            href: "/manager/reports",
                            label: "Reports",
                            icon: ScrollText,
                        },
                    ],
                },
                {
                    title: "House",
                    items: [
                        {
                            href: "/manager/menu",
                            label: "Menu",
                            icon: UtensilsCrossed,
                            children: [
                                {
                                    href: "/manager/menu",
                                    label: "Menu Items",
                                    icon: UtensilsCrossed,
                                },
                                {
                                    href: "/manager/qr-menu",
                                    label: "QR Menu Builder",
                                    icon: QrCode,
                                },
                                {
                                    href: "/manager/print-menu",
                                    label: "Print Menu Builder",
                                    icon: BookOpen,
                                },
                                {
                                    href: "/manager/menu/vip-pricing",
                                    label: "VIP Pricing",
                                    icon: Crown,
                                },
                                {
                                    href: "/manager/menu/timed-pricing",
                                    label: "Timed pricing",
                                    icon: Clock3,
                                },
                                {
                                    href: "/manager/menu-engineering",
                                    label: "Menu Engineering",
                                    icon: BarChart3,
                                },
                            ],
                        },
                        {
                            href: "/manager/stations",
                            label: "Stations",
                            icon: Warehouse,
                        },
                        {
                            href: "/manager/inventory",
                            label: "Inventory",
                            icon: Package,
                            children: [
                                {
                                    href: "/manager/inventory/analytics",
                                    label: "Analytics",
                                    icon: BarChart3,
                                },
                                {
                                    href: "/manager/inventory",
                                    label: "Stock & Items",
                                    icon: Boxes,
                                },
                                {
                                    href: "/manager/inventory?tab=yield",
                                    label: "Yield tests",
                                    icon: ChefHat,
                                },
                                {
                                    href: "/manager/inventory/materials",
                                    label: "Materials",
                                    icon: UtensilsCrossed,
                                },
                                {
                                    href: "/manager/inventory/receiving",
                                    label: "Receiving & Audit",
                                    icon: ClipboardCheck,
                                },
                                {
                                    href: "/manager/inventory/food-log",
                                    label: "Food log",
                                    icon: ScrollText,
                                },
                            ],
                        },
                    ],
                },
                {
                    title: "Control",
                    items: [
                        {
                            href: "/manager/notifications",
                            label: "Notifications",
                            icon: Bell,
                        },
                        {
                            href: "/manager/profile",
                            label: "Profile",
                            icon: UserRound,
                        },
                    ],
                },
            ];
        case "cashier":
            return [
                {
                    title: "Floor",
                    items: [
                        {
                            href: "/cashier",
                            label: "Dashboard",
                            icon: LayoutDashboard,
                        },
                        {
                            href: "/cashier/notifications",
                            label: "Notifications",
                            icon: Bell,
                        },
                        {
                            href: "/cashier/payments",
                            label: "Payments",
                            icon: Wallet,
                        },
                        {
                            href: "/cashier/bills",
                            label: "Bill requests",
                            icon: ClipboardCheck,
                        },
                        {
                            href: "/cashier/credit",
                            label: "Credit",
                            icon: HandCoins,
                        },
                        {
                            href: "/cashier/approvals",
                            label: "Approvals",
                            icon: Shield,
                        },
                        {
                            href: "/cashier/tables",
                            label: "Live Tables",
                            icon: LayoutGrid,
                        },
                        {
                            href: "/cashier/staff",
                            label: "Assign tables",
                            icon: Users,
                        },
                        {
                            href: "/cashier/cash-drops",
                            label: "Cash drops",
                            icon: Warehouse,
                        },
                    ],
                },
                {
                    title: "Shift",
                    items: [
                        {
                            href: "/cashier/shift",
                            label: "Shift",
                            icon: Clock3,
                        },
                        {
                            href: "/cashier/leave",
                            label: "My leave",
                            icon: CalendarDays,
                        },
                    ],
                },
                {
                    title: "Close",
                    items: [
                        {
                            href: "/cashier/closed",
                            label: "Closed Bills",
                            icon: ScrollText,
                        },
                        {
                            href: "/cashier/reconciliation",
                            label: "Reconciliation",
                            icon: CreditCard,
                        },
                        {
                            href: "/cashier/daily-close",
                            label: "Daily Close",
                            icon: ClipboardCheck,
                        },
                        {
                            href: "/cashier/settings",
                            label: "Settings",
                            icon: Store,
                        },
                    ],
                },
            ];
        case "waiter":
            return [
                {
                    title: "Floor",
                    items: [
                        {
                            href: "/waiter/tables",
                            label: "Tables",
                            icon: LayoutGrid,
                        },
                        {
                            href: "/waiter/rooms",
                            label: "Rooms",
                            icon: BedDouble,
                        },
                        {
                            href: "/waiter/outside",
                            label: "Outside",
                            icon: Building2,
                        },
                        {
                            href: "/waiter/ready",
                            label: "Ready",
                            icon: CheckCircle2,
                        },
                        {
                            href: "/waiter/meat-tickets",
                            label: "Meat tickets",
                            icon: Ticket,
                        },
                        {
                            href: "/waiter/notifications",
                            label: "Notifications",
                            icon: Bell,
                        },
                    ],
                },
                {
                    title: "Shift",
                    items: [
                        {
                            href: "/waiter/shift",
                            label: "Shift",
                            icon: Clock3,
                        },
                        {
                            href: "/waiter/leave",
                            label: "My leave",
                            icon: CalendarDays,
                        },
                        {
                            href: "/waiter/payments",
                            label: "Payments",
                            icon: HandCoins,
                        },
                        {
                            href: "/waiter/history",
                            label: "History",
                            icon: History,
                        },
                        {
                            href: "/waiter/cash",
                            label: "Cash",
                            icon: Wallet,
                        },
                        {
                            href: "/waiter/profile",
                            label: "Profile",
                            icon: UserRound,
                        },
                    ],
                },
            ];
        case "dispatcher":
            return [
                {
                    title: "Calls",
                    items: [
                        {
                            href: "/dispatcher",
                            label: "Board",
                            icon: Phone,
                        },
                        {
                            href: "/dispatcher/unpaid",
                            label: "Unpaid",
                            icon: HandCoins,
                        },
                        {
                            href: "/dispatcher/notifications",
                            label: "Notifications",
                            icon: Bell,
                        },
                    ],
                },
                {
                    title: "Shift",
                    items: [
                        {
                            href: "/dispatcher/shift",
                            label: "Shift",
                            icon: Clock3,
                        },
                        {
                            href: "/dispatcher/leave",
                            label: "My leave",
                            icon: CalendarDays,
                        },
                        {
                            href: "/dispatcher/cash",
                            label: "Cash",
                            icon: Wallet,
                        },
                        {
                            href: "/dispatcher/profile",
                            label: "Profile",
                            icon: UserRound,
                        },
                    ],
                },
            ];
        case "store_manager":
            return [
                {
                    title: "Warehouse",
                    items: [
                        {
                            href: "/store",
                            label: "Dashboard",
                            icon: LayoutDashboard,
                        },
                        {
                            href: "/store/inventory",
                            label: "Inventory",
                            icon: Package,
                            children: [
                                {
                                    href: "/store/inventory/analytics",
                                    label: "Analytics",
                                    icon: BarChart3,
                                },
                                {
                                    href: "/store/inventory",
                                    label: "Stock & Items",
                                    icon: Boxes,
                                },
                                {
                                    href: "/store/inventory/materials",
                                    label: "Materials",
                                    icon: UtensilsCrossed,
                                },
                                {
                                    href: "/store/inventory/transfers",
                                    label: "Branch Supply",
                                    icon: Truck,
                                },
                                {
                                    href: "/store/inventory/receiving",
                                    label: "Receiving & Audit",
                                    icon: ClipboardCheck,
                                },
                                {
                                    href: "/store/inventory/prep",
                                    label: "Central Prep",
                                    icon: ChefHat,
                                },
                            ],
                        },
                        {
                            href: "/store/suppliers",
                            label: "Suppliers",
                            icon: ShoppingBag,
                        },
                        {
                            href: "/store/notifications",
                            label: "Notifications",
                            icon: Bell,
                        },
                        {
                            href: "/store/leave",
                            label: "My leave",
                            icon: CalendarDays,
                        },
                        {
                            href: "/store/profile",
                            label: "Profile",
                            icon: UserRound,
                        },
                    ],
                },
            ];
        case "receptionist":
            return [
                {
                    title: "Hotel & Front Desk",
                    items: [
                        {
                            href: "/receptionist",
                            label: "Front desk",
                            icon: ConciergeBell,
                        },
                        {
                            href: "/receptionist/rooms",
                            label: "Rooms & Rates",
                            icon: BedDouble,
                        },
                        {
                            href: "/receptionist/reports",
                            label: "Revenue & Cash",
                            icon: BarChart3,
                        },
                        {
                            href: "/receptionist/profile",
                            label: "Profile",
                            icon: UserRound,
                        },
                    ],
                },
            ];
        case "driver":
            return [
                {
                    title: "Driver",
                    items: [
                        {
                            href: "/driver",
                            label: "Shipments & Transfers",
                            icon: Truck,
                        },
                        {
                            href: "/driver/profile",
                            label: "Profile",
                            icon: UserRound,
                        },
                    ],
                },
            ];
        case "purchaser":
            return [
                {
                    title: "Purchasing",
                    items: [
                        {
                            href: "/purchaser",
                            label: "Purchases & Handover",
                            icon: ShoppingBag,
                        },
                        {
                            href: "/purchaser/profile",
                            label: "Profile",
                            icon: UserRound,
                        },
                    ],
                },
            ];
        case "butcher":
            return [
                {
                    title: "Butchery",
                    items: [
                        {
                            href: "/butchery",
                            label: "Butchery & Meat Counter",
                            icon: Beef,
                        },
                        {
                            href: "/butchery/profile",
                            label: "Profile",
                            icon: UserRound,
                        },
                    ],
                },
            ];
        case "kitchen":
        case "barista":
        case "cakes":
        case "soft_drinks":
            return stationQueueNav(homePathForRole(role));
        default:
            return [];
    }
}

const BAKERY_HIDDEN = new Set([
    "/manager/live",
    "/manager/stations",
    "/manager/tables",
    "/manager/waiters",
    "/owner/live",
    "/cashier/notifications",
    "/cashier/bills",
    "/cashier/cash-drops",
]);

const WAITER_ROOMS_HREF = "/waiter/rooms";
const WAITER_PAYMENTS_HREF = "/waiter/payments";
const WAITER_SHIFT_HREF = "/waiter/shift";
const WAITER_HISTORY_HREF = "/waiter/history";

export type NavOptions = {
    serviceMode?: string | null;
    /** When false, hide waiter Rooms (branch has no hotel rooms). */
    roomsEnabled?: boolean | null;
    /**
     * When true, waiters generate/collect bills without a cashier queue
     * (alone-waiter flow). Shows Payments in the waiter sidebar.
     */
    waiterCanGenerateBill?: boolean | null;
    /** When false, hide waiter History. Unset/true keeps it visible. */
    waiterDetailHistoryEnabled?: boolean | null;
    /**
     * When ROSTER, hide waiter Shift / clock-in (coverage is day-based).
     * SHIFT (or unset) keeps the Shift nav item.
     */
    waiterFloorMode?: "SHIFT" | "ROSTER" | null;
    /** When false or undefined, hide multi-branch supply & central prep. */
    hasMainWarehouse?: boolean | null;
    featureInventory?: boolean | null;
    featureCentralWarehouse?: boolean | null;
    featureTelegramBackup?: boolean | null;
    featureAiAdvisor?: boolean | null;
    featureOutsideOrders?: boolean | null;
    cashierApprovalsEnabled?: boolean | null;
    cashierMayAssignTables?: boolean | null;
    cashierMayFinance?: boolean | null;
    cashierMayInventory?: boolean | null;
    cashierMayMenu?: boolean | null;
    cashierMayReports?: boolean | null;
    cashierMayPayroll?: boolean | null;
    cashierMaySettings?: boolean | null;
    cashierMayStaffHr?: boolean | null;
    cashierMayScheduling?: boolean | null;
    cashierMayStations?: boolean | null;
    cashierMayReservations?: boolean | null;
    cashierMayPromotions?: boolean | null;
    cashierMayAudit?: boolean | null;
    cashierMayMultiBranch?: boolean | null;
    supervisorMayAssignTables?: boolean | null;
    supervisorMayManageFloor?: boolean | null;
    supervisorMayFinance?: boolean | null;
    supervisorMayInventory?: boolean | null;
    supervisorMayMenu?: boolean | null;
    supervisorMayReports?: boolean | null;
    supervisorMayPayroll?: boolean | null;
    supervisorMaySettings?: boolean | null;
    supervisorMayStaffHr?: boolean | null;
    supervisorMayScheduling?: boolean | null;
    supervisorMayStations?: boolean | null;
    supervisorMayApprovals?: boolean | null;
    supervisorMayReservations?: boolean | null;
    supervisorMayPromotions?: boolean | null;
    supervisorMayAudit?: boolean | null;
    supervisorMayMultiBranch?: boolean | null;
    stationInventoryEnabled?: boolean | null;
    directOrderEnabled?: boolean | null;
    abilityRules?: readonly AbilityRule[] | null;
};

const SUPERVISOR_NAV_GRANT_HREFS: {
    href: string;
    grant: keyof NavOptions;
}[] = [
    { href: "/manager/staff", grant: "supervisorMayAssignTables" },
    { href: "/manager/tables", grant: "supervisorMayManageFloor" },
    { href: "/manager/approvals", grant: "supervisorMayApprovals" },
    { href: "/manager/reports", grant: "supervisorMayReports" },
    { href: "/manager/front-desk", grant: "supervisorMayReservations" },
    { href: "/manager/stations", grant: "supervisorMayStations" },
    { href: "/manager/menu", grant: "supervisorMayMenu" },
    { href: "/manager/inventory", grant: "supervisorMayInventory" },
    { href: "/manager/finance", grant: "supervisorMayFinance" },
    { href: "/manager/finance/payroll", grant: "supervisorMayPayroll" },
    { href: "/manager/marketing", grant: "supervisorMayPromotions" },
    { href: "/manager/talent", grant: "supervisorMayStaffHr" },
    { href: "/manager/staff/schedule", grant: "supervisorMayScheduling" },
    { href: "/manager/audit", grant: "supervisorMayAudit" },
    { href: "/manager/settings", grant: "supervisorMaySettings" },
];

const CASHIER_EXTRA_NAV_ITEMS: {
    href: string;
    label: string;
    icon: LucideIcon;
    grant: keyof NavOptions;
    children?: NavItem[];
}[] = [
    {
        href: "/manager/menu",
        label: "Menu",
        icon: UtensilsCrossed,
        grant: "cashierMayMenu",
        children: [
            {
                href: "/manager/menu",
                label: "Menu Items",
                icon: UtensilsCrossed,
            },
            {
                href: "/manager/qr-menu",
                label: "QR Menu Builder",
                icon: QrCode,
            },
            {
                href: "/manager/print-menu",
                label: "Print Menu Builder",
                icon: BookOpen,
            },
            {
                href: "/manager/menu/vip-pricing",
                label: "VIP Pricing",
                icon: Crown,
            },
            {
                href: "/manager/menu/timed-pricing",
                label: "Timed pricing",
                icon: Clock3,
            },
            {
                href: "/manager/menu-engineering",
                label: "Menu Engineering",
                icon: BarChart3,
            },
        ],
    },
    {
        href: "/manager/inventory",
        label: "Inventory",
        icon: Package,
        grant: "cashierMayInventory",
        children: [
            {
                href: "/manager/inventory/analytics",
                label: "Analytics",
                icon: BarChart3,
            },
            {
                href: "/manager/inventory",
                label: "Stock & Items",
                icon: Boxes,
            },
            {
                href: "/manager/inventory/materials",
                label: "Materials",
                icon: UtensilsCrossed,
            },
            {
                href: "/manager/inventory/transfers",
                label: "Branch Supply",
                icon: Truck,
            },
            {
                href: "/manager/inventory/receiving",
                label: "Receiving & Audit",
                icon: ClipboardCheck,
            },
            {
                href: "/manager/inventory/food-log",
                label: "Food log",
                icon: ScrollText,
            },
            {
                href: "/manager/inventory/prep",
                label: "Central Prep",
                icon: ChefHat,
            },
        ],
    },
    {
        href: "/manager/finance",
        label: "Finance",
        icon: Wallet,
        grant: "cashierMayFinance",
        children: [
            {
                href: "/manager/finance",
                label: "Overview",
                icon: LayoutDashboard,
            },
            {
                href: "/manager/finance/cash",
                label: "Cash",
                icon: Banknote,
            },
            {
                href: "/manager/finance/closes",
                label: "Closes",
                icon: ClipboardCheck,
            },
            {
                href: "/manager/finance/payroll",
                label: "Payroll",
                icon: HandCoins,
            },
        ],
    },
    {
        href: "/manager/reports",
        label: "Reports",
        icon: BarChart3,
        grant: "cashierMayReports",
    },
    {
        href: "/manager/finance/payroll",
        label: "Payroll",
        icon: HandCoins,
        grant: "cashierMayPayroll",
    },
    {
        href: "/manager/settings",
        label: "Settings",
        icon: Settings,
        grant: "cashierMaySettings",
    },
    {
        href: "/manager/staff",
        label: "Staff HR",
        icon: Users,
        grant: "cashierMayStaffHr",
        children: [
            {
                href: "/manager/staff",
                label: "Directory",
                icon: Users,
            },
            {
                href: "/manager/talent",
                label: "Talent",
                icon: UserPlus,
            },
        ],
    },
    {
        href: "/manager/staff/schedule",
        label: "Scheduling",
        icon: CalendarDays,
        grant: "cashierMayScheduling",
        children: [
            {
                href: "/manager/staff/schedule",
                label: "Schedule",
                icon: CalendarDays,
            },
            {
                href: "/manager/staff/shifts",
                label: "Shifts",
                icon: Clock3,
            },
            {
                href: "/manager/staff/attendance",
                label: "Attendance",
                icon: ClipboardCheck,
            },
            {
                href: "/manager/staff/leave",
                label: "Leave",
                icon: Inbox,
            },
        ],
    },
    {
        href: "/manager/stations",
        label: "Stations",
        icon: Flame,
        grant: "cashierMayStations",
    },
    {
        href: "/manager/front-desk",
        label: "Reservations",
        icon: ConciergeBell,
        grant: "cashierMayReservations",
        children: [
            {
                href: "/manager/front-desk",
                label: "Front desk",
                icon: ConciergeBell,
            },
            {
                href: "/manager/rooms",
                label: "Rooms & Rates",
                icon: BedDouble,
            },
            {
                href: "/manager/rooms/reports",
                label: "Revenue & Cash",
                icon: BarChart3,
            },
        ],
    },
    {
        href: "/manager/marketing",
        label: "Promotions",
        icon: Megaphone,
        grant: "cashierMayPromotions",
    },
    {
        href: "/manager/audit",
        label: "Audit",
        icon: ScrollText,
        grant: "cashierMayAudit",
    },
];

function navForRole(
    role: Role,
    serviceModeOrOptions?: string | null | NavOptions,
    roomsEnabledArg?: boolean | null,
): NavSection[] {
    const options: NavOptions =
        serviceModeOrOptions && typeof serviceModeOrOptions === "object"
            ? serviceModeOrOptions
            : {
                  serviceMode: serviceModeOrOptions,
                  roomsEnabled: roomsEnabledArg,
              };

    let sections = navSectionsForRole(role);

    // Waiter Rooms only when this branch actually has rooms configured.
    if (role === "waiter" && options.roomsEnabled !== true) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.filter(
                    item => item.href !== WAITER_ROOMS_HREF,
                ),
            }))
            .filter(section => section.items.length > 0);
    }

    // Waiter Payments only in alone-waiter / self-bill mode.
    if (role === "waiter" && options.waiterCanGenerateBill !== true) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.filter(
                    item => item.href !== WAITER_PAYMENTS_HREF,
                ),
            }))
            .filter(section => section.items.length > 0);
    }

    // Waiter History only when Manager Setting leaves it on (default on).
    if (role === "waiter" && options.waiterDetailHistoryEnabled === false) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.filter(
                    item => item.href !== WAITER_HISTORY_HREF,
                ),
            }))
            .filter(section => section.items.length > 0);
    }

    // Roster floor mode: no clock-in Shift page for waiters.
    if (role === "waiter" && options.waiterFloorMode === "ROSTER") {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.filter(
                    item => item.href !== WAITER_SHIFT_HREF,
                ),
            }))
            .filter(section => section.items.length > 0);
    }

    // Cashier Approvals only when Manager Setting enables Cashier Approvals.
    if (role === "cashier" && options.cashierApprovalsEnabled !== true) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.filter(
                    item => item.href !== "/cashier/approvals",
                ),
            }))
            .filter(section => section.items.length > 0);
    }

    // Cashier Assign Tables only when manager grant is on.
    if (role === "cashier" && options.cashierMayAssignTables !== true) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.filter(
                    item => item.href !== "/cashier/staff",
                ),
            }))
            .filter(section => section.items.length > 0);
    }

    // Supervisor packs from manager Role access grants.
    if (role === "supervisor") {
        const blocked = new Set(
            SUPERVISOR_NAV_GRANT_HREFS.filter(
                row => options[row.grant] !== true,
            ).map(row => row.href),
        );
        // Flat Payroll duplicates Finance → Payroll when finance is granted.
        if (options.supervisorMayFinance === true) {
            blocked.add("/manager/finance/payroll");
        }
        if (blocked.size) {
            sections = sections
                .map(section => ({
                    ...section,
                    items: section.items
                        .filter(item => !blocked.has(item.href))
                        .map(item => {
                            if (
                                item.href === "/manager/finance" &&
                                item.children?.length &&
                                options.supervisorMayPayroll !== true
                            ) {
                                return {
                                    ...item,
                                    children: item.children.filter(
                                        child =>
                                            child.href !==
                                            "/manager/finance/payroll",
                                    ),
                                };
                            }
                            return item;
                        }),
                }))
                .filter(section => section.items.length > 0);
        }
    }

    // Cashier extras (manager routes) from Role access grants.
    if (role === "cashier") {
        const extras = CASHIER_EXTRA_NAV_ITEMS.filter(row => {
            if (options[row.grant] !== true) return false;
            // Flat Payroll duplicates Finance → Payroll when finance is granted.
            if (
                row.href === "/manager/finance/payroll" &&
                options.cashierMayFinance === true
            ) {
                return false;
            }
            return true;
        }).map(({ href, label, icon, children, grant }) => {
            let nextChildren = children;
            if (
                href === "/manager/finance" &&
                children?.length &&
                options.cashierMayPayroll !== true
            ) {
                nextChildren = children.filter(
                    child => child.href !== "/manager/finance/payroll",
                );
            }
            return {
                href,
                label,
                icon,
                children: nextChildren,
                grant,
            };
        });
        if (extras.length) {
            sections = [
                ...sections,
                {
                    title: "Granted access",
                    items: extras.map(({ href, label, icon, children }) => ({
                        href,
                        label,
                        icon,
                        ...(children?.length ? { children } : {}),
                    })),
                },
            ];
        }
    }

    // Station Stock sidebar item only when branch setting stationInventoryEnabled is ON.
    if (
        (role === "kitchen" ||
            role === "barista" ||
            role === "cakes" ||
            role === "soft_drinks" ||
            role === "chef") &&
        options.stationInventoryEnabled !== true
    ) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.filter(
                    item => !item.href.endsWith("/inventory"),
                ),
            }))
            .filter(section => section.items.length > 0);
    }

    // Station Counter POS only when station directOrderEnabled is ON.
    if (
        (role === "kitchen" ||
            role === "barista" ||
            role === "cakes" ||
            role === "soft_drinks") &&
        options.directOrderEnabled !== true
    ) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.filter(
                    item => !item.href.endsWith("/counter"),
                ),
            }))
            .filter(section => section.items.length > 0);
    }

    // 1. Feature: Basic Inventory (Single Store)
    if (options.featureInventory === false) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.filter(
                    item =>
                        !item.href.includes("/inventory") &&
                        item.href !== "/owner/fresh-prep" &&
                        item.href !== "/manager/fresh-prep" &&
                        item.href !== "/store/inventory",
                ),
            }))
            .filter(section => section.items.length > 0);
    }

    // 2. Feature: Central Warehouse & Multi-Branch Transfers
    if (options.featureCentralWarehouse === false) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items
                    .filter(item => item.href !== "/owner/branches")
                    .map(item => {
                        if (item.children && item.children.length > 0) {
                            return {
                                ...item,
                                children: item.children.filter(
                                    child =>
                                        !child.href.endsWith(
                                            "/inventory/transfers",
                                        ) &&
                                        !child.href.endsWith("/inventory/prep"),
                                ),
                            };
                        }
                        return item;
                    }),
            }))
            .filter(section => section.items.length > 0);
    }

    // 3. Feature: AI Voice Business Advisor
    if (options.featureAiAdvisor === false) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.filter(item => item.href !== "/owner/ai"),
            }))
            .filter(section => section.items.length > 0);
    }

    // 4. Feature: Outside Orders & Returnable Materials
    if (options.featureOutsideOrders === false) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items
                    .filter(
                        item =>
                            item.href !== "/waiter/outside" &&
                            item.href !== "/manager/outside" &&
                            !item.href.endsWith("/materials"),
                    )
                    .map(item => {
                        if (item.children && item.children.length > 0) {
                            return {
                                ...item,
                                children: item.children.filter(
                                    child => !child.href.endsWith("/materials"),
                                ),
                            };
                        }
                        return item;
                    }),
            }))
            .filter(section => section.items.length > 0);
    }

    // Multi-branch supply & central prep only when Main Warehouse is enabled.
    if (options.hasMainWarehouse !== true) {
        sections = sections
            .map(section => ({
                ...section,
                items: section.items.map(item => {
                    if (item.children && item.children.length > 0) {
                        return {
                            ...item,
                            children: item.children.filter(
                                child =>
                                    !child.href.endsWith(
                                        "/inventory/transfers",
                                    ) &&
                                    !child.href.endsWith("/inventory/prep"),
                            ),
                        };
                    }
                    return item;
                }),
            }))
            .filter(section => section.items.length > 0);
    }

    // CASL ability-driven filtering for Inventory navigation & sub-links.
    const rules = options.abilityRules;
    const canReadInv = canDo(rules, "read", "Inventory");
    const canReceiveInv = canDo(rules, "receive", "Inventory");
    const canAuditOrWasteInv =
        canDoAny(rules, [["receive", "Inventory"]]) ||
        canDoExact(rules, "count", "Inventory") ||
        canDoExact(rules, "waste", "Inventory");
    const canTransferInv = canDoAny(rules, [
        ["request", "Inventory"],
        ["initiate", "Inventory"],
        ["receive", "Inventory"],
        ["approve", "Inventory"],
    ]);
    const canProduceInv = canDo(rules, "create", "Inventory");
    const canMaterialsInv = canDoAny(rules, [
        ["read", "InventoryMaterial"],
        ["issue", "InventoryMaterial"],
        ["return", "InventoryMaterial"],
        ["approve", "InventoryMaterial"],
    ]);

    sections = sections
        .map(section => ({
            ...section,
            items: section.items
                .map(item => {
                    if (!item.href.endsWith("/inventory")) return item;
                    if (
                        (role === "kitchen" ||
                            role === "barista" ||
                            role === "cakes" ||
                            role === "soft_drinks") &&
                        options.stationInventoryEnabled === true
                    ) {
                        return item;
                    }
                    if (!item.children || item.children.length === 0) {
                        return canReadInv ? item : null;
                    }
                    const nextChildren = item.children
                        .filter(child => {
                            if (child.href.endsWith("/inventory/analytics"))
                                return canReadInv;
                            if (child.href.includes("tab=yield"))
                                return canProduceInv;
                            if (child.href.endsWith("/inventory"))
                                return canReadInv;
                            if (child.href.endsWith("/inventory/materials"))
                                return canMaterialsInv;
                            if (child.href.endsWith("/inventory/transfers"))
                                return canTransferInv;
                            if (child.href.endsWith("/inventory/receiving"))
                                return canAuditOrWasteInv;
                            if (child.href.endsWith("/inventory/prep"))
                                return canProduceInv;
                            return true;
                        })
                        .map(child =>
                            child.href.endsWith("/inventory/receiving") &&
                            !canReceiveInv
                                ? { ...child, label: "Counts & Wastage" }
                                : child,
                        );
                    if (nextChildren.length === 0) return null;
                    const primaryHref = nextChildren.some(
                        c => c.href === item.href,
                    )
                        ? item.href
                        : nextChildren[0].href;
                    return {
                        ...item,
                        href: primaryHref,
                        children: nextChildren,
                    };
                })
                .filter((item): item is NavItem => item !== null),
        }))
        .filter(section => section.items.length > 0);

    const resultSections =
        options.serviceMode !== "BAKERY"
            ? sections
            : sections
                  .map(section => ({
                      ...section,
                      title:
                          section.title === "Floor"
                              ? "Counter POS"
                              : section.title,
                      items: section.items
                          .map(item => {
                              if (item.href === "/cashier/bills") {
                                  return {
                                      ...item,
                                      href: "/cashier/sale",
                                      label: "Bakery POS",
                                      icon: Store,
                                  };
                              }
                              return item;
                          })
                          .filter(item => !BAKERY_HIDDEN.has(item.href)),
                  }))
                  .filter(section => section.items.length > 0);

    if (role !== "super_admin" && role !== "market_reporter") {
        return [
            ...resultSections,
            {
                title: "Support",
                items: [
                    {
                        href: "/help",
                        label: "Help Videos",
                        icon: PlayCircle,
                    },
                ],
            },
        ];
    }

    return resultSections;
}

export { navForRole };
