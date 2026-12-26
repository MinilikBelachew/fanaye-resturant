"use client";

import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import PageHeader from "@/components/custom/organisms/PageHeader";

type FinancePlaceholderProps = {
    title: string;
    description: string;
    hint?: string;
};

export default function FinancePlaceholder({
    title,
    description,
    hint,
}: FinancePlaceholderProps) {
    const t = useTranslations("financeExtra.placeholder");
    return (
        <DashboardFrame>
            <PageHeader
                compact
                eyebrow={t("eyebrow")}
                title={title}
                description={description}
            />
            <div className="rounded-2xl border border-dashed border-hairline bg-card px-6 py-12 text-center">
                <p className="text-[14px] font-medium text-foreground">
                    {t("comingNext")}
                </p>
                <p className="mx-auto mt-2 max-w-md text-[13px] text-muted-foreground">
                    {hint ?? t("body")}
                </p>
            </div>
        </DashboardFrame>
    );
}
