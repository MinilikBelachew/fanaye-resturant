"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, Pause, Pencil, Play, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useConfirmModal } from "@/components/custom/molecules/ConfirmModal";
import PageHeader from "@/components/custom/organisms/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    useAdminMenuItemsQuery,
    useAdminMenuMetaQuery,
    useEndMenuPriceRuleMutation,
    useMenuPriceRuleQuery,
    useUpdateMenuPriceRuleMutation,
} from "@/context/services/menuApi";
import TimedPricingRuleSheet from "@/domains/catalog/ui/TimedPricingRuleSheet";
import type { MenuPriceAdjustmentKind } from "@/domains/catalog/domain/timedPricing";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { toast } from "@/lib/toast";

const DAY_LABEL: Record<number, string> = {
    1: "Mon",
    2: "Tue",
    3: "Wed",
    4: "Thu",
    5: "Fri",
    6: "Sat",
    7: "Sun",
};

const ADJUSTMENT_LABEL_KEY: Record<
    MenuPriceAdjustmentKind,
    | "adjPercentOff"
    | "adjPercentOn"
    | "adjAmountOff"
    | "adjAmountOn"
    | "adjFixed"
> = {
    PERCENT_OFF: "adjPercentOff",
    PERCENT_ON: "adjPercentOn",
    AMOUNT_OFF: "adjAmountOff",
    AMOUNT_ON: "adjAmountOn",
    FIXED_PRICE: "adjFixed",
};

function isPercent(kind: MenuPriceAdjustmentKind) {
    return kind === "PERCENT_OFF" || kind === "PERCENT_ON";
}

function listPath(pathname: string) {
    return pathname.includes("/owner/")
        ? "/owner/menu/timed-pricing"
        : "/manager/menu/timed-pricing";
}

export default function TimedPricingDetail({ ruleId }: { ruleId: string }) {
    const t = useTranslations("managerTimedPricing");
    const pathname = usePathname();
    const router = useRouter();
    const backHref = listPath(pathname);
    const { confirm: askConfirm, dialog: confirmDialog } = useConfirmModal();
    const { data, isLoading, isError } = useMenuPriceRuleQuery(ruleId, {
        skip: !ruleId,
    });
    const { data: meta } = useAdminMenuMetaQuery();
    const { data: itemsRes } = useAdminMenuItemsQuery();
    const [updateRule, { isLoading: updating }] =
        useUpdateMenuPriceRuleMutation();
    const [endRule, { isLoading: ending }] = useEndMenuPriceRuleMutation();
    const [editOpen, setEditOpen] = useState(false);

    const rule = data?.data;
    const categories = useMemo(
        () => meta?.data.categories ?? [],
        [meta?.data.categories],
    );
    const items = useMemo(() => itemsRes?.data ?? [], [itemsRes?.data]);

    const targetNames = useMemo(() => {
        if (!rule) return [];
        if (rule.scopeKind === "ALL_ITEMS") return [t("scopeAll")];
        if (rule.scopeKind === "CATEGORIES") {
            const ids = new Set(
                rule.targets
                    .map(row => row.menuCategoryId)
                    .filter((id): id is string => Boolean(id)),
            );
            return categories.filter(c => ids.has(c.id)).map(c => c.name);
        }
        const ids = new Set(
            rule.targets
                .map(row => row.menuItemId)
                .filter((id): id is string => Boolean(id)),
        );
        return items.filter(i => ids.has(i.id)).map(i => i.name);
    }, [categories, items, rule, t]);

    async function onDelete() {
        const ok = await askConfirm({
            title: t("deleteTitle"),
            body: t("deleteBody"),
            confirmLabel: t("delete"),
            cancelLabel: t("cancel"),
            danger: true,
        });
        if (!ok) return;
        try {
            await endRule({ id: ruleId }).unwrap();
            toast.success(t("toastEnded"));
            router.push(backHref);
        } catch (err) {
            toast.fromUnknown(err, t("toastError"));
        }
    }

    if (isLoading) {
        return <p className="text-[13px] text-slate-gray">{t("loading")}</p>;
    }
    if (isError || !rule) {
        return (
            <div className="space-y-3">
                <p className="rounded-[12px] border border-destructive-border bg-destructive-soft px-4 py-3 text-[13px] text-destructive">
                    {t("detailLoadError")}
                </p>
                <Link
                    href={backHref}
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-primary"
                >
                    <ArrowLeft className="size-3.5" />
                    {t("backToList")}
                </Link>
            </div>
        );
    }

    const schedule =
        rule.scheduleKind === "ONE_OFF"
            ? `${rule.startsAt ? new Date(rule.startsAt).toLocaleString() : "—"} → ${rule.endsAt ? new Date(rule.endsAt).toLocaleString() : "—"}`
            : `${(rule.daysOfWeek ?? [])
                  .map(d => DAY_LABEL[d] ?? d)
                  .join(
                      " ",
                  )} ${rule.startLocalTime ?? ""}–${rule.endLocalTime ?? ""}`;

    return (
        <div className="space-y-4">
            {confirmDialog}
            <Link
                href={backHref}
                className="inline-flex items-center gap-1 text-[13px] font-medium text-slate-gray hover:text-foreground"
            >
                <ArrowLeft className="size-3.5" />
                {t("backToList")}
            </Link>
            <PageHeader
                eyebrow={t("eyebrow")}
                title={rule.name}
                description={t("detailDescription")}
                action={
                    <div className="flex flex-wrap gap-2">
                        {rule.status === "ACTIVE" ? (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={updating}
                                onClick={() =>
                                    void updateRule({
                                        id: rule.id,
                                        body: { status: "PAUSED" },
                                    })
                                        .unwrap()
                                        .then(() =>
                                            toast.success(t("toastPaused")),
                                        )
                                        .catch(err =>
                                            toast.fromUnknown(
                                                err,
                                                t("toastError"),
                                            ),
                                        )
                                }
                            >
                                <Pause className="size-3.5" />
                                {t("pause")}
                            </Button>
                        ) : rule.status !== "ENDED" ? (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={updating}
                                onClick={() =>
                                    void updateRule({
                                        id: rule.id,
                                        body: { status: "ACTIVE" },
                                    })
                                        .unwrap()
                                        .then(() =>
                                            toast.success(t("toastActivated")),
                                        )
                                        .catch(err =>
                                            toast.fromUnknown(
                                                err,
                                                t("toastError"),
                                            ),
                                        )
                                }
                            >
                                <Play className="size-3.5" />
                                {t("activate")}
                            </Button>
                        ) : null}
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => setEditOpen(true)}
                            disabled={rule.status === "ENDED"}
                        >
                            <Pencil className="size-3.5" />
                            {t("edit")}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="border-destructive/40 text-destructive hover:bg-destructive/10"
                            disabled={ending || rule.status === "ENDED"}
                            onClick={() => void onDelete()}
                        >
                            <Trash2 className="size-3.5" />
                            {t("delete")}
                        </Button>
                    </div>
                }
            />

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-hairline bg-card p-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                        {t("colStatus")}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                        <Badge
                            variant={
                                rule.status === "ACTIVE"
                                    ? "success"
                                    : "secondary"
                            }
                        >
                            {rule.status}
                        </Badge>
                        {rule.isActiveNow ? (
                            <Badge variant="success">{t("liveNow")}</Badge>
                        ) : null}
                    </div>
                </div>
                <div className="rounded-2xl border border-hairline bg-card p-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                        {t("fieldAdjustment")}
                    </p>
                    <p className="mt-2 text-[15px] font-semibold">
                        {t(ADJUSTMENT_LABEL_KEY[rule.adjustmentKind])}{" "}
                        {rule.targets.some(
                            target => target.fixedPrice != null,
                        ) ? (
                            t("perItem")
                        ) : (
                            <>
                                {rule.adjustmentValue}
                                {isPercent(rule.adjustmentKind) ? "%" : " ETB"}
                            </>
                        )}
                    </p>
                </div>
                <div className="rounded-2xl border border-hairline bg-card p-4 sm:col-span-2">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-slate-gray">
                        {t("colSchedule")}
                    </p>
                    <p className="mt-2 text-[14px] font-medium">{schedule}</p>
                    <p className="mt-1 text-[12px] text-slate-gray">
                        {rule.scheduleKind === "RECURRING"
                            ? t("recurring")
                            : t("oneOff")}
                    </p>
                </div>
            </div>

            <div className="rounded-2xl border border-hairline bg-card p-4">
                <h2 className="text-[15px] font-semibold">{t("colScope")}</h2>
                <p className="mt-1 text-[13px] text-slate-gray">
                    {rule.scopeKind === "ALL_ITEMS"
                        ? t("scopeAll")
                        : rule.scopeKind === "CATEGORIES"
                          ? t("scopeCategories", {
                                count: targetNames.length,
                            })
                          : t("scopeItems", { count: targetNames.length })}
                </p>
                {rule.scopeKind !== "ALL_ITEMS" ? (
                    <ul className="mt-3 divide-y divide-hairline">
                        {targetNames.length === 0 ? (
                            <li className="py-2 text-[13px] text-slate-gray">
                                {t("noTargets")}
                            </li>
                        ) : (
                            targetNames.map(name => (
                                <li
                                    key={name}
                                    className="py-2 text-[13px] font-medium"
                                >
                                    {name}
                                </li>
                            ))
                        )}
                    </ul>
                ) : null}
            </div>

            <TimedPricingRuleSheet
                open={editOpen}
                rule={rule}
                onClose={() => setEditOpen(false)}
            />
        </div>
    );
}
