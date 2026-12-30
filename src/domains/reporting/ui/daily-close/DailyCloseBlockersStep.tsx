"use client";

import { AlertTriangle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import type { DailyCloseBlocker } from "@/domains/reporting/domain/dailyCloseApi";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { localizeApiError } from "@/lib/localizeApiError";
import { blockerPrimary, blockerTitle } from "./dailyCloseHelpers";
import { FlowStep } from "./FlowStepCard";

type DailyCloseBlockersStepProps = {
    isCashier: boolean;
    stepState: "done" | "action";
    displayBlockers: DailyCloseBlocker[];
    inventoryWarnings?: DailyCloseBlocker[];
    tableBlockers: DailyCloseBlocker[];
    kitchenBlockers: DailyCloseBlocker[];
    otherBlockers: DailyCloseBlocker[];
    actingEntityId: string | null;
    isForcingEntity: boolean;
    bulkActing: "tables" | "kitchen" | null;
    onRequestForceBulk: (kind: "tables" | "kitchen") => void;
    onForceResolve: (blocker: DailyCloseBlocker) => void;
};

export function DailyCloseBlockersStep({
    isCashier,
    stepState,
    displayBlockers,
    inventoryWarnings = [],
    tableBlockers,
    kitchenBlockers,
    otherBlockers,
    actingEntityId,
    isForcingEntity,
    bulkActing,
    onRequestForceBulk,
    onForceResolve,
}: DailyCloseBlockersStepProps) {
    const t = useTranslations("managerDailyClose");

    return (
        <FlowStep
            step={isCashier ? 2 : 4}
            title={t("flowStep4")}
            hint={t("flowStep4Hint")}
            state={stepState}
            stateLabel={
                stepState === "done" ? t("flowDone") : t("flowNeedsAction")
            }
        >
            {displayBlockers.length > 0 ? (
                <div className="space-y-3">
                    <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                        {(
                            [
                                {
                                    key: "tables",
                                    title: t("leftoverTables"),
                                    items: tableBlockers,
                                    accent: "border-sky-500/25 bg-sky-500/5",
                                    empty: t("leftoverTablesEmpty"),
                                },
                                {
                                    key: "kitchen",
                                    title: t("leftoverKitchen"),
                                    items: kitchenBlockers,
                                    accent: "border-orange-500/25 bg-orange-500/5",
                                    empty: t("leftoverKitchenEmpty"),
                                },
                            ] as const
                        ).map(col => (
                            <div
                                key={col.key}
                                className={cn(
                                    "overflow-hidden rounded-xl border",
                                    col.accent,
                                )}
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline/80 px-3 py-2">
                                    <div className="flex min-w-0 items-center gap-2">
                                        <p className="text-[12px] font-semibold text-foreground">
                                            {col.title}
                                        </p>
                                        <Badge
                                            variant={
                                                col.items.length > 0
                                                    ? "warning"
                                                    : "outline"
                                            }
                                        >
                                            {col.items.length}
                                        </Badge>
                                    </div>
                                    {col.items.length > 0 && !isCashier ? (
                                        <button
                                            type="button"
                                            disabled={Boolean(bulkActing)}
                                            onClick={() =>
                                                onRequestForceBulk(
                                                    col.key === "tables"
                                                        ? "tables"
                                                        : "kitchen",
                                                )
                                            }
                                            className={cn(
                                                "h-8 shrink-0 rounded-full px-3 text-[11px] font-semibold shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                                                col.key === "kitchen"
                                                    ? "bg-destructive text-white hover:bg-destructive/90"
                                                    : "bg-foreground text-background hover:bg-foreground/90",
                                            )}
                                        >
                                            {bulkActing ===
                                            (col.key === "tables"
                                                ? "tables"
                                                : "kitchen")
                                                ? t("forceActing")
                                                : col.key === "kitchen"
                                                  ? t("bulkCancelAll")
                                                  : t("bulkCloseAll")}
                                        </button>
                                    ) : null}
                                </div>
                                {col.items.length > 0 ? (
                                    <ul className="max-h-[22rem] divide-y divide-hairline overflow-y-auto">
                                        {col.items.map(blocker => {
                                            const isKitchen =
                                                blocker.code ===
                                                "OPEN_KITCHEN_TICKET";
                                            const primary = blockerPrimary(
                                                blocker.message,
                                            );
                                            const canForce =
                                                !isCashier &&
                                                Boolean(blocker.entityId) &&
                                                blocker.expectedVersion != null;
                                            const isActing =
                                                actingEntityId ===
                                                    blocker.entityId &&
                                                isForcingEntity;
                                            return (
                                                <li
                                                    key={`${blocker.code}-${blocker.entityId ?? blocker.message}`}
                                                    className="flex items-center gap-2 bg-card/80 px-3 py-2"
                                                >
                                                    <div className="min-w-0 flex-1">
                                                        <p className="truncate text-[13px] font-semibold text-foreground">
                                                            {primary.title}
                                                        </p>
                                                        <p className="truncate text-[11px] text-slate-gray">
                                                            {primary.detail ||
                                                                blockerTitle(
                                                                    blocker.code,
                                                                    t,
                                                                )}
                                                        </p>
                                                    </div>
                                                    {canForce ? (
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                isActing ||
                                                                Boolean(
                                                                    bulkActing,
                                                                )
                                                            }
                                                            onClick={() =>
                                                                onForceResolve(
                                                                    blocker,
                                                                )
                                                            }
                                                            className={cn(
                                                                "h-9 shrink-0 rounded-full px-3 text-[12px] font-semibold shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                                                                isKitchen
                                                                    ? "bg-destructive text-white hover:bg-destructive/90 active:scale-[0.98]"
                                                                    : "bg-foreground text-background hover:bg-foreground/90 active:scale-[0.98]",
                                                            )}
                                                        >
                                                            {isActing
                                                                ? t(
                                                                      "forceActing",
                                                                  )
                                                                : isKitchen
                                                                  ? t(
                                                                        "forceCancel",
                                                                    )
                                                                  : t(
                                                                        "forceClose",
                                                                    )}
                                                        </button>
                                                    ) : null}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                ) : (
                                    <p className="px-3 py-4 text-[12px] text-slate-gray">
                                        {col.empty}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>

                    {otherBlockers.length > 0 ? (
                        <div className="overflow-hidden rounded-xl border border-hairline">
                            <div className="flex items-center justify-between gap-2 border-b border-hairline px-3 py-2">
                                <p className="text-[12px] font-semibold">
                                    {t("leftoverOther")}
                                </p>
                                <Badge variant="warning">
                                    {otherBlockers.length}
                                </Badge>
                            </div>
                            <ul className="divide-y divide-hairline">
                                {otherBlockers.map(blocker => {
                                    const isActing =
                                        actingEntityId === blocker.entityId &&
                                        isForcingEntity;
                                    return (
                                        <li
                                            key={`${blocker.code}-${blocker.entityId ?? blocker.message}`}
                                            className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                                        >
                                            <div className="min-w-0">
                                                <p className="text-[12px] font-semibold">
                                                    {blockerTitle(
                                                        blocker.code,
                                                        t,
                                                    )}
                                                </p>
                                                <p className="text-[12px] text-slate-gray">
                                                    {localizeApiError({
                                                        code: blocker.code,
                                                        message:
                                                            blocker.message,
                                                    })}
                                                </p>
                                            </div>
                                            {!isCashier &&
                                            blocker.code ===
                                                "UNDROPPED_WAITER_CASH" ? (
                                                <Link
                                                    href="/manager/staff/active-shifts"
                                                    className="inline-flex h-8 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/10 px-3 text-[11px] font-semibold text-amber-900 dark:text-amber-200"
                                                >
                                                    {t("activeShiftsBtn")}
                                                </Link>
                                            ) : isActing ? (
                                                <span className="text-[11px] text-slate-gray">
                                                    {t("forceActing")}
                                                </span>
                                            ) : null}
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    ) : null}
                </div>
            ) : inventoryWarnings.length === 0 ? (
                <p className="text-[13px] text-slate-gray">
                    {t("leftoverEmpty")}
                </p>
            ) : null}

            {inventoryWarnings.length > 0 ? (
                <div
                    className={cn(
                        "overflow-hidden rounded-xl border border-amber-500/35 bg-amber-500/5",
                        displayBlockers.length > 0 && "mt-3",
                    )}
                >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-500/20 px-3 py-2">
                        <div className="flex min-w-0 items-center gap-2">
                            <AlertTriangle className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                            <p className="text-[12px] font-semibold text-foreground">
                                {t("inventoryWarningsTitle")}
                            </p>
                            <Badge variant="warning">
                                {inventoryWarnings.length}
                            </Badge>
                        </div>
                        {!isCashier ? (
                            <div className="flex flex-wrap items-center gap-1.5">
                                {inventoryWarnings.some(
                                    w =>
                                        w.code === "NEGATIVE_INVENTORY_BALANCE",
                                ) ? (
                                    <Link
                                        href="/manager/inventory?negative=1"
                                        className="inline-flex h-7 items-center rounded-full border border-rose-500/40 bg-rose-500/10 px-2.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-500/15 dark:text-rose-300"
                                    >
                                        {t("reconcileNegativeBtn")}
                                    </Link>
                                ) : null}
                                {inventoryWarnings.some(
                                    w => w.code === "PENDING_STATION_TRANSFER",
                                ) ? (
                                    <Link
                                        href="/manager/inventory/receiving?tab=station-issue"
                                        className="inline-flex h-7 items-center rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-500/15 dark:text-amber-200"
                                    >
                                        {t("reviewStationTransfersBtn")}
                                    </Link>
                                ) : null}
                            </div>
                        ) : null}
                    </div>
                    <p className="px-3 pt-2 text-[11px] text-slate-gray">
                        {t("inventoryWarningsHint")}
                    </p>
                    <ul className="mt-2 divide-y divide-hairline">
                        {inventoryWarnings.map(warning => {
                            const isNeg =
                                warning.code === "NEGATIVE_INVENTORY_BALANCE";
                            return (
                                <li
                                    key={`${warning.code}-${warning.entityId ?? warning.message}`}
                                    className="flex flex-wrap items-center justify-between gap-2 bg-card/70 px-3 py-2"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[12px] font-semibold text-foreground">
                                            {blockerTitle(warning.code, t)}
                                        </p>
                                        <p className="text-[11px] text-slate-gray">
                                            {localizeApiError({
                                                code: warning.code,
                                                message: warning.message,
                                            })}
                                        </p>
                                    </div>
                                    <span
                                        className={cn(
                                            "inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold",
                                            isNeg
                                                ? "border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300"
                                                : "border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300",
                                        )}
                                    >
                                        {blockerTitle(warning.code, t)}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            ) : null}
        </FlowStep>
    );
}
