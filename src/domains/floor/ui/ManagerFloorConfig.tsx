"use client";

import { cn } from "@/lib/utils";
import { useFloorConfig } from "./floor-config/useFloorConfig";
import PlaceAndTableForms from "./floor-config/PlaceAndTableForms";
import FloorLocations from "./floor-config/FloorLocations";
import TableDialogs from "./floor-config/TableDialogs";

export default function ManagerFloorConfig() {
    const floor = useFloorConfig();
    const { t, isLoading, isError, totals } = floor;
    if (isLoading) {
        return (
            <div className="rounded-[16px] border border-hairline bg-card px-4 py-10 text-center text-[13px] text-slate-gray">
                {t("loadingLayout")}
            </div>
        );
    }
    if (isError) {
        return (
            <p className="rounded-[16px] border border-destructive-border bg-destructive-soft p-4 text-[13px] text-destructive">
                {t("loadLayoutError")}
            </p>
        );
    }

    return (
        <div className="space-y-5">
            <div className="grid gap-2.5 sm:grid-cols-3">
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wide text-slate-gray">
                        {t("places")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold">
                        {totals.places}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wide text-slate-gray">
                        {t("tables")}
                    </p>
                    <p className="mt-1 text-[22px] font-semibold text-brand">
                        {totals.tables}
                    </p>
                </div>
                <div className="rounded-[16px] border border-hairline bg-card px-4 py-3">
                    <p className="text-[11px] uppercase tracking-wide text-slate-gray">
                        {t("unassigned")}
                    </p>
                    <p
                        className={cn(
                            "mt-1 text-[22px] font-semibold",
                            totals.unassigned > 0
                                ? "text-amber-600"
                                : "text-emerald-600",
                        )}
                    >
                        {totals.unassigned}
                    </p>
                </div>
            </div>

            <PlaceAndTableForms floor={floor} />

            <FloorLocations floor={floor} />

            <TableDialogs floor={floor} />
        </div>
    );
}
