"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";
import ManagerTablesBoard from "@/domains/floor/ui/ManagerTablesBoard";
import ManagerFloorConfig from "@/domains/floor/ui/ManagerFloorConfig";
import FloorKioskSettingsCard from "@/domains/floor/ui/FloorKioskSettingsCard";
import { cn } from "@/lib/utils";

export default function ManagerTablesPage() {
    const t = useTranslations("managerTables");
    const tHdr = useTranslations("pageHeaders");
    const [mode, setMode] = useState<"live" | "configure">("configure");

    return (
        <DashboardFrame>
            <PageHeader
                eyebrow={tHdr("houseEyebrow")}
                title={tHdr("managerTablesTitle")}
                description={tHdr("managerTablesDesc")}
            />

            <div className="mb-5">
                <FloorKioskSettingsCard />
            </div>

            <div className="mb-5 flex w-fit items-center gap-1 rounded-full border border-hairline bg-card p-1">
                <button
                    type="button"
                    onClick={() => setMode("configure")}
                    className={cn(
                        "rounded-full px-4 py-1.5 text-[13px] font-semibold",
                        mode === "configure"
                            ? "bg-foreground text-background"
                            : "text-slate-gray",
                    )}
                >
                    {t("configure")}
                </button>
                <button
                    type="button"
                    onClick={() => setMode("live")}
                    className={cn(
                        "rounded-full px-4 py-1.5 text-[13px] font-semibold",
                        mode === "live"
                            ? "bg-foreground text-background"
                            : "text-slate-gray",
                    )}
                >
                    {t("liveFloor")}
                </button>
            </div>

            {mode === "configure" ? (
                <ManagerFloorConfig />
            ) : (
                <ManagerTablesBoard />
            )}
        </DashboardFrame>
    );
}
