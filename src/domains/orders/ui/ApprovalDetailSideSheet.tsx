"use client";

import { useEffect, useState } from "react";
import {
    Check,
    Clock3,
    LayoutGrid,
    Replace,
    ShoppingBag,
    UserRound,
    UtensilsCrossed,
    X,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
    type OrderAdjustmentDisposition,
    useApprovalDetailQuery,
    useApproveCancellationRequestMutation,
    useApproveChangeRequestMutation,
    useRejectCancellationRequestMutation,
    useRejectChangeRequestMutation,
    type ApprovalQueueItem,
} from "@/context/services/ordersApi";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

function formatChangeValue(value: unknown): string {
    if (value == null || value === "") return "—";
    if (
        typeof value === "string" ||
        typeof value === "number" ||
        typeof value === "boolean"
    ) {
        return String(value);
    }
    if (Array.isArray(value)) {
        return value.map(formatChangeValue).filter(Boolean).join(", ");
    }
    if (typeof value === "object") {
        return JSON.stringify(value);
    }
    return String(value);
}

function statusTone(
    status: string,
): "warning" | "success" | "danger" | "secondary" {
    switch (status) {
        case "PENDING":
            return "warning";
        case "APPROVED":
        case "APPLIED":
            return "success";
        case "REJECTED":
            return "danger";
        default:
            return "secondary";
    }
}

export default function ApprovalDetailSideSheet({
    item,
    onClose,
    onDecided,
}: {
    item: ApprovalQueueItem | null;
    onClose: () => void;
    onDecided?: () => void;
}) {
    const t = useTranslations("managerApprovals");
    const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
    const [decisionNote, setDecisionNote] = useState("");
    const [disposition, setDisposition] =
        useState<OrderAdjustmentDisposition>("NOT_COOKED");

    const { data, isFetching, refetch } = useApprovalDetailQuery(
        {
            type: item?.type ?? "CANCELLATION",
            requestId: item?.requestId ?? "",
        },
        { skip: !item },
    );

    const [approveCancel] = useApproveCancellationRequestMutation();
    const [rejectCancel] = useRejectCancellationRequestMutation();
    const [approveChange] = useApproveChangeRequestMutation();
    const [rejectChange] = useRejectChangeRequestMutation();

    useEffect(() => {
        setDecisionNote("");
        setDisposition("NOT_COOKED");
        setBusy(null);
    }, [item?.requestId]);

    useEffect(() => {
        if (!item) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !busy) {
                onClose();
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [item, busy, onClose]);

    if (!item) return null;

    const detail = data?.data ?? item;
    const isPending = detail.status === "PENDING";
    const isQtyReduction = Boolean(
        detail.requestedChange && "newQuantity" in detail.requestedChange,
    );
    const needsDisposition = detail.type === "CANCELLATION" || isQtyReduction;
    const changeEntries = detail.requestedChange
        ? Object.entries(detail.requestedChange).filter(
              ([, value]) => value != null && value !== "",
          )
        : [];

    function itemStateLabel(state: string) {
        const key = `itemStates.${state}` as "itemStates.QUEUED";
        if (t.has(key)) return t(key);
        return state.replaceAll("_", " ");
    }

    async function handleDecide(decision: "approve" | "reject") {
        if (!isPending) return;
        setBusy(decision);
        const trimmedNote = decisionNote.trim();
        try {
            if (detail.type === "CANCELLATION") {
                if (decision === "approve") {
                    await approveCancel({
                        requestId: detail.requestId,
                        expectedOrderItemVersion: detail.itemVersion,
                        disposition,
                        ...(trimmedNote ? { decisionReason: trimmedNote } : {}),
                    }).unwrap();
                } else {
                    await rejectCancel({
                        requestId: detail.requestId,
                        expectedOrderItemVersion: detail.itemVersion,
                        decisionReason: trimmedNote || "Rejected",
                    }).unwrap();
                }
            } else if (decision === "approve") {
                await approveChange({
                    requestId: detail.requestId,
                    expectedOrderItemVersion: detail.itemVersion,
                    ...(isQtyReduction ? { disposition } : {}),
                    ...(trimmedNote ? { decisionReason: trimmedNote } : {}),
                }).unwrap();
            } else {
                await rejectChange({
                    requestId: detail.requestId,
                    expectedOrderItemVersion: detail.itemVersion,
                    decisionReason: trimmedNote || "Rejected",
                }).unwrap();
            }

            toast.success(
                decision === "approve"
                    ? t("toastApproved")
                    : t("toastRejected"),
                detail.itemName,
            );
            void refetch();
            onDecided?.();
            onClose();
        } catch (err) {
            toast.fromUnknown(
                err,
                decision === "approve"
                    ? t("toastApproveError")
                    : t("toastRejectError"),
            );
        } finally {
            setBusy(null);
        }
    }

    const tableLabel = detail.tableDisplayNumber
        ? `#${detail.tableDisplayNumber}`
        : detail.tableDisplayName;

    return (
        <div className="fixed inset-0 z-50">
            <button
                type="button"
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                aria-label={t("closeSheet")}
                onClick={() => !busy && onClose()}
            />

            <aside className="absolute inset-y-0 right-0 z-10 flex h-full w-[32rem] max-w-[calc(100vw-1rem)] flex-col border-l border-hairline bg-background shadow-2xl animate-in slide-in-from-right duration-300">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
                    <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                            <Badge
                                variant={
                                    detail.type === "CANCELLATION"
                                        ? "danger"
                                        : "warning"
                                }
                                className="rounded-full"
                            >
                                {detail.type === "CANCELLATION" ? (
                                    <UtensilsCrossed className="mr-1 size-3" />
                                ) : (
                                    <Replace className="mr-1 size-3" />
                                )}
                                {detail.type === "CANCELLATION"
                                    ? t("typeCancellation")
                                    : t("typeChange")}
                            </Badge>
                            <Badge
                                variant={statusTone(detail.status)}
                                className="rounded-full"
                            >
                                {t.has(
                                    `status.${detail.status}` as "status.PENDING",
                                )
                                    ? t(
                                          `status.${detail.status}` as "status.PENDING",
                                      )
                                    : detail.status}
                            </Badge>
                            {isFetching ? (
                                <RestorchSpinner className="size-3.5 text-slate-gray" />
                            ) : null}
                        </div>
                        <h2 className="text-base font-bold text-foreground">
                            {detail.type === "CANCELLATION"
                                ? t("prefixCancel")
                                : t("prefixChange")}{" "}
                            {detail.itemName}
                        </h2>
                        <p className="text-xs text-slate-gray">
                            {t("detailDesc", {
                                table: tableLabel,
                                station: detail.stationName,
                            })}
                        </p>
                    </div>

                    <button
                        type="button"
                        onClick={() => !busy && onClose()}
                        aria-label={t("closeSheet")}
                        className="rounded-xl p-2 text-slate-gray hover:bg-secondary hover:text-foreground transition-colors"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
                    {/* Summary Metrics Grid */}
                    <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-xl border border-hairline bg-secondary/20 px-3.5 py-2.5">
                            <p className="text-[11px] text-slate-gray flex items-center gap-1.5">
                                <ShoppingBag className="size-3" />
                                {t("cardQty")}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold tabular-nums">
                                {detail.quantity}× ·{" "}
                                {formatEtb(Number(detail.unitPrice))}
                            </p>
                        </div>
                        <div className="rounded-xl border border-hairline bg-secondary/20 px-3.5 py-2.5">
                            <p className="text-[11px] text-slate-gray">
                                {t("cardLineTotal")}
                            </p>
                            <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                                {formatEtb(Number(detail.lineTotal))}
                            </p>
                        </div>
                        <div className="rounded-xl border border-hairline bg-secondary/20 px-3.5 py-2.5">
                            <p className="text-[11px] text-slate-gray flex items-center gap-1.5">
                                <LayoutGrid className="size-3" />
                                {t("cardTable")}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold">
                                {tableLabel}
                            </p>
                        </div>
                        <div className="rounded-xl border border-hairline bg-secondary/20 px-3.5 py-2.5">
                            <p className="text-[11px] text-slate-gray">
                                {t("cardStation")}
                            </p>
                            <p className="mt-0.5 text-sm font-semibold truncate">
                                {detail.stationName}
                            </p>
                        </div>
                    </div>

                    {/* Request Metadata */}
                    <section className="rounded-2xl border border-hairline bg-card p-4 space-y-3">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-gray">
                            {t("sectionRequest")}
                        </h3>
                        <dl className="divide-y divide-hairline text-xs">
                            <div className="flex items-center justify-between py-2 first:pt-0">
                                <dt className="text-slate-gray flex items-center gap-1.5">
                                    <UserRound className="size-3.5" />
                                    {t("requestedByLabel")}
                                </dt>
                                <dd className="font-semibold text-foreground">
                                    {detail.requestedByName}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between py-2">
                                <dt className="text-slate-gray flex items-center gap-1.5">
                                    <Clock3 className="size-3.5" />
                                    {t("requestedAtLabel")}
                                </dt>
                                <dd className="font-medium text-foreground">
                                    {new Date(
                                        detail.requestedAt,
                                    ).toLocaleString()}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between py-2">
                                <dt className="text-slate-gray">
                                    {t("stateAtRequest")}
                                </dt>
                                <dd className="font-medium text-foreground">
                                    {itemStateLabel(detail.stateAtRequest)}
                                </dd>
                            </div>
                            <div className="flex items-center justify-between py-2 last:pb-0">
                                <dt className="text-slate-gray">
                                    {t("currentState")}
                                </dt>
                                <dd className="font-medium text-foreground">
                                    {itemStateLabel(detail.itemState)}
                                </dd>
                            </div>
                        </dl>

                        {detail.reason ? (
                            <div className="rounded-xl bg-secondary/30 px-3.5 py-2.5 space-y-1">
                                <p className="text-[11px] font-medium text-slate-gray">
                                    {t("reason")}
                                </p>
                                <p className="text-xs text-foreground leading-relaxed">
                                    {detail.reason}
                                </p>
                            </div>
                        ) : null}

                        {detail.specialInstruction ? (
                            <div className="rounded-xl bg-secondary/30 px-3.5 py-2.5 space-y-1">
                                <p className="text-[11px] font-medium text-slate-gray">
                                    {t("specialInstruction")}
                                </p>
                                <p className="text-xs text-foreground leading-relaxed">
                                    {detail.specialInstruction}
                                </p>
                            </div>
                        ) : null}
                    </section>

                    {/* Requested Dish / Modifier Change Details */}
                    {detail.type === "CHANGE" && changeEntries.length > 0 ? (
                        <section className="rounded-2xl border border-hairline bg-card p-4 space-y-2.5">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-gray">
                                {t("sectionChange")}
                            </h3>
                            <dl className="divide-y divide-hairline text-xs">
                                {changeEntries.map(([k, val]) => (
                                    <div
                                        key={k}
                                        className="flex items-start justify-between gap-4 py-2 first:pt-0 last:pb-0"
                                    >
                                        <dt className="text-slate-gray capitalize">
                                            {t.has(`changeFields.${k}`)
                                                ? t(`changeFields.${k}`)
                                                : k
                                                      .replace(
                                                          /([A-Z])/g,
                                                          " $1",
                                                      )
                                                      .toLowerCase()}
                                        </dt>
                                        <dd className="font-semibold text-foreground text-right">
                                            {formatChangeValue(val)}
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ) : null}

                    {/* Decision Section */}
                    <section className="rounded-2xl border border-hairline bg-card p-4 space-y-3">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-gray">
                            {t("sectionDecision")}
                        </h3>
                        {isPending ? (
                            <div className="space-y-3">
                                {needsDisposition ? (
                                    <div className="space-y-1.5">
                                        <p className="text-[11px] font-medium text-foreground">
                                            Kitchen &amp; Inventory Handling
                                        </p>
                                        <div className="grid grid-cols-1 gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDisposition("NOT_COOKED")
                                                }
                                                className={cn(
                                                    "rounded-xl border p-2.5 text-left transition-colors",
                                                    disposition === "NOT_COOKED"
                                                        ? "border-primary bg-primary/10"
                                                        : "border-hairline bg-background hover:bg-secondary/40",
                                                )}
                                            >
                                                <p className="text-xs font-semibold text-foreground">
                                                    Human / Key-in Error (Not
                                                    Cooked)
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                    Reduces bill, payment &amp;
                                                    F&amp;B sold, and returns
                                                    ingredients to stock.
                                                </p>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setDisposition(
                                                        "COOKED_WASTE",
                                                    )
                                                }
                                                className={cn(
                                                    "rounded-xl border p-2.5 text-left transition-colors",
                                                    disposition ===
                                                        "COOKED_WASTE"
                                                        ? "border-amber-500 bg-amber-500/10"
                                                        : "border-hairline bg-background hover:bg-secondary/40",
                                                )}
                                            >
                                                <p className="text-xs font-semibold text-foreground">
                                                    Actually Cooked by Mistake
                                                    (Waste)
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-muted-foreground">
                                                    Reduces customer bill, keeps
                                                    inventory depleted, and logs
                                                    F&amp;B waste.
                                                </p>
                                            </button>
                                        </div>
                                    </div>
                                ) : null}
                                <p className="text-xs text-slate-gray leading-relaxed">
                                    {t("pendingHint")}
                                </p>
                                <Textarea
                                    value={decisionNote}
                                    onChange={e =>
                                        setDecisionNote(e.target.value)
                                    }
                                    placeholder={t("decisionNotePlaceholder")}
                                    rows={2}
                                    className="text-xs"
                                    disabled={Boolean(busy)}
                                />
                            </div>
                        ) : (
                            <dl className="divide-y divide-hairline text-xs">
                                {detail.decidedByName ? (
                                    <div className="flex items-center justify-between py-2 first:pt-0">
                                        <dt className="text-slate-gray">
                                            {t("decidedBy")}
                                        </dt>
                                        <dd className="font-semibold text-foreground">
                                            {detail.decidedByName}
                                        </dd>
                                    </div>
                                ) : null}
                                {detail.decidedAt ? (
                                    <div className="flex items-center justify-between py-2">
                                        <dt className="text-slate-gray">
                                            {t("decidedAt")}
                                        </dt>
                                        <dd className="font-medium text-foreground">
                                            {new Date(
                                                detail.decidedAt,
                                            ).toLocaleString()}
                                        </dd>
                                    </div>
                                ) : null}
                                {detail.decisionReason ? (
                                    <div className="py-2 last:pb-0 space-y-1">
                                        <dt className="text-slate-gray">
                                            {t("decisionReason")}
                                        </dt>
                                        <dd className="font-medium text-foreground">
                                            {detail.decisionReason}
                                        </dd>
                                    </div>
                                ) : null}
                            </dl>
                        )}
                    </section>
                </div>

                {/* Sticky Footer */}
                <div className="flex items-center justify-between gap-2 border-t border-hairline bg-card/80 px-5 py-3.5">
                    {isPending ? (
                        <>
                            <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-9 flex-1 gap-1.5 rounded-full"
                                disabled={Boolean(busy)}
                                onClick={() => void handleDecide("reject")}
                            >
                                {busy === "reject" ? (
                                    <RestorchSpinner className="size-3.5" />
                                ) : (
                                    <X className="size-4" />
                                )}
                                {t("reject")}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                className="h-9 flex-1 gap-1.5 rounded-full"
                                disabled={Boolean(busy)}
                                onClick={() => void handleDecide("approve")}
                            >
                                {busy === "approve" ? (
                                    <RestorchSpinner className="size-3.5" />
                                ) : (
                                    <Check className="size-4" />
                                )}
                                {t("approve")}
                            </Button>
                        </>
                    ) : (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="ml-auto h-9 rounded-full px-5"
                            onClick={onClose}
                        >
                            {t("closeSheet")}
                        </Button>
                    )}
                </div>
            </aside>
        </div>
    );
}
