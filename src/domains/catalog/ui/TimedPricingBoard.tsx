"use client";

import { useCallback, useMemo, useState } from "react";
import { Pause, Pencil, Play, Plus, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { useConfirmModal } from "@/components/custom/molecules/ConfirmModal";
import {
    useEndMenuPriceRuleMutation,
    useMenuPriceRulePreviewQuery,
    useMenuPriceRulesQuery,
    useUpdateMenuPriceRuleMutation,
} from "@/context/services/menuApi";
import type {
    MenuPriceAdjustmentKind,
    MenuPriceRule,
} from "@/domains/catalog/domain/menuApi";
import TimedPricingRuleSheet from "@/domains/catalog/ui/TimedPricingRuleSheet";
import PageHeader from "@/components/custom/organisms/PageHeader";
import DataTable, {
    type DataTableColumn,
} from "@/components/custom/organisms/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { usePathname, useRouter } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";

const DAY_OPTIONS: ReadonlyArray<{ value: number; label: string }> = [
    { value: 1, label: "Mon" },
    { value: 2, label: "Tue" },
    { value: 3, label: "Wed" },
    { value: 4, label: "Thu" },
    { value: 5, label: "Fri" },
    { value: 6, label: "Sat" },
    { value: 7, label: "Sun" },
];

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

function isPercentAdjustment(kind: MenuPriceAdjustmentKind): boolean {
    return kind === "PERCENT_OFF" || kind === "PERCENT_ON";
}

function listBase(pathname: string) {
    return pathname.includes("/owner/")
        ? "/owner/menu/timed-pricing"
        : "/manager/menu/timed-pricing";
}

export default function TimedPricingBoard() {
    const t = useTranslations("managerTimedPricing");
    const pathname = usePathname();
    const router = useRouter();
    const { data, isLoading, isError } = useMenuPriceRulesQuery();
    const { data: preview } = useMenuPriceRulePreviewQuery();
    const [updateRule, { isLoading: updating }] =
        useUpdateMenuPriceRuleMutation();
    const [endRule, { isLoading: ending }] = useEndMenuPriceRuleMutation();
    const { confirm: askConfirm, dialog: confirmDialog } = useConfirmModal();
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<MenuPriceRule | null>(null);

    const rows = data?.data ?? [];
    const base = listBase(pathname);

    const onDelete = useCallback(
        async (row: MenuPriceRule) => {
            const ok = await askConfirm({
                title: t("deleteTitle"),
                body: t("deleteBody"),
                confirmLabel: t("delete"),
                cancelLabel: t("cancel"),
                danger: true,
            });
            if (!ok) return;
            try {
                await endRule({ id: row.id }).unwrap();
                toast.success(t("toastEnded"));
            } catch (err) {
                toast.fromUnknown(err, t("toastError"));
            }
        },
        [askConfirm, endRule, t],
    );

    const columns: DataTableColumn<MenuPriceRule>[] = useMemo(
        () => [
            {
                id: "name",
                header: t("colName"),
                cell: row => (
                    <div>
                        <p className="font-medium">{row.name}</p>
                        <p className="text-[12px] text-slate-gray">
                            {t(ADJUSTMENT_LABEL_KEY[row.adjustmentKind])}{" "}
                            {row.targets.some(
                                target => target.fixedPrice != null,
                            ) ? (
                                t("perItem")
                            ) : (
                                <>
                                    {row.adjustmentValue}
                                    {isPercentAdjustment(row.adjustmentKind)
                                        ? "%"
                                        : " ETB"}
                                </>
                            )}
                        </p>
                    </div>
                ),
            },
            {
                id: "schedule",
                header: t("colSchedule"),
                cell: row =>
                    row.scheduleKind === "ONE_OFF" ? (
                        <span className="text-[13px]">
                            {row.startsAt
                                ? new Date(row.startsAt).toLocaleString()
                                : "—"}{" "}
                            →{" "}
                            {row.endsAt
                                ? new Date(row.endsAt).toLocaleString()
                                : "—"}
                        </span>
                    ) : (
                        <span className="text-[13px]">
                            {(row.daysOfWeek ?? [])
                                .map(
                                    d =>
                                        DAY_OPTIONS.find(o => o.value === d)
                                            ?.label ?? d,
                                )
                                .join(" ")}{" "}
                            {row.startLocalTime}–{row.endLocalTime}
                        </span>
                    ),
            },
            {
                id: "scope",
                header: t("colScope"),
                cell: row =>
                    row.scopeKind === "ALL_ITEMS"
                        ? t("scopeAll")
                        : row.scopeKind === "CATEGORIES"
                          ? t("scopeCategories", {
                                count: row.targets.length,
                            })
                          : t("scopeItems", { count: row.targets.length }),
            },
            {
                id: "status",
                header: t("colStatus"),
                cell: row => (
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge
                            variant={
                                row.status === "ACTIVE"
                                    ? "success"
                                    : "secondary"
                            }
                        >
                            {row.status}
                        </Badge>
                        {row.isActiveNow ? (
                            <Badge variant="success">{t("liveNow")}</Badge>
                        ) : null}
                    </div>
                ),
            },
            {
                id: "actions",
                header: "",
                hideOnMobileCard: true,
                cell: row => (
                    <div
                        className="flex flex-wrap gap-2"
                        onClick={e => e.stopPropagation()}
                    >
                        {row.status === "ACTIVE" ? (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={updating}
                                onClick={() =>
                                    void updateRule({
                                        id: row.id,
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
                        ) : row.status === "PAUSED" ||
                          row.status === "DRAFT" ? (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={updating}
                                onClick={() =>
                                    void updateRule({
                                        id: row.id,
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
                        {row.status !== "ENDED" ? (
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setEditing(row)}
                            >
                                <Pencil className="size-3.5" />
                                {t("edit")}
                            </Button>
                        ) : null}
                        <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            disabled={ending || row.status === "ENDED"}
                            onClick={() => void onDelete(row)}
                        >
                            <Trash2 className="size-3.5" />
                            {t("delete")}
                        </Button>
                    </div>
                ),
            },
        ],
        [ending, onDelete, t, updateRule, updating],
    );

    if (isError) {
        return (
            <p className="rounded-[12px] border border-destructive-border bg-destructive-soft px-4 py-3 text-[13px] text-destructive">
                {t("loadError")}
            </p>
        );
    }

    return (
        <div className="space-y-4">
            {confirmDialog}
            <PageHeader
                eyebrow={t("eyebrow")}
                title={t("title")}
                description={t("description")}
                action={
                    <Button type="button" onClick={() => setOpen(true)}>
                        <Plus className="size-4" />
                        {t("create")}
                    </Button>
                }
            />

            <DataTable
                columns={columns}
                data={rows}
                rowKey={row => row.id}
                empty={isLoading ? t("loading") : t("empty")}
                searchPlaceholder={t("searchPlaceholder")}
                searchText={row => row.name}
                showColumnToggle={false}
                onRowClick={row => router.push(`${base}/${row.id}`)}
            />

            {(preview?.items ?? []).some(i => i.ruleId) ? (
                <div className="rounded-[16px] border border-hairline bg-card p-4">
                    <h2 className="text-[15px] font-semibold">
                        {t("previewTitle")}
                    </h2>
                    <p className="mt-1 text-[12px] text-slate-gray">
                        {t("previewHint")}
                    </p>
                    <ul className="mt-3 divide-y divide-hairline">
                        {(preview?.items ?? [])
                            .filter(i => i.ruleId)
                            .slice(0, 12)
                            .map(item => (
                                <li
                                    key={item.id}
                                    className="flex items-center justify-between gap-3 py-2 text-[13px]"
                                >
                                    <span className="min-w-0 truncate">
                                        {item.name}
                                        <span className="ml-2 text-slate-gray">
                                            {item.ruleName}
                                        </span>
                                    </span>
                                    <span className="shrink-0 tabular-nums">
                                        <span className="text-slate-gray line-through">
                                            {formatEtb(Number(item.basePrice))}
                                        </span>{" "}
                                        {formatEtb(Number(item.adjustedPrice))}
                                    </span>
                                </li>
                            ))}
                    </ul>
                </div>
            ) : null}

            <TimedPricingRuleSheet
                open={open || Boolean(editing)}
                rule={editing}
                timeZone={preview?.timeZone}
                onClose={() => {
                    setOpen(false);
                    setEditing(null);
                }}
            />
        </div>
    );
}
