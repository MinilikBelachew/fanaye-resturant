"use client";

import { ArrowLeft, ShieldAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import { RestorchLoader } from "@/components/common/RestorchLoader";
import { Button } from "@/components/ui/button";
import { useGetChefSettingsQuery } from "@/context/services/stationsApi";
import { Link } from "@/i18n/navigation";
import CreditApprovalsPanel from "@/domains/payments/ui/CreditApprovalsPanel";
import ManagerApprovalsPage from "../../manager/approvals/page";

export default function CashierApprovalsPage() {
    const t = useTranslations("managerApprovals");
    const { data, isLoading } = useGetChefSettingsQuery();

    if (isLoading) {
        return (
            <DashboardFrame>
                <div className="flex justify-center py-12">
                    <RestorchLoader size="md" label={t("loading")} />
                </div>
            </DashboardFrame>
        );
    }

    if (!data?.cashierMayDecideBillCancellations) {
        return (
            <DashboardFrame>
                <div className="space-y-4">
                    <CreditApprovalsPanel />
                    <div className="mx-auto max-w-lg py-8 text-center space-y-4">
                        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            <ShieldAlert className="size-6" />
                        </div>
                        <div className="space-y-1.5">
                            <h1 className="text-lg font-bold text-foreground">
                                {t("cashierDisabledTitle")}
                            </h1>
                            <p className="text-xs text-slate-gray leading-relaxed">
                                {t("cashierDisabledDesc")}
                            </p>
                        </div>
                        <Button
                            variant="outline"
                            size="sm"
                            className="rounded-full gap-1.5"
                            asChild
                        >
                            <Link href="/cashier/bills">
                                <ArrowLeft className="size-3.5" />
                                {t("backToBills")}
                            </Link>
                        </Button>
                    </div>
                </div>
            </DashboardFrame>
        );
    }

    return <ManagerApprovalsPage />;
}
