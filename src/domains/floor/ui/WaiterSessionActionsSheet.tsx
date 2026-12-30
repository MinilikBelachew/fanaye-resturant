"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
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

type TargetSessionOption = {
    tableSessionId: string;
    customerName?: string | null;
    waiterMembershipId: string;
    waiterName: string;
};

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
          asNewTab?: boolean;
      }
    | {
          kind: "merge";
          targetTableId: string;
          targetTableSessionId?: string;
          label: string;
          waiterName: string | null;
      };

type ConflictChoice = {
    targetTableId: string;
    label: string;
    targetSessions: TargetSessionOption[];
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
    const tExtra = useTranslations("waiterExtra");
    const router = useRouter();
    const [pendingTargetId, setPendingTargetId] = useState<string | null>(null);
    const [pinPrompt, setPinPrompt] = useState<PinPrompt | null>(null);
    const [conflictChoice, setConflictChoice] = useState<ConflictChoice | null>(
        null,
    );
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
        setConflictChoice(null);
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
        options?: {
            confirmMerge?: boolean;
            asNewTab?: boolean;
            targetTableSessionId?: string;
            pin?: string;
        },
    ) {
        try {
            const res = await moveSession({
                tableSessionId: table.tableSessionId!,
                targetTableId,
                expectedVersion: sessionVersion,
                confirmMerge: options?.confirmMerge,
                asNewTab: options?.asNewTab,
                targetTableSessionId: options?.targetTableSessionId,
                targetWaiterPin: options?.pin,
            }).unwrap();
            const tbl = tableNumber({
                displayNumber: res.displayNumber,
                displayName: res.displayName,
            } as FloorTable);
            toast.success(
                options?.confirmMerge
                    ? tExtra("mergedIntoTable", { table: tbl })
                    : tExtra("movedToTable", { table: tbl }),
            );
            resetPin();
            onClose();
            router.replace(
                `/waiter/tables/${res.tableId}?sessionId=${res.tableSessionId}`,
            );
        } catch (err) {
            const e = err as {
                status?: number;
                data?: {
                    code?: string;
                    allowNewTabMove?: boolean;
                    targetTableSessionId?: string;
                    targetWaiterMembershipId?: string;
                    targetWaiterName?: string;
                    targetSessions?: TargetSessionOption[];
                };
            };
            if (
                e?.status === 409 &&
                e?.data?.code === "TABLE_MERGE_CONFIRM_REQUIRED"
            ) {
                const dest = destinations.find(
                    t => t.tableId === targetTableId,
                );
                const label = dest
                    ? tableNumber(dest)
                    : targetTableId.slice(0, 6);
                const targetSessions = e.data.targetSessions ?? [];
                if (e.data.allowNewTabMove) {
                    setConflictChoice({
                        targetTableId,
                        label,
                        targetSessions:
                            targetSessions.length > 0
                                ? targetSessions
                                : [
                                      {
                                          tableSessionId:
                                              e.data.targetTableSessionId ?? "",
                                          customerName: null,
                                          waiterMembershipId:
                                              e.data.targetWaiterMembershipId ??
                                              "",
                                          waiterName:
                                              e.data.targetWaiterName ??
                                              dest?.waiterName ??
                                              "",
                                      },
                                  ],
                    });
                    return;
                }
                const targetWaiterMembershipId =
                    e.data.targetWaiterMembershipId;
                const sameOwner =
                    Boolean(targetWaiterMembershipId) &&
                    targetWaiterMembershipId ===
                        table.primaryWaiterMembershipId;
                if (sameOwner) {
                    void runMove(targetTableId, {
                        confirmMerge: true,
                        targetTableSessionId: e.data.targetTableSessionId,
                    });
                    return;
                }
                setTargetPin("");
                setPinPrompt({
                    kind: "merge",
                    targetTableId,
                    targetTableSessionId: e.data.targetTableSessionId,
                    label,
                    waiterName:
                        e.data?.targetWaiterName ?? dest?.waiterName ?? null,
                });
                return;
            }
            const code = pinErrorCode(err);
            if (code === "TARGET_WAITER_PIN_INVALID") {
                toast.error(tExtra("wrongPinReceivingWaiter"));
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
                    asNewTab: options?.asNewTab,
                    waiterName:
                        dest?.assignedWaiterName ||
                        dest?.waiterName ||
                        tExtra("sectionWaiterFallback"),
                });
                return;
            }
            toast.fromUnknown(err, tExtra("couldNotMoveTable"));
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
            toast.success(tExtra("tableHandedOver"));
            resetPin();
            onClose();
            router.replace("/waiter/tables");
        } catch (err) {
            const code = pinErrorCode(err);
            if (code === "TARGET_WAITER_PIN_INVALID") {
                toast.error(tExtra("wrongPinForWaiter", { name: waiterName }));
                setTargetPin("");
                return;
            }
            toast.fromUnknown(err, tExtra("couldNotChangeWaiter"));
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
                targetTableSessionId: pinPrompt.targetTableSessionId,
                pin: targetPin,
            });
            return;
        }
        void runMove(pinPrompt.targetTableId, {
            asNewTab: pinPrompt.asNewTab,
            pin: targetPin,
        });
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
                                    ? tExtra("receivingWaiterPinTitle")
                                    : mode === "move"
                                      ? tExtra("moveToTableTitle")
                                      : tExtra("changeWaiterTitle")}
                            </p>
                            <p className="text-[11px] text-slate-gray">
                                {tExtra("tablePrefix")} {tableNumber(table)}
                                {table.customerName
                                    ? ` · ${table.customerName}`
                                    : ""}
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

                {conflictChoice ? (
                    <div className="space-y-3 p-4">
                        <p className="text-[13px] font-medium text-foreground">
                            {tExtra("moveOccupiedMultiPrompt", {
                                table: conflictChoice.label,
                            })}
                        </p>
                        <Button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                                const targetId = conflictChoice.targetTableId;
                                setConflictChoice(null);
                                void runMove(targetId, { asNewTab: true });
                            }}
                            className="w-full rounded-xl"
                        >
                            {tExtra("moveAsSeparateTabBtn")}
                        </Button>
                        <div className="space-y-1.5 border-t border-hairline pt-2.5">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-gray">
                                {tExtra("orMergeIntoExisting")}
                            </p>
                            {conflictChoice.targetSessions.map((sess, idx) => (
                                <button
                                    key={sess.tableSessionId || idx}
                                    type="button"
                                    disabled={busy}
                                    onClick={() => {
                                        const sameOwner =
                                            sess.waiterMembershipId ===
                                            table.primaryWaiterMembershipId;
                                        const targetId =
                                            conflictChoice.targetTableId;
                                        const label = conflictChoice.label;
                                        setConflictChoice(null);
                                        if (sameOwner) {
                                            void runMove(targetId, {
                                                confirmMerge: true,
                                                targetTableSessionId:
                                                    sess.tableSessionId ||
                                                    undefined,
                                            });
                                            return;
                                        }
                                        setTargetPin("");
                                        setPinPrompt({
                                            kind: "merge",
                                            targetTableId: targetId,
                                            targetTableSessionId:
                                                sess.tableSessionId ||
                                                undefined,
                                            label,
                                            waiterName: sess.waiterName || null,
                                        });
                                    }}
                                    className="flex w-full items-center justify-between rounded-xl border border-hairline px-3 py-2 text-left text-[12.5px] hover:bg-secondary/70"
                                >
                                    <span className="font-semibold text-foreground">
                                        {sess.customerName ||
                                            tExtra("customerTabFallback", {
                                                index: idx + 1,
                                            })}
                                        {sess.waiterName
                                            ? ` · ${sess.waiterName}`
                                            : ""}
                                    </span>
                                    <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                                        {tExtra("mergeAction")}
                                    </span>
                                </button>
                            ))}
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            disabled={busy}
                            onClick={() => setConflictChoice(null)}
                            className="w-full rounded-xl"
                        >
                            {tExtra("backBtn")}
                        </Button>
                    </div>
                ) : pinPrompt ? (
                    <div className="space-y-3 p-4">
                        <p className="text-[13px] text-foreground">
                            {pinPrompt.kind === "merge"
                                ? tExtra("mergePromptRich", {
                                      table: pinPrompt.label,
                                      waiterPart: pinPrompt.waiterName
                                          ? ` (${pinPrompt.waiterName})`
                                          : "",
                                  })
                                : pinPrompt.kind === "move-section"
                                  ? tExtra.rich("moveSectionPromptRich", {
                                        table: pinPrompt.label,
                                        waiter: pinPrompt.waiterName || "",
                                        bold: chunks => (
                                            <span className="font-semibold">
                                                {chunks}
                                            </span>
                                        ),
                                    })
                                  : tExtra.rich("takeTablePromptRich", {
                                        waiter: pinPrompt.waiterName || "",
                                        bold: chunks => (
                                            <span className="font-semibold">
                                                {chunks}
                                            </span>
                                        ),
                                    })}
                        </p>
                        <div>
                            <label className="mb-1 block text-center text-xs text-slate-gray">
                                {pinPrompt.waiterName
                                    ? tExtra("namedWaiterPinLabel", {
                                          name: pinPrompt.waiterName,
                                      })
                                    : tExtra("receivingWaiterPinTitle")}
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
                                {tExtra("backBtn")}
                            </Button>
                            <Button
                                className="flex-1 rounded-xl"
                                disabled={busy || targetPin.length !== 4}
                                onClick={submitPin}
                            >
                                {busy
                                    ? tExtra("confirmingBtn")
                                    : pinPrompt.kind === "merge"
                                      ? tExtra("confirmMergeBtn")
                                      : tExtra("confirmHandoffBtn")}
                            </Button>
                        </div>
                    </div>
                ) : mode === "move" ? (
                    <div className="max-h-[60vh] overflow-y-auto p-3">
                        {loadingTables ? (
                            <p className="p-3 text-[12px] text-slate-gray">
                                {tExtra("loadingTables")}
                            </p>
                        ) : destinations.length === 0 ? (
                            <p className="p-3 text-[12px] text-slate-gray">
                                {tExtra("noOtherTablesAvailable")}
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
                                                                tExtra(
                                                                    "sectionWaiterFallback",
                                                                ),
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
                                                        {tExtra("tablePrefix")}{" "}
                                                        {tableNumber(dest)}
                                                    </p>
                                                    <p className="text-[11px] text-slate-gray">
                                                        {dest.locationName}
                                                        {occupied
                                                            ? ` · ${tExtra("openLabel")}${dest.waiterName ? ` · ${dest.waiterName}` : ""}`
                                                            : ` · ${tExtra("freeLabel")}`}
                                                        {dest.assignedWaiterName
                                                            ? ` · ${tExtra("sectionPrefix")} ${dest.assignedWaiterName}`
                                                            : ""}
                                                        {sectionHandoff ||
                                                        occupied
                                                            ? tExtra(
                                                                  "pinRequiredSuffix",
                                                              )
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
                                                        ? tExtra("mergeAction")
                                                        : sectionHandoff
                                                          ? tExtra(
                                                                "handoffAction",
                                                            )
                                                          : tExtra(
                                                                "moveAction",
                                                            )}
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
                                {tExtra("loadingWaiters")}
                            </p>
                        ) : colleagues.length === 0 ? (
                            <p className="p-3 text-[12px] text-slate-gray">
                                {tExtra("noOtherWaitersClockedIn")}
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
                                                    {tExtra(
                                                        "clockedInPinRequired",
                                                    )}
                                                </p>
                                            </div>
                                            <span className="text-[11px] font-semibold text-brand">
                                                {tExtra("assignBtn")}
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
