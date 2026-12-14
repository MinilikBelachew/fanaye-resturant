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

type PinPrompt =
    | {
          kind: "change-waiter";
          waiterMembershipId: string;
          waiterName: string;
      }
    | {
          kind: "move-section";
          targetTableId: string;
          label: string;
          waiterName: string;
      }
    | {
          kind: "merge";
          targetTableId: string;
          label: string;
          waiterName: string | null;
      };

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
    const [pinPrompt, setPinPrompt] = useState<PinPrompt | null>(null);
    const [targetPin, setTargetPin] = useState("");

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

    function resetPin() {
        setTargetPin("");
        setPinPrompt(null);
    }

    function pinErrorCode(err: unknown): string | null {
        const e = err as {
            status?: number;
            data?: { code?: string; errors?: { targetWaiterPin?: string } };
        };
        if (e?.data?.code) return e.data.code;
        if (e?.data?.errors?.targetWaiterPin) {
            return e.data.errors.targetWaiterPin === "invalid"
                ? "TARGET_WAITER_PIN_INVALID"
                : "TARGET_WAITER_PIN_REQUIRED";
        }
        return null;
    }

    async function runMove(
        targetTableId: string,
        options?: { confirmMerge?: boolean; pin?: string },
    ) {
        try {
            const res = await moveSession({
                tableSessionId: table.tableSessionId!,
                targetTableId,
                expectedVersion: sessionVersion,
                confirmMerge: options?.confirmMerge,
                targetWaiterPin: options?.pin,
            }).unwrap();
            toast.success(
                options?.confirmMerge
                    ? `Merged into Table ${tableNumber({ displayNumber: res.displayNumber, displayName: res.displayName } as FloorTable)}`
                    : `Moved to Table ${tableNumber({ displayNumber: res.displayNumber, displayName: res.displayName } as FloorTable)}`,
            );
            resetPin();
            onClose();
            router.replace(`/waiter/tables/${res.tableId}`);
        } catch (err) {
            const e = err as {
                status?: number;
                data?: {
                    code?: string;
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
                const targetWaiterMembershipId = (
                    e.data as { targetWaiterMembershipId?: string }
                )?.targetWaiterMembershipId;
                const sameOwner =
                    Boolean(targetWaiterMembershipId) &&
                    targetWaiterMembershipId ===
                        table.primaryWaiterMembershipId;
                if (sameOwner) {
                    void runMove(targetTableId, { confirmMerge: true });
                    return;
                }
                setTargetPin("");
                setPinPrompt({
                    kind: "merge",
                    targetTableId,
                    label: dest ? tableNumber(dest) : targetTableId.slice(0, 6),
                    waiterName:
                        e.data?.targetWaiterName ?? dest?.waiterName ?? null,
                });
                return;
            }
            const code = pinErrorCode(err);
            if (code === "TARGET_WAITER_PIN_INVALID") {
                toast.error("Wrong PIN for the receiving waiter");
                setTargetPin("");
                return;
            }
            if (code === "TARGET_WAITER_PIN_REQUIRED") {
                const dest = destinations.find(
                    t => t.tableId === targetTableId,
                );
                setTargetPin("");
                setPinPrompt({
                    kind: "move-section",
                    targetTableId,
                    label: dest ? tableNumber(dest) : targetTableId.slice(0, 6),
                    waiterName:
                        dest?.assignedWaiterName ||
                        dest?.waiterName ||
                        "Section waiter",
                });
                return;
            }
            toast.fromUnknown(err, "Could not move table");
        }
    }

    async function runChangeWaiter(
        waiterMembershipId: string,
        pin: string,
        waiterName: string,
    ) {
        try {
            await changeWaiter({
                tableSessionId: table.tableSessionId!,
                waiterMembershipId,
                expectedVersion: sessionVersion,
                targetWaiterPin: pin,
            }).unwrap();
            toast.success("Table handed to the other waiter");
            resetPin();
            onClose();
            router.replace("/waiter/tables");
        } catch (err) {
            const code = pinErrorCode(err);
            if (code === "TARGET_WAITER_PIN_INVALID") {
                toast.error(`Wrong PIN for ${waiterName}`);
                setTargetPin("");
                return;
            }
            toast.fromUnknown(err, "Could not change waiter");
        }
    }

    function submitPin() {
        if (!pinPrompt || targetPin.length !== 4) return;
        if (pinPrompt.kind === "change-waiter") {
            void runChangeWaiter(
                pinPrompt.waiterMembershipId,
                targetPin,
                pinPrompt.waiterName,
            );
            return;
        }
        if (pinPrompt.kind === "merge") {
            void runMove(pinPrompt.targetTableId, {
                confirmMerge: true,
                pin: targetPin,
            });
            return;
        }
        void runMove(pinPrompt.targetTableId, { pin: targetPin });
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
                                {pinPrompt
                                    ? "Receiving waiter PIN"
                                    : mode === "move"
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
                        onClick={() => {
                            resetPin();
                            onClose();
                        }}
                        className="flex size-8 items-center justify-center rounded-full hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {pinPrompt ? (
                    <div className="space-y-3 p-4">
                        <p className="text-[13px] text-foreground">
                            {pinPrompt.kind === "merge" ? (
                                <>
                                    Table {pinPrompt.label} is already open
                                    {pinPrompt.waiterName
                                        ? ` (${pinPrompt.waiterName})`
                                        : ""}
                                    . They must enter their PIN to merge.
                                </>
                            ) : pinPrompt.kind === "move-section" ? (
                                <>
                                    Table {pinPrompt.label} is in{" "}
                                    <span className="font-semibold">
                                        {pinPrompt.waiterName}
                                    </span>
                                    ’s section. They must enter their PIN to
                                    receive this check.
                                </>
                            ) : (
                                <>
                                    <span className="font-semibold">
                                        {pinPrompt.waiterName}
                                    </span>{" "}
                                    must enter their PIN to take this table.
                                </>
                            )}
                        </p>
                        <div>
                            <label className="mb-1 block text-center text-xs text-slate-gray">
                                {pinPrompt.waiterName
                                    ? `${pinPrompt.waiterName}'s 4-digit PIN`
                                    : "Receiving waiter PIN"}
                            </label>
                            <input
                                type="password"
                                inputMode="numeric"
                                pattern="[0-9]*"
                                maxLength={4}
                                autoFocus
                                value={targetPin}
                                onChange={e =>
                                    setTargetPin(
                                        e.target.value
                                            .replace(/\D/g, "")
                                            .slice(0, 4),
                                    )
                                }
                                onKeyDown={e => {
                                    if (e.key === "Enter") submitPin();
                                }}
                                placeholder="••••"
                                className="w-full rounded-xl border border-hairline bg-background px-4 py-2.5 text-center font-mono text-xl tracking-widest text-foreground focus:border-brand focus:outline-none"
                            />
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                className="flex-1 rounded-xl"
                                disabled={busy}
                                onClick={resetPin}
                            >
                                Back
                            </Button>
                            <Button
                                className="flex-1 rounded-xl"
                                disabled={busy || targetPin.length !== 4}
                                onClick={submitPin}
                            >
                                {busy
                                    ? "Confirming…"
                                    : pinPrompt.kind === "merge"
                                      ? "Confirm merge"
                                      : "Confirm handoff"}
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
                                    const sectionHandoff =
                                        !occupied &&
                                        Boolean(
                                            dest.assignedWaiterMembershipId,
                                        ) &&
                                        dest.assignedWaiterMembershipId !==
                                            table.primaryWaiterMembershipId;
                                    return (
                                        <li key={dest.tableId}>
                                            <button
                                                type="button"
                                                disabled={busy}
                                                onClick={() => {
                                                    setPendingTargetId(
                                                        dest.tableId,
                                                    );
                                                    if (sectionHandoff) {
                                                        setTargetPin("");
                                                        setPinPrompt({
                                                            kind: "move-section",
                                                            targetTableId:
                                                                dest.tableId,
                                                            label: tableNumber(
                                                                dest,
                                                            ),
                                                            waiterName:
                                                                dest.assignedWaiterName ||
                                                                "Section waiter",
                                                        });
                                                        return;
                                                    }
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
                                                        {sectionHandoff
                                                            ? " · PIN required"
                                                            : occupied
                                                              ? " · PIN required"
                                                              : ""}
                                                    </p>
                                                </div>
                                                <span
                                                    className={cn(
                                                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                                        occupied ||
                                                            sectionHandoff
                                                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                                                            : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
                                                    )}
                                                >
                                                    {occupied
                                                        ? "Merge"
                                                        : sectionHandoff
                                                          ? "Handoff"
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
                                            onClick={() => {
                                                setTargetPin("");
                                                setPinPrompt({
                                                    kind: "change-waiter",
                                                    waiterMembershipId:
                                                        w.membershipId,
                                                    waiterName: w.displayName,
                                                });
                                            }}
                                            className="flex w-full items-center justify-between rounded-xl border border-hairline px-3 py-2.5 text-left transition-colors hover:bg-secondary/70"
                                        >
                                            <div>
                                                <p className="text-[13px] font-semibold text-foreground">
                                                    {w.displayName}
                                                </p>
                                                <p className="text-[11px] text-slate-gray">
                                                    Clocked in · their PIN
                                                    required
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
