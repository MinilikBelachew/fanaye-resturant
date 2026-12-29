"use client";

import { Suspense, useState } from "react";
import { useTranslations } from "next-intl";
import dynamic from "next/dynamic";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import ChefReportBoard from "@/domains/fulfillment/ui/ChefReportBoard";
import { CashCustodyReport } from "./manager-reports/CashCustodyReport";
import { CashReport } from "./manager-reports/CashPaymentDetailsReport";
import {
    InventoryReport,
    StationsReport,
} from "./manager-reports/InventoryAndStationsReports";
import { ManagerReportsHeaderBar } from "./manager-reports/ManagerReportsHeaderBar";
import { useManagerReports } from "./manager-reports/useManagerReports";
import {
    CancelsReport,
    WaitersReport,
} from "./manager-reports/WaitersAndCancelsReports";

const FbReportView = dynamic(
    () => import("@/domains/reporting/ui/FbReportView"),
    {
        ssr: false,
        loading: () => (
            <div className="flex min-h-[30vh] items-center justify-center py-12">
                <RestorchLoader size="md" />
            </div>
        ),
    },
);

function ManagerReportsContent() {
    const r = useManagerReports();
    const tFb = useTranslations("fbReport");
    const [fbPdfModalOpen, setFbPdfModalOpen] = useState(false);

    const canExportFb =
        r.section === "fb" &&
        !r.activeLoading &&
        !r.activeError &&
        !!r.fbData?.data;

    return (
        <DashboardFrame>
            <ManagerReportsHeaderBar
                t={r.t}
                refreshLabel={r.tCommon("refresh")}
                report={r.report}
                periods={r.periods}
                period={r.period}
                fromDate={r.fromDate}
                toDate={r.toDate}
                isCustomRange={r.isCustomRange}
                rangeLabel={r.rangeLabel}
                datePickerOpen={r.datePickerOpen}
                setDatePickerOpen={r.setDatePickerOpen}
                activeFetching={r.activeFetching}
                onRefresh={r.handleRefresh}
                visibleSections={r.visibleSections}
                section={r.section}
                chefEnabled={r.chefEnabled}
                pendingButcheryCash={r.pendingButcheryCash}
                onUpdateUrl={r.updateUrl}
                onExportFbPdf={
                    canExportFb ? () => setFbPdfModalOpen(true) : undefined
                }
                fbExportLabel={tFb("exportBtn")}
            />

            {r.section === "chefs" ? (
                <ChefReportBoard />
            ) : r.activeLoading ? (
                <div className="flex items-center justify-center rounded-2xl border border-hairline bg-card py-14">
                    <RestorchLoader size="md" label={r.t("loading")} />
                </div>
            ) : null}

            {r.section !== "chefs" && r.activeError ? (
                <div className="rounded-2xl border border-destructive-border bg-destructive-soft px-4 py-8 text-center text-[13px] text-destructive">
                    {r.t("loadError")}
                </div>
            ) : null}

            {r.section !== "chefs" &&
            !r.activeLoading &&
            !r.activeError &&
            (r.section === "fb" ? !!r.fbData : !!r.report) ? (
                <div className="space-y-4 animate-in fade-in-0 duration-300">
                    <div className="flex items-center gap-1.5 px-0.5 text-[11px] font-normal text-slate-gray sm:gap-2 sm:text-[13px]">
                        <r.sectionMeta.icon className="size-3.5 shrink-0 text-brand sm:size-4" />
                        <span className="shrink-0 font-normal text-foreground sm:font-medium">
                            {r.t(`sections.${r.section}`)}
                        </span>
                        <span className="hidden opacity-40 sm:inline">·</span>
                        <span className="hidden truncate sm:inline">
                            {r.t(`sections.${r.section}Desc`)}
                        </span>
                        {r.isCustomRange && (
                            <>
                                <span className="opacity-40">·</span>
                                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand">
                                    {r.fromDate} → {r.toDate}
                                </span>
                            </>
                        )}
                    </div>

                    {r.section === "waiters" && r.report?.waiters ? (
                        <WaitersReport
                            data={r.report.waiters}
                            t={r.t}
                            basePath={r.basePath}
                        />
                    ) : null}
                    {r.section === "cancels" && r.report?.cancels ? (
                        <CancelsReport
                            data={r.report.cancels}
                            t={r.t}
                            basePath={r.basePath}
                        />
                    ) : null}
                    {r.section === "inventory" && r.report?.inventory ? (
                        <InventoryReport
                            data={r.report.inventory}
                            t={r.t}
                            period={r.isCustomRange ? undefined : r.period}
                            from={r.fromDate || undefined}
                            to={r.toDate || undefined}
                            basePath={r.basePath}
                        />
                    ) : null}
                    {r.section === "cash" && r.report?.cash ? (
                        <CashReport
                            data={r.report.cash}
                            period={r.isCustomRange ? undefined : r.period}
                            from={r.fromDate || undefined}
                            to={r.toDate || undefined}
                        />
                    ) : null}
                    {r.section === "custody" && r.report?.cash ? (
                        <CashCustodyReport
                            data={r.report.cash}
                            t={r.t}
                            from={r.report?.from}
                            to={r.report?.to}
                        />
                    ) : null}
                    {r.section === "stations" && r.report?.stations ? (
                        <StationsReport
                            data={r.report.stations}
                            t={r.t}
                            basePath={r.basePath}
                        />
                    ) : null}
                    {r.section === "fb" ? (
                        <FbReportView
                            data={r.fbData?.data}
                            isLoading={r.isFbLoading}
                            isError={r.isFbError}
                            onRetry={r.refetchFb}
                            pdfModalOpen={fbPdfModalOpen}
                            onClosePdfModal={() => setFbPdfModalOpen(false)}
                        />
                    ) : null}
                </div>
            ) : null}
        </DashboardFrame>
    );
}

export default function ManagerReportsView() {
    return (
        <Suspense
            fallback={
                <DashboardFrame>
                    <div className="flex items-center justify-center py-20 text-slate-gray">
                        <RestorchSpinner className="size-5 " />
                    </div>
                </DashboardFrame>
            }
        >
            <ManagerReportsContent />
        </Suspense>
    );
}
