"use client";

import dynamic from "next/dynamic";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import { Link } from "@/i18n/navigation";
import { TenantDeleteModal } from "./tenant-detail/TenantDeleteModal";
import { TenantDetailFeatureToggles } from "./tenant-detail/TenantDetailFeatureToggles";
import {
    TenantDetailBranchesSection,
    TenantDetailHeaderAndTabs,
} from "./tenant-detail/TenantDetailHeaderAndBranches";
import { TenantDetailSpecAndLicense } from "./tenant-detail/TenantDetailSpecAndLicense";
import { useTenantDetailController } from "./tenant-detail/useTenantDetailController";

const EditTenantSheet = dynamic(() => import("./EditTenantSheet"), {
    ssr: false,
});
const AddBranchSheet = dynamic(() => import("./AddBranchSheet"), {
    ssr: false,
});
const TenantActivityBoard = dynamic(() => import("./TenantActivityBoard"), {
    ssr: false,
});

interface TenantDetailViewProps {
    tenantId: string;
}

export default function TenantDetailView({ tenantId }: TenantDetailViewProps) {
    const d = useTenantDetailController(tenantId);
    const { t, tenant } = d;

    if (d.isLoading) {
        return (
            <DashboardFrame>
                <div className="flex min-h-[400px] items-center justify-center">
                    <RestorchLoader size="lg" label={t("detail.loading")} />
                </div>
            </DashboardFrame>
        );
    }

    if (d.error || !tenant) {
        return (
            <DashboardFrame>
                <Link
                    href="/super-admin/tenants"
                    className="text-[13px] font-medium text-slate-gray hover:text-foreground"
                >
                    {t("detail.backToTenants")}
                </Link>
                <div className="mt-8 rounded-2xl border border-destructive-border bg-destructive-soft p-8 text-center">
                    <h2 className="text-[16px] font-semibold text-destructive">
                        {t("detail.notFoundTitle")}
                    </h2>
                    <p className="mt-2 text-[13px] text-slate-gray">
                        {t("detail.notFoundBody", { tenantId })}
                    </p>
                    <div className="mt-4">
                        <Link
                            href="/super-admin/tenants"
                            className="inline-flex rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background"
                        >
                            {t("detail.returnToFleetTable")}
                        </Link>
                    </div>
                </div>
            </DashboardFrame>
        );
    }

    return (
        <DashboardFrame>
            <Link
                href="/super-admin/tenants"
                className="text-[13px] font-medium text-slate-gray hover:text-foreground"
            >
                {t("detail.backToTenantsFleet")}
            </Link>

            <TenantDetailHeaderAndTabs d={d} tenant={tenant} />

            {d.activeTab === "activity" ? (
                <div className="mt-5">
                    <TenantActivityBoard fixedTenantId={tenant.id} />
                </div>
            ) : (
                <>
                    <TenantDetailBranchesSection d={d} tenant={tenant} />
                    <TenantDetailFeatureToggles d={d} tenant={tenant} />
                    <TenantDetailSpecAndLicense d={d} tenant={tenant} />
                </>
            )}

            {d.addBranchOpen ? (
                <AddBranchSheet
                    open={d.addBranchOpen}
                    tenantId={tenantId}
                    onClose={() => {
                        d.setAddBranchOpen(false);
                        void d.refetch();
                        void d.refetchBranches();
                    }}
                />
            ) : null}
            {d.editOpen ? (
                <EditTenantSheet
                    open={d.editOpen}
                    tenant={tenant}
                    onClose={() => d.setEditOpen(false)}
                    onSuccess={() => {
                        void d.refetch();
                    }}
                />
            ) : null}

            {d.deleteOpen ? <TenantDeleteModal d={d} tenant={tenant} /> : null}
        </DashboardFrame>
    );
}
