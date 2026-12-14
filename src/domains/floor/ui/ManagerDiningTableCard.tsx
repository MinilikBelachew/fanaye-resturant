"use client";

import React from "react";
import {
    ChevronRight,
    Pencil,
    Sparkles,
    Trash2,
    UserRound,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import type { AdminDiningTable } from "@/domains/floor/domain/floorLayoutApi";
import { ArchitecturalTableVector } from "@/domains/floor/ui/ArchitecturalTableVector";
import { cn } from "@/lib/utils";

export interface ManagerDiningTableCardProps {
    table: AdminDiningTable;
    index?: number;
    detailHref: string;
    labels: {
        assigned: string;
        open: string;
        vipBadge: string;
        noWaiterAssigned: string;
        viewDetail: string;
        edit: string;
        delete: string;
        confirm: string;
    };
    saving: boolean;
    confirmTableId: string | null;
    selected?: boolean;
    onToggleSelect?: (table: AdminDiningTable, selected: boolean) => void;
    onOpenEdit: (table: AdminDiningTable) => void;
    onDeleteTable: (table: AdminDiningTable) => Promise<void>;
    onResetConfirm: () => void;
}

export function ManagerDiningTableCard({
    table,
    index = 0,
    detailHref,
    labels,
    saving,
    confirmTableId,
    selected = false,
    onToggleSelect,
    onOpenEdit,
    onDeleteTable,
    onResetConfirm,
}: ManagerDiningTableCardProps) {
    const assigned = Boolean(table.assignedWaiterName);
    const isConfirmingDelete = confirmTableId === table.id;

    const tableShape: "round" | "rectangle" =
        index % 2 === 0 ? "rectangle" : "round";

    const tableLabel = table.displayNumber
        ? `#${table.displayNumber}`
        : table.displayName;

    const tableRawNum =
        table.displayNumber ||
        table.displayName.replace(/[^0-9]/g, "") ||
        String(index + 1);

    const waiterInitials = table.assignedWaiterName
        ? table.assignedWaiterName
              .split(" ")
              .filter(Boolean)
              .map(p => p[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()
        : null;

    return (
        <article
            className={cn(
                "group relative flex flex-col overflow-hidden rounded-2xl border border-hairline bg-card transition-all duration-200",
                "shadow-xs hover:-translate-y-0.5 hover:border-primary-border hover:shadow-md",
                table.effectiveVip && "ring-1 ring-amber-500/30",
                selected && "border-brand ring-1 ring-brand/30",
            )}
        >
            <div className="p-2.5">
                <div className="flex items-start justify-between gap-1.5">
                    <div className="flex min-w-0 items-start gap-1.5">
                        {onToggleSelect ? (
                            <Checkbox
                                checked={selected}
                                onCheckedChange={checked =>
                                    onToggleSelect(table, checked === true)
                                }
                                className="mt-0.5"
                                aria-label={tableLabel}
                            />
                        ) : null}
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1">
                                <span className="truncate text-[14px] font-bold tracking-tight text-foreground">
                                    {tableLabel}
                                </span>
                                {table.effectiveVip ? (
                                    <Badge
                                        variant="outline"
                                        className="gap-0.5 border-amber-500/40 bg-amber-500/10 px-1 py-0 text-[9px] font-semibold text-amber-600 dark:text-amber-400"
                                    >
                                        <Sparkles className="size-2.5 text-amber-500" />
                                        {labels.vipBadge}
                                    </Badge>
                                ) : null}
                            </div>
                            {table.displayNumber ? (
                                <p className="truncate text-[11px] font-medium text-slate-gray">
                                    {table.displayName}
                                </p>
                            ) : null}
                        </div>
                    </div>

                    <Badge
                        variant={assigned ? "success" : "warning"}
                        className="shrink-0 px-1.5 py-0 text-[9px]"
                    >
                        {assigned ? labels.assigned : labels.open}
                    </Badge>
                </div>

                <ArchitecturalTableVector
                    tableNumber={tableRawNum}
                    shape={tableShape}
                    status={assigned ? "assigned" : "open"}
                    isVip={table.effectiveVip}
                    className="mt-2 h-28"
                />

                <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-hairline/60 bg-secondary/35 px-2 py-1.5">
                    {assigned ? (
                        <>
                            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-500/15 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">
                                {waiterInitials}
                            </span>
                            <p className="min-w-0 truncate text-[11px] font-semibold leading-tight text-foreground">
                                {table.assignedWaiterName}
                            </p>
                        </>
                    ) : (
                        <>
                            <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400">
                                <UserRound className="size-2.5" />
                            </span>
                            <p className="min-w-0 truncate text-[11px] font-medium leading-tight text-amber-700 dark:text-amber-400">
                                {labels.noWaiterAssigned}
                            </p>
                        </>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-1 border-t border-hairline/70 bg-card/60 px-2 py-1.5">
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 flex-1 px-2 text-[11px] font-medium"
                    asChild
                >
                    <Link href={detailHref}>
                        {labels.viewDetail}
                        <ChevronRight className="size-3" />
                    </Link>
                </Button>

                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onOpenEdit(table)}
                    className="h-7 gap-0.5 px-2 text-[11px] font-medium"
                    title={labels.edit}
                >
                    <Pencil className="size-3" />
                    <span className="hidden sm:inline">{labels.edit}</span>
                </Button>

                <Button
                    type="button"
                    size="sm"
                    variant={isConfirmingDelete ? "destructive" : "outline"}
                    disabled={saving}
                    onClick={() => void onDeleteTable(table)}
                    onBlur={() => {
                        if (isConfirmingDelete) {
                            setTimeout(onResetConfirm, 250);
                        }
                    }}
                    className={cn(
                        "h-7 px-2",
                        isConfirmingDelete && "animate-pulse",
                    )}
                    title={labels.delete}
                >
                    <Trash2 className="size-3" />
                    {isConfirmingDelete ? (
                        <span className="ml-0.5 text-[10px]">
                            {labels.confirm}
                        </span>
                    ) : (
                        <span className="sr-only">{labels.delete}</span>
                    )}
                </Button>
            </div>
        </article>
    );
}

export default ManagerDiningTableCard;
