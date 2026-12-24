"use client";

import type { ComponentType } from "react";
import { Bot, Building2, Package, Send, Warehouse } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
    FeatureFlagKey,
    useTenantDetailController,
} from "./useTenantDetailController";

type TenantDetailState = ReturnType<typeof useTenantDetailController>;
type TenantItem = NonNullable<TenantDetailState["tenant"]>;

interface FeatureToggleSpec {
    key: FeatureFlagKey;
    title: string;
    description: string;
    onLabel: string;
    offLabel: string;
    onToast: string;
    offToast: string;
    icon: ComponentType<{ className?: string }>;
    iconTint: string;
    fullSpan?: boolean;
}

const FEATURE_TOGGLES: FeatureToggleSpec[] = [
    {
        key: "featureInventory",
        title: "Basic Inventory Tracking",
        description:
            "Track ingredients, stock counts & waste logs inside this restaurant. When OFF, runs pure POS.",
        onLabel: "Enabled",
        offLabel: "Pure POS",
        onToast: "Basic Inventory Enabled",
        offToast: "Switched to Pure POS (No Inventory)",
        icon: Package,
        iconTint: "bg-emerald-500/10 text-emerald-600",
    },
    {
        key: "featureCentralWarehouse",
        title: "Central Warehouse & Transfers",
        description:
            "Multi-branch inventory network, central prep & inter-branch supply requests.",
        onLabel: "Enabled",
        offLabel: "Single Store",
        onToast: "Central Warehouse Enabled",
        offToast: "Switched to Standalone Store",
        icon: Warehouse,
        iconTint: "bg-blue-500/10 text-blue-600",
    },
    {
        key: "featureTelegramBackup",
        title: "Automated Telegram Backups",
        description:
            "Automatic midnight .sql.gz exports delivered to the owner's Telegram bot.",
        onLabel: "Enabled",
        offLabel: "Disabled",
        onToast: "Telegram Auto-Backups Enabled",
        offToast: "Telegram Auto-Backups Disabled",
        icon: Send,
        iconTint: "bg-sky-500/10 text-sky-600",
    },
    {
        key: "featureOutsideOrders",
        title: "Outside Orders & Returnable Materials Tracking",
        description:
            "Enables orders for neighboring offices/buildings in Waiter & Manager, and unlocks the Kitchen/Bar Returnable Materials tableware audit log.",
        onLabel: "Enabled",
        offLabel: "In-House Only",
        onToast: "Outside Orders & Tableware Tracking Enabled",
        offToast: "Outside Orders Disabled (In-House Only)",
        icon: Building2,
        iconTint: "bg-amber-500/10 text-amber-600",
        fullSpan: true,
    },
    {
        key: "featureAiAdvisor",
        title: "AI Voice Business Advisor",
        description:
            "Voice-powered speech assistant with instant business intelligence analytics.",
        onLabel: "Enabled",
        offLabel: "Disabled",
        onToast: "AI Voice Advisor Enabled",
        offToast: "AI Voice Advisor Disabled",
        icon: Bot,
        iconTint: "bg-purple-500/10 text-purple-600",
    },
];

export function TenantDetailFeatureToggles({
    d,
    tenant,
}: {
    d: TenantDetailState;
    tenant: TenantItem;
}) {
    return (
        <section className="mt-6 overflow-hidden rounded-2xl border border-hairline bg-card">
            <div className="border-b border-hairline px-4 py-3 flex items-center justify-between">
                <div>
                    <h2 className="text-[14px] font-semibold text-foreground">
                        Subscription Features & Add-Ons
                    </h2>
                    <p className="text-[12px] text-slate-gray">
                        Master switch controls for this restaurant&apos;s
                        subscribed SaaS modules.
                    </p>
                </div>
                {d.isUpdatingFeatures && (
                    <div className="flex items-center gap-1.5 text-xs text-primary font-medium">
                        <RestorchSpinner className="size-3.5 " />
                        <span>Updating...</span>
                    </div>
                )}
            </div>

            <div className="grid gap-3 p-4 sm:grid-cols-2">
                {FEATURE_TOGGLES.map(spec => {
                    const Icon = spec.icon;
                    const rawVal = tenant[spec.key];
                    const enabled = rawVal !== false;

                    return (
                        <div
                            key={spec.key}
                            className={cn(
                                "flex items-start justify-between rounded-xl border border-hairline p-3.5 bg-background/50 hover:bg-background transition-colors",
                                spec.fullSpan && "sm:col-span-2",
                            )}
                        >
                            <div className="flex items-start gap-3">
                                <div
                                    className={cn(
                                        "p-2 rounded-lg shrink-0 mt-0.5",
                                        spec.iconTint,
                                    )}
                                >
                                    <Icon className="size-4" />
                                </div>
                                <div className="space-y-0.5">
                                    <div className="flex items-center gap-2">
                                        <span className="text-[13px] font-semibold text-foreground">
                                            {spec.title}
                                        </span>
                                        <Badge
                                            variant={
                                                enabled
                                                    ? "success"
                                                    : "secondary"
                                            }
                                        >
                                            {enabled
                                                ? spec.onLabel
                                                : spec.offLabel}
                                        </Badge>
                                    </div>
                                    <p className="text-[11px] text-slate-gray">
                                        {spec.description}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                role="switch"
                                aria-checked={enabled}
                                disabled={d.isUpdatingFeatures}
                                onClick={() =>
                                    void d.handleToggleFeature(
                                        spec.key,
                                        rawVal,
                                        spec.onToast,
                                        spec.offToast,
                                    )
                                }
                                className={cn(
                                    "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                                    enabled
                                        ? "bg-emerald-600"
                                        : "bg-slate-300 dark:bg-slate-700",
                                )}
                            >
                                <span
                                    className={cn(
                                        "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out",
                                        enabled
                                            ? "translate-x-4"
                                            : "translate-x-0",
                                    )}
                                />
                            </button>
                        </div>
                    );
                })}
            </div>
        </section>
    );
}
