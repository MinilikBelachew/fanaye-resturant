"use client";

import { useMemo, useState } from "react";
import { ArrowLeftRight, UserRoundCog, X } from "lucide-react";
import { useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import {
    useChangeTableWaiterMutation,
    useMoveTableSessionMutation,
    useWaiterActiveColleaguesQuery,
    useWaiterTablesQuery,
} from "@/context/services/floorApi";
import { tableNumber } from "@/domains/floor/application/groupFloor";
import type { FloorTable } from "@/domains/floor/domain/floorApi";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

type Mode = "move" | "change-waiter";

export default function WaiterSessionActionsSheet({
    open,
    mode,
    onClose,
    table,
    sessionVersion,
}: {
    open: boolean;
    mode: Mode;
    onClose: () => void;
    table: FloorTable;
    sessionVersion: number;
}) {
    const router = useRouter();
    const [pendingTargetId, setPendingTargetId] = useState<string | null>(null);
    const [mergePrompt, setMergePrompt] = useState<{
        targetTableId: string;
        label: string;
        waiterName: string | null;
    } | null>(null);

    const { data: transferRes, isLoading: loadingTables } =
        useWaiterTablesQuery("transfer", { skip: !open || mode !== "move" });
    const { data: colleaguesRes, isLoading: loadingWaiters } =
        useWaiterActiveColleaguesQuery(undefined, {
            skip: !open || mode !== "change-waiter",
        });

    const [moveSession, { isLoading: moving }] = useMoveTableSessionMutation();
    const [changeWaiter, { isLoading: changing }] =
        useChangeTableWaiterMutation();

    const destinations = useMemo(() => {
        const rows = transferRes?.data ?? [];
        return rows
            .filter(t => t.tableId !== table.tableId)
            .sort((a, b) => {
                const af = a.tableSessionId ? 1 : 0;
                const bf = b.tableSessionId ? 1 : 0;
                if (af !== bf) return af - bf;
                return tableNumber(a).localeCompare(tableNumber(b), undefined, {
                    numeric: true,
                });
            });
    }, [transferRes?.data, table.tableId]);

    const colleagues = colleaguesRes?.data ?? [];

    if (!open || !table.tableSessionId) return null;

    async function runMove(targetTableId: string, confirmMerge = false) {
        try {
            const res = await moveSession({
                tableSessionId: table.tableSessionId!,
                targetTableId,
                expectedVersion: sessionVersion,
                confirmMerge,
            }).unwrap();
            toast.success(
                confirmMerge
                    ? `Merged into Table ${tableNumber({ displayNumber: res.displayNumber, displayName: res.displayName } as FloorTable)}`
                    : `Moved to Table ${tableNumber({ displayNumber: res.displayNumber, displayName: res.displayName } as FloorTable)}`,
            );
            onClose();
            setMergePrompt(null);
            router.replace(`/waiter/tables/${res.tableId}`);
        } catch (err) {
            const e = err as {
                status?: number;
                data?: {
                    code?: string;
                    errors?: { targetTableId?: string };
                    targetWaiterName?: string;
                };
            };
            if (
                e?.status === 409 &&
                e?.data?.code === "TABLE_MERGE_CONFIRM_REQUIRED"
            ) {
                const dest = destinations.find(
                    t => t.tableId === targetTableId,
                );
                setMergePrompt({
                    targetTableId,
                    label: dest ? tableNumber(dest) : targetTableId.slice(0, 6),
                    waiterName:
                        e.data?.targetWaiterName ?? dest?.waiterName ?? null,
                });
                return;
            }
            toast.fromUnknown(err, "Could not move table");
        }
    }

    async function runChangeWaiter(waiterMembershipId: string) {
        try {
            await changeWaiter({
                tableSessionId: table.tableSessionId!,
                waiterMembershipId,
                expectedVersion: sessionVersion,
            }).unwrap();
            toast.success("Table handed to the other waiter");
            onClose();
            router.replace("/waiter/tables");
        } catch (err) {
            toast.fromUnknown(err, "Could not change waiter");
        }
    }

    const busy = moving || changing;

    return (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-3 sm:items-center">
            <div className="w-full max-w-md overflow-hidden rounded-2xl border border-hairline bg-card shadow-xl">
                <div className="flex items-center justify-between border-b border-hairline px-4 py-3">
                    <div className="flex items-center gap-2">
                        {mode === "move" ? (
                            <ArrowLeftRight className="size-4 text-brand" />
                        ) : (
                            <UserRoundCog className="size-4 text-brand" />
                        )}
                        <div>
                            <p className="text-[14px] font-semibold text-foreground">
                                {mode === "move"
                                    ? "Move to table"
                                    : "Change waiter"}
                            </p>
                            <p className="text-[11px] text-slate-gray">
                                Table {tableNumber(table)}
                                {table.waiterName
                                    ? ` · ${table.waiterName}`
                                    : ""}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex size-8 items-center justify-center rounded-full hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {mergePrompt ? (
                    <div className="space-y-3 p-4">
                        <p className="text-[13px] text-foreground">
                            Table {mergePrompt.label} is already open
                            {mergePrompt.waiterName
                                ? ` (${mergePrompt.waiterName})`
                                : ""}
                            . Merge this check into that table?
                        </p>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                className="flex-1 rounded-xl"
                                disabled={busy}
                                onClick={() => setMergePrompt(null)}
                            >
                                Cancel
                            </Button>
                            <Button
                                className="flex-1 rounded-xl"
                                disabled={busy}
                                onClick={() =>
                                    runMove(mergePrompt.targetTableId, true)
                                }
                            >
                                {busy ? "Merging…" : "Merge checks"}
                            </Button>
                        </div>
                    </div>
                ) : mode === "move" ? (
                    <div className="max-h-[60vh] overflow-y-auto p-3">
                        {loadingTables ? (
                            <p className="p-3 text-[12px] text-slate-gray">
                                Loading tables…
                            </p>
                        ) : destinations.length === 0 ? (
                            <p className="p-3 text-[12px] text-slate-gray">
                                No other tables available.
                            </p>
                        ) : (
                            <ul className="space-y-1.5">
                                {destinations.map(dest => {
                                    const occupied = Boolean(
                                        dest.tableSessionId,
                                    );
                                    return (
                                        <li key={dest.tableId}>
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => {
                                                    setPendingTargetId(
                                                        dest.tableId,
                                                    );
                                                    void runMove(dest.tableId);
                                                }}
                                                className={cn(
                                                    "flex w-full items-center justify-between rounded-xl border border-hairline px-3 py-2.5 text-left transition-colors hover:bg-secondary/70",
                                                    pendingTargetId ===
                                                        dest.tableId &&
                                                        busy &&
                                                        "opacity-70",
                                                )}
                                            >
                                                <div>
                                                    <p className="text-[13px] font-semibold text-foreground">
                                                        Table{" "}
                                                        {tableNumber(dest)}
                                                    </p>
                                                    <p className="text-[11px] text-slate-gray">
                                                        {dest.locationName}
                                                        {occupied
                                                            ? ` · Open${dest.waiterName ? ` · ${dest.waiterName}` : ""}`
                                                            : " · Free"}
                                                        {dest.assignedWaiterName
                                                            ? ` · Section: ${dest.assignedWaiterName}`
                                                            : ""}
                                                    </p>
                                                </div>
                                                <span
                                                    className={cn(
                                                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                                        occupied
                                                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                                            : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                                                    )}
                                                >
                                                    {occupied
                                                        ? "Merge"
                                                        : "Move"}
                                                </span>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                ) : (
                    <div className="max-h-[60vh] overflow-y-auto p-3">
                        {loadingWaiters ? (
                            <p className="p-3 text-[12px] text-slate-gray">
                                Loading waiters…
                            </p>
                        ) : colleagues.length === 0 ? (
                            <p className="p-3 text-[12px] text-slate-gray">
                                No other waiters are clocked in right now.
                            </p>
                        ) : (
                            <ul className="space-y-1.5">
                                {colleagues.map(w => (
                                    <li key={w.membershipId}>
                                        <button
                                            type="button"
                                            disabled={busy}
                                            onClick={() =>
                                                void runChangeWaiter(
                                                    w.membershipId,
                                                )
                                            }
                                            className="flex w-full items-center justify-between rounded-xl border border-hairline px-3 py-2.5 text-left transition-colors hover:bg-secondary/70"
                                        >
                                            <div>
                                                <p className="text-[13px] font-semibold text-foreground">
                                                    {w.displayName}
                                                </p>
                                                <p className="text-[11px] text-slate-gray">
                                                    Clocked in · takes this
                                                    table
                                                </p>
                                            </div>
                                            <span className="text-[11px] font-semibold text-brand">
                                                Assign
                                            </span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
