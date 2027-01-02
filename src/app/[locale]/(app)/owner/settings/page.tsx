"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/navigation";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import {
    Calendar,
    ChefHat,
    Clock3,
    Globe,
    HardDriveDownload,
    KeyRound,
    Save,
    Settings,
    Truck,
    SlidersHorizontal,
    Package,
    Warehouse,
    Send,
    Bot,
    Building2,
    Landmark,
    Wifi,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import FloorKioskSettingsCard from "@/domains/floor/ui/FloorKioskSettingsCard";
import WaiterAppQrCard from "@/domains/floor/ui/WaiterAppQrCard";
import ChefAssignmentSettingsCard from "@/domains/fulfillment/ui/ChefAssignmentSettingsCard";
import StationInventorySettingsCard from "@/domains/fulfillment/ui/StationInventorySettingsCard";
import ZeroStockOrderSettingsCard from "@/domains/fulfillment/ui/ZeroStockOrderSettingsCard";
import MultiSessionTableSettingsCard from "@/domains/floor/ui/MultiSessionTableSettingsCard";
import KitchenSoundSettingsCard from "@/domains/fulfillment/ui/KitchenSoundSettingsCard";
import WaiterBillSettingsCard from "@/domains/payments/ui/WaiterBillSettingsCard";
import WaiterDetailHistorySettingsCard from "@/domains/floor/ui/WaiterDetailHistorySettingsCard";
import CustomerCreditSettingsCard from "@/domains/floor/ui/CustomerCreditSettingsCard";
import RoleAccessSettingsPanel from "@/domains/identity/ui/permissions/RoleAccessSettingsPanel";
import WaiterFloorModeSettingsCard from "@/domains/floor/ui/WaiterFloorModeSettingsCard";
import PaymentBanksSettingsCard from "@/domains/payments/ui/PaymentBanksSettingsCard";
import ButcherySettingsCard from "@/domains/butchery/ui/ButcherySettingsCard";
import BranchPayrollOverridesCard from "@/domains/finance/ui/payroll/BranchPayrollOverridesCard";
import {
    useGetTenantSiteQuery,
    useUpdateTenantSiteMutation,
} from "@/context/services/siteApi";
import { useGetManagerDashboardQuery } from "@/context/services/managerDashboardApi";
import { useAppSelector } from "@/context/hooks";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { ROLE_LABELS } from "@/domains/identity/domain/role";
import { ImageUploadField } from "@/domains/site/puck/ImageUploadField";
import {
    type CalendarMode,
    getEthiopianDateDetails,
    getSavedCalendarMode,
    setSavedCalendarMode,
} from "@/lib/ethiopian-calendar";
import { toast } from "@/lib/toast";
import { buildPublicSiteUrl } from "@/lib/publicSiteUrl";
import { cn } from "@/lib/utils";
import OwnerBackupSection from "@/domains/identity/ui/system-settings/OwnerBackupSection";
import TerminalConnectSection from "@/domains/identity/ui/system-settings/TerminalConnectSection";
import CloudSyncSection from "@/domains/identity/ui/system-settings/CloudSyncSection";

function slugify(value: string) {
    return value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80);
}

type SettingsTab =
    | "general"
    | "lookups"
    | "role-access"
    | "floor-kitchen"
    | "fleet"
    | "terminals"
    | "sync"
    | "features"
    | "backup";

const TABS: {
    id: SettingsTab;
    labelKey:
        | "general"
        | "lookups"
        | "roleAccess"
        | "floorKitchen"
        | "fleet"
        | "terminals"
        | "sync"
        | "features"
        | "backup";
    icon: React.ElementType;
}[] = [
    { id: "general", labelKey: "general", icon: Settings },
    { id: "lookups", labelKey: "lookups", icon: Landmark },
    { id: "role-access", labelKey: "roleAccess", icon: KeyRound },
    { id: "floor-kitchen", labelKey: "floorKitchen", icon: ChefHat },
    { id: "fleet", labelKey: "fleet", icon: Truck },
    { id: "terminals", labelKey: "terminals", icon: Wifi },
    { id: "sync", labelKey: "sync", icon: Globe },
    { id: "features", labelKey: "features", icon: SlidersHorizontal },
    { id: "backup", labelKey: "backup", icon: HardDriveDownload },
];

const VALID_TABS = new Set<SettingsTab>(TABS.map(t => t.id));

export default function OwnerSettingsPage() {
    const locale = useLocale();
    const isAm = locale === "am";
    const t = useTranslations("owner");
    const tPage = useTranslations("owner.settingsPage");
    const tTopBar = useTranslations("topbar");
    const tRoles = useTranslations("roleLabels");
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();
    const session = useAppSelector(state => state.identity.session);
    const staff = useAppSelector(selectCurrentStaff);
    const { data: siteRes, isLoading: siteLoading } = useGetTenantSiteQuery();
    const { data: dash } = useGetManagerDashboardQuery();
    const [updateSite, { isLoading: saving }] = useUpdateTenantSiteMutation();

    const tabFromUrl = searchParams.get("tab") as SettingsTab | null;
    const activeTab: SettingsTab =
        tabFromUrl && VALID_TABS.has(tabFromUrl) ? tabFromUrl : "general";

    const handleTabChange = (nextTab: SettingsTab) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("tab", nextTab);
        router.replace(`${pathname}?${params.toString()}`, { scroll: false });
    };

    const site = siteRes?.data;
    const [tenantName, setTenantName] = useState("");
    const [slug, setSlug] = useState("");
    const [logoUrl, setLogoUrl] = useState("");
    const [slugTouched, setSlugTouched] = useState(false);
    const [calendarMode, setCalendarMode] = useState<CalendarMode>(
        getSavedCalendarMode(),
    );
    const [payrollMode, setPayrollMode] = useState<
        "SIMPLE_NET" | "ETHIOPIAN_TAX"
    >("SIMPLE_NET");
    const [autoApproveSupplyRequests, setAutoApproveSupplyRequests] =
        useState(false);
    const [requireDriverForDispatch, setRequireDriverForDispatch] =
        useState(false);
    const [featureInventory, setFeatureInventory] = useState(true);
    const [featureCentralWarehouse, setFeatureCentralWarehouse] =
        useState(true);
    const [featureTelegramBackup, setFeatureTelegramBackup] = useState(true);
    const [featureAiAdvisor, setFeatureAiAdvisor] = useState(true);
    const [featureOutsideOrders, setFeatureOutsideOrders] = useState(true);

    useEffect(() => {
        if (!site) return;
        setTenantName(site.tenantName || "");
        setSlug(site.slug || "");
        setLogoUrl(site.theme?.logoUrl || "");
        setAutoApproveSupplyRequests(Boolean(site.autoApproveSupplyRequests));
        setRequireDriverForDispatch(Boolean(site.requireDriverForDispatch));
        setFeatureInventory(site.featureInventory !== false);
        setFeatureCentralWarehouse(site.featureCentralWarehouse !== false);
        setFeatureTelegramBackup(site.featureTelegramBackup !== false);
        setFeatureAiAdvisor(site.featureAiAdvisor !== false);
        setFeatureOutsideOrders(site.featureOutsideOrders !== false);
        if (
            site.calendarPreference === "GREGORIAN" ||
            site.calendarPreference === "ETHIOPIAN"
        ) {
            setCalendarMode(site.calendarPreference as CalendarMode);
            setSavedCalendarMode(site.calendarPreference as CalendarMode);
        }
        setPayrollMode(
            site.payrollMode === "ETHIOPIAN_TAX"
                ? "ETHIOPIAN_TAX"
                : "SIMPLE_NET",
        );
        setSlugTouched(false);
    }, [site]);

    const dirty = useMemo(() => {
        if (!site) return false;
        return (
            tenantName.trim() !== (site.tenantName || "").trim() ||
            slug.trim() !== (site.slug || "").trim() ||
            (logoUrl || "") !== (site.theme?.logoUrl || "") ||
            calendarMode !== (site.calendarPreference || "ETHIOPIAN") ||
            payrollMode !== (site.payrollMode || "SIMPLE_NET") ||
            autoApproveSupplyRequests !==
                Boolean(site.autoApproveSupplyRequests) ||
            requireDriverForDispatch !==
                Boolean(site.requireDriverForDispatch) ||
            featureInventory !== (site.featureInventory !== false) ||
            featureCentralWarehouse !==
                (site.featureCentralWarehouse !== false) ||
            featureTelegramBackup !== (site.featureTelegramBackup !== false) ||
            featureAiAdvisor !== (site.featureAiAdvisor !== false) ||
            featureOutsideOrders !== (site.featureOutsideOrders !== false)
        );
    }, [
        site,
        tenantName,
        slug,
        logoUrl,
        calendarMode,
        payrollMode,
        autoApproveSupplyRequests,
        requireDriverForDispatch,
        featureInventory,
        featureCentralWarehouse,
        featureTelegramBackup,
        featureAiAdvisor,
        featureOutsideOrders,
    ]);

    async function onSave() {
        const name = tenantName.trim();
        if (name.length < 2) {
            toast.error(t("nameMinChars"));
            return;
        }
        const nextSlug = slugify(slug || name);
        if (nextSlug.length < 2) {
            toast.error(t("slugMinChars"));
            return;
        }
        try {
            const result = await updateSite({
                tenantName: name,
                slug: nextSlug,
                theme: {
                    ...(site?.theme ?? {}),
                    logoUrl: logoUrl || null,
                },
                calendarPreference: calendarMode,
                payrollMode,
                autoApproveSupplyRequests,
                requireDriverForDispatch,
                featureInventory,
                featureCentralWarehouse,
                featureTelegramBackup,
                featureAiAdvisor,
                featureOutsideOrders,
            }).unwrap();
            setTenantName(result.data.tenantName);
            setSlug(result.data.slug);
            setLogoUrl(result.data.theme?.logoUrl || "");
            setAutoApproveSupplyRequests(
                Boolean(result.data.autoApproveSupplyRequests),
            );
            setRequireDriverForDispatch(
                Boolean(result.data.requireDriverForDispatch),
            );
            if (
                result.data.calendarPreference === "GREGORIAN" ||
                result.data.calendarPreference === "ETHIOPIAN"
            ) {
                setCalendarMode(result.data.calendarPreference as CalendarMode);
                setSavedCalendarMode(
                    result.data.calendarPreference as CalendarMode,
                );
            }
            setPayrollMode(
                result.data.payrollMode === "ETHIOPIAN_TAX"
                    ? "ETHIOPIAN_TAX"
                    : "SIMPLE_NET",
            );
            toast.success(t("settingsSaved"));
        } catch (err: unknown) {
            toast.fromUnknown(err, t("settingsSaveError"));
        }
    }

    const roleKey = (staff?.role || "owner").toLowerCase();
    const roleLabel = tRoles.has(roleKey)
        ? tRoles(roleKey)
        : ROLE_LABELS[roleKey] || tRoles("owner");

    return (
        <DashboardFrame>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-3">
                <PageHeader
                    compact
                    eyebrow={tPage("eyebrow")}
                    title={tPage("title")}
                    description={t("settingsDesc")}
                />
                {(activeTab === "general" ||
                    activeTab === "fleet" ||
                    activeTab === "features") && (
                    <Button
                        size="sm"
                        onClick={() => void onSave()}
                        disabled={!dirty || saving || siteLoading}
                        className="self-start h-7 gap-1.5 rounded-full px-3 text-[11px] font-normal sm:h-8 sm:gap-2 sm:text-xs sm:font-medium"
                    >
                        {saving ? (
                            <RestorchSpinner className="size-3" />
                        ) : (
                            <Save className="size-3" />
                        )}
                        {saving ? t("saving") : t("saveChanges")}
                    </Button>
                )}
            </div>

            {/* Tab Bar */}
            <div className="no-scrollbar mt-3 flex overflow-x-auto border-b border-hairline [-ms-overflow-style:none] [scrollbar-width:none] sm:mt-4 [&::-webkit-scrollbar]:hidden">
                {TABS.map(tab => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => handleTabChange(tab.id)}
                            className={cn(
                                "flex shrink-0 items-center gap-1.5 border-b-2 px-2.5 py-2 text-[11px] font-normal transition-colors -mb-px cursor-pointer sm:gap-2 sm:px-4 sm:py-2.5 sm:text-[13px] sm:font-medium",
                                isActive
                                    ? "border-primary text-primary"
                                    : "border-transparent text-muted-foreground hover:border-muted-foreground/40 hover:text-foreground",
                            )}
                        >
                            <Icon className="size-3 sm:size-3.5" />
                            {tPage(`tabs.${tab.labelKey}`)}
                        </button>
                    );
                })}
            </div>

            {/* ===================== GENERAL TAB ===================== */}
            {activeTab === "general" && (
                <div className="mt-3 w-full max-w-7xl space-y-2.5 sm:mt-4 sm:space-y-3 lg:space-y-0 lg:grid lg:grid-cols-[minmax(0,1.4fr)_minmax(16rem,0.8fr)] lg:gap-4">
                    <div className="min-w-0 space-y-2.5 sm:space-y-3">
                        <section className="space-y-2.5 rounded-xl border border-hairline bg-card p-3 sm:space-y-3 sm:p-5">
                            <div className="grid gap-2.5 sm:grid-cols-2 sm:gap-3">
                                <div className="space-y-1 sm:col-span-2 sm:space-y-1.5">
                                    <Label
                                        htmlFor="restaurant-name"
                                        className="text-[11px] font-normal text-muted-foreground"
                                    >
                                        {t("restaurantName")}
                                    </Label>
                                    <Input
                                        id="restaurant-name"
                                        value={tenantName}
                                        onChange={e => {
                                            const next = e.target.value;
                                            setTenantName(next);
                                            if (!slugTouched) {
                                                setSlug(slugify(next));
                                            }
                                        }}
                                        placeholder={t(
                                            "restaurantNamePlaceholder",
                                        )}
                                        className="h-8 text-[12px] font-normal sm:h-9 sm:text-sm"
                                        disabled={siteLoading}
                                    />
                                </div>

                                <div className="space-y-1 sm:col-span-2 sm:space-y-1.5">
                                    <Label
                                        htmlFor="site-slug"
                                        className="text-[11px] font-normal text-muted-foreground"
                                    >
                                        {t("publicSiteSlug")}
                                    </Label>
                                    <Input
                                        id="site-slug"
                                        value={slug}
                                        onChange={e => {
                                            setSlugTouched(true);
                                            setSlug(slugify(e.target.value));
                                        }}
                                        placeholder="mamaskitchen"
                                        className="h-8 font-mono text-[11px] font-normal sm:h-9 sm:text-[13px]"
                                        disabled={siteLoading}
                                    />
                                    <p className="break-all text-[10px] font-normal text-muted-foreground sm:text-[11px]">
                                        {t("guestsOpenPrefix")}{" "}
                                        <span className="font-normal text-foreground sm:font-medium">
                                            {site?.publicUrl ||
                                                buildPublicSiteUrl(slug || "…")}
                                        </span>
                                    </p>
                                </div>
                            </div>

                            <ImageUploadField
                                label={t("restaurantLogo")}
                                value={logoUrl}
                                onChange={setLogoUrl}
                            />
                        </section>

                        <section className="space-y-2.5 rounded-xl border border-hairline bg-card p-3 sm:space-y-3 sm:p-5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                                    <Calendar className="size-3 shrink-0 text-muted-foreground sm:size-3.5" />
                                    <h2 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                                        {tPage("calendarHeading")}
                                    </h2>
                                </div>
                                <p className="flex items-center gap-1.5 text-[10px] font-normal text-muted-foreground sm:text-[11px]">
                                    <Clock3 className="size-3 shrink-0" />
                                    <span className="truncate">
                                        {tPage("timezoneValue")}
                                    </span>
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-hairline bg-secondary/40 p-1 sm:grid-cols-2">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCalendarMode("ETHIOPIAN");
                                        setSavedCalendarMode("ETHIOPIAN");
                                    }}
                                    className={cn(
                                        "min-w-0 rounded-md px-2.5 py-2 text-left transition-colors sm:px-3 sm:py-2.5",
                                        calendarMode === "ETHIOPIAN"
                                            ? "bg-card text-foreground shadow-xs"
                                            : "text-muted-foreground hover:bg-card/50 hover:text-foreground",
                                    )}
                                >
                                    <p className="text-[11px] font-normal sm:text-[12px] sm:font-medium">
                                        {tPage("ecLabel")}
                                    </p>
                                    <p className="mt-0.5 truncate text-[10px] font-normal opacity-80 sm:text-[11px]">
                                        {isAm
                                            ? getEthiopianDateDetails()
                                                  .formattedAm
                                            : getEthiopianDateDetails()
                                                  .formattedEn}
                                    </p>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setCalendarMode("GREGORIAN");
                                        setSavedCalendarMode("GREGORIAN");
                                    }}
                                    className={cn(
                                        "min-w-0 rounded-md px-2.5 py-2 text-left transition-colors sm:px-3 sm:py-2.5",
                                        calendarMode === "GREGORIAN"
                                            ? "bg-card text-foreground shadow-xs"
                                            : "text-muted-foreground hover:bg-card/50 hover:text-foreground",
                                    )}
                                >
                                    <p className="text-[11px] font-normal sm:text-[12px] sm:font-medium">
                                        {tPage("gcLabel")}
                                    </p>
                                    <p className="mt-0.5 truncate text-[10px] font-normal opacity-80 sm:text-[11px]">
                                        {new Date().toLocaleDateString(
                                            isAm ? "am-ET" : "en-US",
                                            {
                                                month: "short",
                                                day: "numeric",
                                                year: "numeric",
                                            },
                                        )}
                                    </p>
                                </button>
                            </div>

                            <div className="space-y-2 border-t border-hairline pt-3">
                                <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                                    {tPage("payrollModeHeading")}
                                </h3>
                                <div className="grid grid-cols-1 gap-1.5 rounded-lg border border-hairline bg-secondary/40 p-1 sm:grid-cols-2">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPayrollMode("SIMPLE_NET")
                                        }
                                        className={cn(
                                            "min-w-0 rounded-md px-2.5 py-2 text-left transition-colors sm:px-3 sm:py-2.5",
                                            payrollMode === "SIMPLE_NET"
                                                ? "bg-card text-foreground shadow-xs"
                                                : "text-muted-foreground hover:bg-card/50 hover:text-foreground",
                                        )}
                                    >
                                        <p className="text-[11px] font-normal sm:text-[12px] sm:font-medium">
                                            {tPage("simpleNetLabel")}
                                        </p>
                                        <p className="mt-0.5 truncate text-[10px] font-normal opacity-80 sm:text-[11px]">
                                            {tPage("simpleNetDesc")}
                                        </p>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setPayrollMode("ETHIOPIAN_TAX")
                                        }
                                        className={cn(
                                            "min-w-0 rounded-md px-2.5 py-2 text-left transition-colors sm:px-3 sm:py-2.5",
                                            payrollMode === "ETHIOPIAN_TAX"
                                                ? "bg-card text-foreground shadow-xs"
                                                : "text-muted-foreground hover:bg-card/50 hover:text-foreground",
                                        )}
                                    >
                                        <p className="text-[11px] font-normal sm:text-[12px] sm:font-medium">
                                            {tPage("ethiopianTaxLabel")}
                                        </p>
                                        <p className="mt-0.5 truncate text-[10px] font-normal opacity-80 sm:text-[11px]">
                                            {tPage("ethiopianTaxDesc")}
                                        </p>
                                    </button>
                                </div>
                            </div>
                        </section>

                        <BranchPayrollOverridesCard />
                    </div>

                    <section className="h-fit rounded-xl border border-hairline bg-card p-3 sm:p-5 lg:sticky lg:top-4">
                        <h2 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                            {t("workspace")}
                        </h2>
                        <ul className="mt-2 divide-y divide-hairline sm:mt-2.5">
                            {[
                                {
                                    name: t("siteStatus"),
                                    value:
                                        site?.status ||
                                        (siteLoading ? "…" : "—"),
                                },
                                {
                                    name: t("branch"),
                                    value:
                                        dash?.data?.branchName ||
                                        session?.branchName ||
                                        "—",
                                },
                                {
                                    name: tTopBar("signedInAs"),
                                    value:
                                        session?.displayName ||
                                        staff?.name ||
                                        "—",
                                },
                                {
                                    name: tTopBar("role"),
                                    value: roleLabel,
                                },
                                {
                                    name: t("businessDate"),
                                    value: dash?.data?.businessDate || "—",
                                },
                            ].map(row => (
                                <li
                                    key={row.name}
                                    className="flex items-center justify-between gap-3 py-2 first:pt-0 last:pb-0 sm:py-2.5"
                                >
                                    <span className="shrink-0 text-[11px] font-normal text-muted-foreground sm:text-[12px]">
                                        {row.name}
                                    </span>
                                    <span className="min-w-0 truncate text-right text-[11px] font-normal text-foreground sm:text-[12px] sm:font-medium">
                                        {row.value}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            )}

            {/* ===================== LOOKUPS TAB ===================== */}
            {activeTab === "lookups" && (
                <div className="mt-4 space-y-4">
                    <PaymentBanksSettingsCard />
                </div>
            )}

            {/* ===================== ROLE ACCESS TAB ===================== */}
            {activeTab === "role-access" && (
                <div className="mt-4 w-full max-w-7xl">
                    <RoleAccessSettingsPanel />
                </div>
            )}

            {/* ===================== FLOOR & KITCHEN TAB ===================== */}
            {activeTab === "floor-kitchen" && (
                <div className="mt-4 w-full max-w-7xl space-y-3">
                    <WaiterFloorModeSettingsCard />
                    <MultiSessionTableSettingsCard />
                    <WaiterBillSettingsCard />
                    <WaiterDetailHistorySettingsCard />
                    <CustomerCreditSettingsCard />
                    <FloorKioskSettingsCard />
                    <WaiterAppQrCard />
                    <ChefAssignmentSettingsCard reportHref="/owner/reports/chefs" />
                    <StationInventorySettingsCard />
                    <ZeroStockOrderSettingsCard />
                    <KitchenSoundSettingsCard />
                    <ButcherySettingsCard />
                </div>
            )}

            {/* ===================== SUPPLY & FLEET TAB ===================== */}
            {activeTab === "fleet" && (
                <div className="mt-4 space-y-4">
                    <section className="space-y-4 rounded-[16px] border border-hairline bg-card p-4 shadow-subtle sm:p-5">
                        <div className="flex items-center justify-between">
                            <div className="space-y-1">
                                <h2 className="text-[12px] font-normal sm:text-[14px] sm:font-medium tracking-tight text-foreground flex items-center gap-2">
                                    <Truck className="size-4 text-primary" />
                                    <span>{tPage("fleetTitle")}</span>
                                </h2>
                                <p className="text-[11px] font-normal text-slate-gray sm:text-[12px]">
                                    {tPage("fleetDesc")}
                                </p>
                            </div>
                            <Badge
                                variant="outline"
                                className="text-[9px] font-normal uppercase sm:text-[10px] sm:font-medium text-primary border-primary-border bg-primary-soft"
                            >
                                {tPage("transitRulesBadge")}
                            </Badge>
                        </div>

                        <div className="space-y-3 pt-1">
                            {/* Toggle 1: Owner Approval Governance */}
                            <div className="flex items-start justify-between gap-4 rounded-xl border border-hairline bg-surface-ivory/40 p-3 dark:bg-card/40 sm:p-3.5">
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <p className="text-[12px] font-normal sm:text-[13px] sm:font-medium text-foreground">
                                            {tPage("requireApprovalTitle")}
                                        </p>
                                        <span
                                            className={cn(
                                                "inline-flex items-center rounded-full px-1.5 py-0.5 text-[9px] font-normal uppercase tracking-wider sm:px-2 sm:text-[10px] sm:font-medium",
                                                !autoApproveSupplyRequests
                                                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                                                    : "bg-zinc-500/10 text-zinc-500 border border-zinc-500/20",
                                            )}
                                        >
                                            {!autoApproveSupplyRequests
                                                ? tPage("statusActiveOn")
                                                : tPage("statusBypassedOff")}
                                        </span>
                                    </div>
                                    <p className="text-[11px] font-normal text-slate-gray sm:text-[12px] leading-relaxed">
                                        {!autoApproveSupplyRequests
                                            ? tPage("requireApprovalOnDesc")
                                            : tPage("requireApprovalOffDesc")}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setAutoApproveSupplyRequests(v => !v)
                                    }
                                    className={cn(
                                        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                                        !autoApproveSupplyRequests
                                            ? "bg-emerald-600"
                                            : "bg-zinc-300 dark:bg-zinc-700",
                                    )}
                                    title={tPage("toggleApprovalTitle")}
                                >
                                    <span
                                        className={cn(
                                            "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                                            !autoApproveSupplyRequests
                                                ? "translate-x-5"
                                                : "translate-x-0",
                                        )}
                                    />
                                </button>
                            </div>

                            {/* Toggle 2: Require Driver */}
                            <div className="flex items-start justify-between gap-4 rounded-xl border border-hairline bg-surface-ivory/40 p-3 dark:bg-card/40 sm:p-3.5">
                                <div className="space-y-0.5">
                                    <p className="text-[12px] font-normal sm:text-[13px] sm:font-medium text-foreground">
                                        {tPage("requireDriverTitle")}
                                    </p>
                                    <p className="text-[11px] font-normal text-slate-gray sm:text-[12px] leading-relaxed">
                                        {tPage("requireDriverDesc")}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setRequireDriverForDispatch(v => !v)
                                    }
                                    className={cn(
                                        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                                        requireDriverForDispatch
                                            ? "bg-emerald-600"
                                            : "bg-zinc-300 dark:bg-zinc-700",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                                            requireDriverForDispatch
                                                ? "translate-x-5"
                                                : "translate-x-0",
                                        )}
                                    />
                                </button>
                            </div>
                        </div>
                    </section>
                </div>
            )}

            {/* ===================== FEATURES & MODULES TAB ===================== */}
            {activeTab === "features" && (
                <div className="mt-4 space-y-4">
                    <section className="space-y-4 rounded-[16px] border border-hairline bg-card p-4 shadow-subtle sm:p-5">
                        <div className="space-y-1">
                            <h3 className="text-[12px] font-normal sm:text-[14px] sm:font-medium text-foreground flex items-center gap-2">
                                <SlidersHorizontal className="size-4 text-primary" />
                                <span>{tPage("featuresTitle")}</span>
                            </h3>
                            <p className="text-[11px] font-normal text-slate-gray sm:text-[12px]">
                                {tPage("featuresDesc")}
                            </p>
                        </div>

                        <div className="grid gap-3 pt-2 sm:grid-cols-2">
                            {/* Toggle 1: Basic Inventory */}
                            <div className="flex items-start justify-between rounded-xl border border-hairline bg-background/50 p-3 transition-colors hover:bg-background sm:p-4">
                                <div className="flex items-start gap-3">
                                    <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600 shrink-0 mt-0.5">
                                        <Package className="size-4" />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[12px] font-normal sm:text-[13px] sm:font-medium text-foreground">
                                                {tPage("basicInventoryTitle")}
                                            </span>
                                            <Badge
                                                variant={
                                                    featureInventory
                                                        ? "success"
                                                        : "secondary"
                                                }
                                            >
                                                {featureInventory
                                                    ? tPage("badgeActive")
                                                    : tPage("purePosBadge")}
                                            </Badge>
                                        </div>
                                        <p className="text-[11px] text-slate-gray">
                                            {tPage("basicInventoryDesc")}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={featureInventory}
                                    onClick={() =>
                                        setFeatureInventory(!featureInventory)
                                    }
                                    className={cn(
                                        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                                        featureInventory
                                            ? "bg-emerald-600"
                                            : "bg-slate-300 dark:bg-slate-700",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                                            featureInventory
                                                ? "translate-x-4"
                                                : "translate-x-0",
                                        )}
                                    />
                                </button>
                            </div>

                            {/* Toggle 2: Central Warehouse & Transfers */}
                            <div className="flex items-start justify-between rounded-xl border border-hairline bg-background/50 p-3 transition-colors hover:bg-background sm:p-4">
                                <div className="flex items-start gap-3">
                                    <div className="p-2 rounded-lg bg-blue-500/10 text-blue-600 shrink-0 mt-0.5">
                                        <Warehouse className="size-4" />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[12px] font-normal sm:text-[13px] sm:font-medium text-foreground">
                                                {tPage("centralWarehouseTitle")}
                                            </span>
                                            <Badge
                                                variant={
                                                    featureCentralWarehouse
                                                        ? "success"
                                                        : "secondary"
                                                }
                                            >
                                                {featureCentralWarehouse
                                                    ? tPage("badgeActive")
                                                    : tPage("singleStoreBadge")}
                                            </Badge>
                                        </div>
                                        <p className="text-[11px] text-slate-gray">
                                            {tPage("centralWarehouseDesc")}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={featureCentralWarehouse}
                                    onClick={() =>
                                        setFeatureCentralWarehouse(
                                            !featureCentralWarehouse,
                                        )
                                    }
                                    className={cn(
                                        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                                        featureCentralWarehouse
                                            ? "bg-emerald-600"
                                            : "bg-slate-300 dark:bg-slate-700",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                                            featureCentralWarehouse
                                                ? "translate-x-4"
                                                : "translate-x-0",
                                        )}
                                    />
                                </button>
                            </div>

                            {/* Toggle 3: Telegram Cloud Backups */}
                            <div className="flex items-start justify-between rounded-xl border border-hairline bg-background/50 p-3 transition-colors hover:bg-background sm:p-4">
                                <div className="flex items-start gap-3">
                                    <div className="p-2 rounded-lg bg-sky-500/10 text-sky-600 shrink-0 mt-0.5">
                                        <Send className="size-4" />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[12px] font-normal sm:text-[13px] sm:font-medium text-foreground">
                                                {tPage("telegramBackupsTitle")}
                                            </span>
                                            <Badge
                                                variant={
                                                    featureTelegramBackup
                                                        ? "success"
                                                        : "secondary"
                                                }
                                            >
                                                {featureTelegramBackup
                                                    ? tPage("badgeActive")
                                                    : tPage("badgeDisabled")}
                                            </Badge>
                                        </div>
                                        <p className="text-[11px] text-slate-gray">
                                            {tPage("telegramBackupsDesc")}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={featureTelegramBackup}
                                    onClick={() =>
                                        setFeatureTelegramBackup(
                                            !featureTelegramBackup,
                                        )
                                    }
                                    className={cn(
                                        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                                        featureTelegramBackup
                                            ? "bg-emerald-600"
                                            : "bg-slate-300 dark:bg-slate-700",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                                            featureTelegramBackup
                                                ? "translate-x-4"
                                                : "translate-x-0",
                                        )}
                                    />
                                </button>
                            </div>

                            {/* Toggle 5: Outside Orders & Returnable Materials */}
                            <div className="flex items-start justify-between rounded-xl border border-hairline bg-background/50 p-3 transition-colors hover:bg-background sm:p-4 sm:col-span-2">
                                <div className="flex items-start gap-3">
                                    <div className="p-2 rounded-lg bg-amber-500/10 text-amber-600 shrink-0 mt-0.5">
                                        <Building2 className="size-4" />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[12px] font-normal sm:text-[13px] sm:font-medium text-foreground">
                                                {tPage("outsideOrdersTitle")}
                                            </span>
                                            <Badge
                                                variant={
                                                    featureOutsideOrders
                                                        ? "success"
                                                        : "secondary"
                                                }
                                            >
                                                {featureOutsideOrders
                                                    ? tPage("badgeActive")
                                                    : tPage("inHouseOnlyBadge")}
                                            </Badge>
                                        </div>
                                        <p className="text-[11px] text-slate-gray">
                                            {tPage("outsideOrdersDesc")}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={featureOutsideOrders}
                                    onClick={() =>
                                        setFeatureOutsideOrders(
                                            !featureOutsideOrders,
                                        )
                                    }
                                    className={cn(
                                        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                                        featureOutsideOrders
                                            ? "bg-emerald-600"
                                            : "bg-slate-300 dark:bg-slate-700",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                                            featureOutsideOrders
                                                ? "translate-x-4"
                                                : "translate-x-0",
                                        )}
                                    />
                                </button>
                            </div>

                            {/* Toggle 4: AI Voice Business Advisor */}
                            <div className="flex items-start justify-between rounded-xl border border-hairline bg-background/50 p-3 transition-colors hover:bg-background sm:p-4">
                                <div className="flex items-start gap-3">
                                    <div className="p-2 rounded-lg bg-purple-500/10 text-purple-600 shrink-0 mt-0.5">
                                        <Bot className="size-4" />
                                    </div>
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="text-[12px] font-normal sm:text-[13px] sm:font-medium text-foreground">
                                                {tPage("aiAdvisorTitle")}
                                            </span>
                                            <Badge
                                                variant={
                                                    featureAiAdvisor
                                                        ? "success"
                                                        : "secondary"
                                                }
                                            >
                                                {featureAiAdvisor
                                                    ? tPage("badgeActive")
                                                    : tPage("badgeDisabled")}
                                            </Badge>
                                        </div>
                                        <p className="text-[11px] text-slate-gray">
                                            {tPage("aiAdvisorDesc")}
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    role="switch"
                                    aria-checked={featureAiAdvisor}
                                    onClick={() =>
                                        setFeatureAiAdvisor(!featureAiAdvisor)
                                    }
                                    className={cn(
                                        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                                        featureAiAdvisor
                                            ? "bg-emerald-600"
                                            : "bg-slate-300 dark:bg-slate-700",
                                    )}
                                >
                                    <span
                                        className={cn(
                                            "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                                            featureAiAdvisor
                                                ? "translate-x-4"
                                                : "translate-x-0",
                                        )}
                                    />
                                </button>
                            </div>
                        </div>
                    </section>
                </div>
            )}

            {/* ===================== CONNECT TERMINALS TAB ===================== */}
            {activeTab === "terminals" && (
                <div className="mt-4">
                    <TerminalConnectSection />
                </div>
            )}

            {/* ===================== CLOUD SYNC TAB ===================== */}
            {activeTab === "sync" && (
                <div className="mt-4">
                    <CloudSyncSection />
                </div>
            )}

            {/* ===================== BACKUP TAB ===================== */}
            {activeTab === "backup" && (
                <div className="mt-4">
                    <OwnerBackupSection showHeader={false} />
                </div>
            )}
        </DashboardFrame>
    );
}
