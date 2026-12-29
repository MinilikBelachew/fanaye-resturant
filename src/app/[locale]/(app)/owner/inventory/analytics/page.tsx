"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import InventoryAnalyticsBoard from "@/domains/inventory/ui/analytics/InventoryAnalyticsBoard";
import InventoryCentralAnalyticsBoard from "@/domains/inventory/ui/analytics/InventoryCentralAnalyticsBoard";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Building2, Store } from "lucide-react";
import { cn } from "@/lib/utils";

function OwnerInventoryAnalyticsContent() {
    const t = useTranslations("inventory");
    const searchParams = useSearchParams();
    const router = useRouter();
    const pathname = usePathname();

    const viewParam = searchParams.get("view");
    const tabParam = searchParams.get("tab");
    const view: "central" | "branch" =
        viewParam === "branch" ||
        (viewParam !== "central" &&
            (tabParam === "items" ||
                tabParam === "menu" ||
                tabParam === "sheet"))
            ? "branch"
            : "central";

    const switchView = (next: "central" | "branch") => {
        const params = new URLSearchParams(searchParams.toString());
        params.set("view", next);
        if (next === "central") {
            params.delete("tab");
        }
        const qs = params.toString();
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    };

    return (
        <DashboardFrame>
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4">
                <PageHeader
                    title={
                        view === "central"
                            ? t("centralTitle")
                            : t("analyticsTitle")
                    }
                    compact
                />
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-surface-ivory border border-hairline text-xs font-medium">
                    <button
                        type="button"
                        onClick={() => switchView("central")}
                        className={cn(
                            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all",
                            view === "central"
                                ? "bg-white text-foreground shadow-sm font-semibold dark:bg-card"
                                : "text-slate-gray hover:text-foreground",
                        )}
                    >
                        <Building2 className="size-3.5 text-brand" />
                        <span>{t("centralTitle")}</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => switchView("branch")}
                        className={cn(
                            "flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg transition-all",
                            view === "branch"
                                ? "bg-white text-foreground shadow-sm font-semibold dark:bg-card"
                                : "text-slate-gray hover:text-foreground",
                        )}
                    >
                        <Store className="size-3.5 text-brand" />
                        <span>{t("analyticsTitle")}</span>
                    </button>
                </div>
            </div>

            {view === "central" ? (
                <InventoryCentralAnalyticsBoard />
            ) : (
                <InventoryAnalyticsBoard />
            )}
        </DashboardFrame>
    );
}

export default function OwnerInventoryAnalyticsPage() {
    return (
        <Suspense
            fallback={
                <DashboardFrame>
                    <div className="flex min-h-[240px] items-center justify-center">
                        <RestorchSpinner />
                    </div>
                </DashboardFrame>
            }
        >
            <OwnerInventoryAnalyticsContent />
        </Suspense>
    );
}
