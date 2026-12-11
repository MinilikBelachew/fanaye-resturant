"use client";

import { useMemo, useState } from "react";
import {
    ArrowLeft,
    CheckCircle2,
    Phone,
    Plus,
    Receipt,
    XCircle,
} from "lucide-react";
import { useAppSelector } from "@/context/hooks";
import {
    useGenerateBillMutation,
    useOutsideOrderBillQuery,
    useRequestOutsideOrderBillMutation,
} from "@/context/services/billingApi";
import {
    useCloseOutsideOrderMutation,
    useGetOutsideOrderQuery,
} from "@/context/services/outsideOrdersApi";
import AddOrderMenu from "@/domains/floor/ui/AddOrderMenu";
import WaiterPaymentPanel from "@/domains/payments/ui/WaiterPaymentPanel";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { useRealtimePollMs } from "@/domains/notifications/application/useRealtimePollMs";
import { Button } from "@/components/ui/button";
import { Link, useRouter } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useTranslations } from "next-intl";

const ORDERABLE = new Set(["OPEN", "ACTIVE_ORDER"]);

function itemTone(state: string) {
    if (state === "READY" || state === "SERVED") {
        return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    }
    if (state === "CONFIRMED") {
        return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
    }
    if (
        state === "QUEUED" ||
        state === "ACKNOWLEDGED" ||
        state === "IN_PREPARATION"
    ) {
        return "bg-sky-500/15 text-sky-700 dark:text-sky-300";
    }
    if (state === "CANCELLED") {
        return "bg-secondary text-slate-gray line-through";
    }
    return "bg-secondary text-slate-gray";
}

function modifierSum(
    modifiers?: Array<{ priceDeltaSnapshot: string | number }>,
) {
    return (modifiers ?? []).reduce(
        (sum, mod) => sum + Number(mod.priceDeltaSnapshot || 0),
        0,
    );
}

export default function DispatcherCallDetail({
    outsideOrderId,
}: {
    outsideOrderId: string;
}) {
    const router = useRouter();
    const staff = useAppSelector(selectCurrentStaff);
    const t = useTranslations("waiter");
    const tDisp = useTranslations("dispatcher");
    const tCommon = useTranslations("common");
    const clockedIn = Boolean(
        useAppSelector(state => state.identity.session?.shiftSessionId),
    );
    const dispatcherCanGenerateBill = useAppSelector(
        state => state.identity.session?.dispatcherCanGenerateBill === true,
    );
    const membershipId = useAppSelector(
        state => state.identity.session?.staffMembershipId,
    );
    const pollMs = useRealtimePollMs(12_000);
    const {
        data: orderRes,
        isLoading,
        isError,
        refetch,
    } = useGetOutsideOrderQuery(outsideOrderId, { pollingInterval: pollMs });
    const { data: billData, refetch: refetchBill } = useOutsideOrderBillQuery(
        outsideOrderId,
        {
            skip: !orderRes?.data,
            pollingInterval: pollMs,
        },
    );
    const [closeOrder, { isLoading: closing }] = useCloseOutsideOrderMutation();
    const [requestBill, { isLoading: requesting }] =
        useRequestOutsideOrderBillMutation();
    const [generateBill, { isLoading: generating }] = useGenerateBillMutation();
    const [menuOpen, setMenuOpen] = useState(false);
    const [error, setError] = useState("");

    const order = orderRes?.data;
    const bill = billData?.bill ?? null;
    const pendingRequest = billData?.billRequest ?? null;
    const sessionVersion =
        billData?.outsideOrder.version ?? order?.version ?? 1;
    const sessionStatus =
        billData?.outsideOrder.status ?? order?.status ?? "OPEN";
    const mine = Boolean(
        order && membershipId && order.createdBy.id === membershipId,
    );
    const canOrder =
        mine &&
        ORDERABLE.has(sessionStatus) &&
        !bill &&
        !pendingRequest &&
        sessionStatus !== "CLOSED";

    const allItems = useMemo(
        () => (order?.orders ?? []).flatMap(ticket => ticket.items),
        [order],
    );
    const queuedCount = allItems.filter(item =>
        ["QUEUED", "CONFIRMED"].includes(item.state),
    ).length;
    const cookingCount = allItems.filter(item =>
        ["ACKNOWLEDGED", "IN_PREPARATION"].includes(item.state),
    ).length;
    const readyCount = allItems.filter(item => item.state === "READY").length;
    const runningTotal = useMemo(
        () =>
            allItems.reduce(
                (sum, item) =>
                    item.state === "CANCELLED"
                        ? sum
                        : sum +
                          (Number(item.priceSnapshot) +
                              modifierSum(item.modifiers)) *
                              item.quantity,
                0,
            ),
        [allItems],
    );

    const billPaid =
        bill?.status === "PAID" ||
        bill?.status === "CLOSED" ||
        sessionStatus === "PAID";
    const canCloseEmpty =
        allItems.length === 0 &&
        (sessionStatus === "OPEN" || sessionStatus === "ACTIVE_ORDER");
    // Close after bill exists even if unpaid (weekly delivery settle later).
    const canCloseWithBill = Boolean(bill) && sessionStatus !== "CLOSED";
    const canClose = mine && (canCloseEmpty || canCloseWithBill);

    const step = bill || billPaid ? 3 : allItems.length > 0 ? 2 : 1;

    async function onBillAndPay() {
        setError("");
        try {
            let billRequestId = pendingRequest?.billRequestId;
            let version = sessionVersion;
            if (!billRequestId) {
                const created = await requestBill({
                    outsideOrderId,
                    expectedOutsideOrderVersion: version,
                }).unwrap();
                billRequestId = created.billRequestId;
                version = created.outsideOrder.version;
            }
            if (!dispatcherCanGenerateBill) {
                toast.success(tDisp("billRequestedCashier"));
                void refetch();
                void refetchBill();
                return;
            }
            await generateBill({
                billRequestId,
                expectedOutsideOrderVersion: version,
                outsideOrderId,
            }).unwrap();
            toast.success(tDisp("billReady"));
            void refetch();
            void refetchBill();
        } catch (err) {
            const message = dispatcherCanGenerateBill
                ? tDisp("couldNotGenerateBill")
                : tDisp("couldNotRequestBill");
            setError(message);
            toast.fromUnknown(err, message);
        }
    }

    async function onClose() {
        setError("");
        try {
            await closeOrder(outsideOrderId).unwrap();
            toast.success(tDisp("callClosed"));
            router.push("/dispatcher");
        } catch (err) {
            const message = tDisp("couldNotCloseCall");
            setError(message);
            toast.fromUnknown(err, message);
        }
    }

    if (isLoading) {
        return (
            <div className="space-y-3">
                <div className="h-8 w-40 animate-pulse rounded-lg bg-secondary" />
                <div className="h-28 animate-pulse rounded-3xl bg-secondary" />
                <div className="h-64 animate-pulse rounded-3xl bg-secondary" />
            </div>
        );
    }

    if (isError || !order) {
        return (
            <div className="space-y-4">
                <Link
                    href="/dispatcher"
                    className="inline-flex items-center gap-2 text-[14px] text-slate-gray"
                >
                    <ArrowLeft className="size-4" /> {tCommon("back")}
                </Link>
                <p className="text-[14px] text-destructive">
                    {tDisp("callNotFound")}
                </p>
            </div>
        );
    }

    const label =
        order.customerName?.trim() ||
        order.destinationName ||
        tDisp("callPickup");
    const isClosed = order.status === "CLOSED";

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <Link
                        href="/dispatcher"
                        className="mb-2 inline-flex items-center gap-1.5 text-[13px] text-slate-gray hover:text-foreground"
                    >
                        <ArrowLeft className="size-3.5" /> {tDisp("board")}
                    </Link>
                    <h1 className="text-[26px] font-semibold tracking-tight">
                        {label}
                    </h1>
                    <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-gray">
                        <span className="inline-flex items-center gap-1">
                            <Phone className="size-3.5" />
                            {order.customerPhone || tDisp("noPhone")}
                        </span>
                        <span>· {order.destinationName}</span>
                    </p>
                </div>
                <div className="rounded-2xl border border-hairline bg-card px-4 py-2.5 text-right">
                    <p className="text-[11px] font-medium tracking-wide text-slate-gray uppercase">
                        {tCommon("total")}
                    </p>
                    <p className="text-[20px] font-semibold tracking-tight">
                        {formatEtb(bill ? Number(bill.total) : runningTotal)}
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
                {[
                    { n: 1, label: "Order" },
                    { n: 2, label: "Kitchen" },
                    { n: 3, label: "Pay" },
                ].map(s => (
                    <div
                        key={s.n}
                        className={cn(
                            "rounded-2xl border px-3 py-2 text-center text-[12px] font-semibold",
                            step >= s.n
                                ? "border-primary/30 bg-primary/10 text-primary"
                                : "border-hairline bg-card text-slate-gray",
                        )}
                    >
                        {s.n}. {s.label}
                    </div>
                ))}
            </div>

            {!clockedIn ? (
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-[13px]">
                    Clock in on Shift before ordering or collecting payment.
                </div>
            ) : null}
            {error ? (
                <div className="rounded-2xl border border-destructive-border bg-destructive-soft px-4 py-3 text-[13px] text-destructive">
                    {error}
                </div>
            ) : null}
            {!mine ? (
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/10 px-4 py-3 text-[13px]">
                    Another dispatcher owns this call.
                </div>
            ) : null}
            {isClosed ? (
                <div className="rounded-2xl border border-hairline bg-secondary/40 px-4 py-3 text-[13px]">
                    This call is closed
                    {bill && !billPaid
                        ? " — bill left unpaid for later settlement."
                        : "."}
                </div>
            ) : null}

            <div className="flex flex-wrap gap-2">
                {canOrder ? (
                    <Button
                        className="rounded-full"
                        onClick={() => setMenuOpen(true)}
                    >
                        <Plus className="size-4" />
                        Add items
                    </Button>
                ) : null}
                {!bill &&
                allItems.length > 0 &&
                mine &&
                !isClosed &&
                (dispatcherCanGenerateBill || !pendingRequest) ? (
                    <Button
                        variant="outline"
                        className="rounded-full"
                        disabled={requesting || generating || !clockedIn}
                        onClick={onBillAndPay}
                    >
                        <Receipt className="size-4" />
                        {requesting || generating
                            ? "Preparing…"
                            : dispatcherCanGenerateBill
                              ? "Generate bill"
                              : "Request bill"}
                    </Button>
                ) : null}
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
                <div className="space-y-3 lg:col-span-7">
                    <div className="flex items-center justify-between">
                        <h2 className="text-[15px] font-semibold">
                            {tCommon("items")}
                        </h2>
                        <p className="text-[12px] text-slate-gray">
                            {tDisp("itemsSummary", {
                                queued: queuedCount,
                                cooking: cookingCount,
                                ready: readyCount,
                            })}
                        </p>
                    </div>

                    {allItems.length === 0 ? (
                        <div className="rounded-3xl border border-dashed border-hairline px-5 py-10 text-center">
                            <p className="text-[15px] font-semibold">
                                No items yet
                            </p>
                            <p className="mt-1 text-[13px] text-slate-gray">
                                {t("openMenuToOrder")}
                            </p>
                            {canOrder ? (
                                <Button
                                    className="mt-4 rounded-full"
                                    onClick={() => setMenuOpen(true)}
                                >
                                    <Plus className="size-4" />
                                    Add items
                                </Button>
                            ) : null}
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {allItems.map(item => (
                                <div
                                    key={item.id}
                                    className="rounded-2xl border border-hairline bg-card px-4 py-3"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="text-[14px] font-medium">
                                                {item.quantity}×{" "}
                                                {item.itemNameSnapshot}
                                            </p>
                                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                                <span
                                                    className={cn(
                                                        "rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                                        itemTone(item.state),
                                                    )}
                                                >
                                                    {item.state.replaceAll(
                                                        "_",
                                                        " ",
                                                    )}
                                                </span>
                                            </div>
                                        </div>
                                        <p className="shrink-0 text-[13px] font-semibold">
                                            {formatEtb(
                                                (Number(item.priceSnapshot) +
                                                    modifierSum(
                                                        item.modifiers,
                                                    )) *
                                                    item.quantity,
                                            )}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="space-y-3 lg:col-span-5">
                    <div className="rounded-3xl border border-hairline bg-card p-4">
                        <h2 className="text-[15px] font-semibold">
                            {tDisp("payment")}
                        </h2>
                        <p className="mt-1 text-[12px] text-slate-gray">
                            {dispatcherCanGenerateBill
                                ? tDisp("paymentHintSelfBill")
                                : tDisp("paymentHintCashier")}
                        </p>

                        {bill ? (
                            <div className="mt-4 space-y-3">
                                <div className="flex items-center justify-between rounded-2xl bg-secondary/50 px-3 py-2.5 text-[13px]">
                                    <span className="font-medium text-slate-gray">
                                        Bill #{bill.billNumber}
                                    </span>
                                    <span className="font-semibold">
                                        {formatEtb(Number(bill.total))}
                                    </span>
                                </div>
                                {!billPaid ? (
                                    <WaiterPaymentPanel
                                        bill={bill}
                                        tableSessionId={outsideOrderId}
                                        onSuccess={() => {
                                            void refetchBill();
                                            void refetch();
                                        }}
                                    />
                                ) : null}
                            </div>
                        ) : pendingRequest && !dispatcherCanGenerateBill ? (
                            <p className="mt-4 rounded-2xl bg-amber-500/10 px-3 py-2.5 text-[13px] text-amber-800 dark:text-amber-200">
                                {tDisp("waitingCashierBill")}
                            </p>
                        ) : (
                            <Button
                                className="mt-4 h-11 w-full rounded-full"
                                disabled={
                                    !mine ||
                                    requesting ||
                                    generating ||
                                    allItems.length === 0 ||
                                    !clockedIn ||
                                    isClosed
                                }
                                onClick={onBillAndPay}
                            >
                                <Receipt className="size-4" />
                                {requesting || generating
                                    ? "Preparing bill…"
                                    : dispatcherCanGenerateBill
                                      ? "Generate bill & collect"
                                      : "Request bill for cashier"}
                            </Button>
                        )}

                        {canClose ? (
                            <Button
                                variant="outline"
                                className="mt-2 h-11 w-full rounded-full"
                                disabled={closing}
                                onClick={onClose}
                            >
                                {canCloseEmpty ? (
                                    <XCircle className="size-4" />
                                ) : (
                                    <CheckCircle2 className="size-4" />
                                )}
                                {closing
                                    ? "Closing…"
                                    : canCloseEmpty
                                      ? "Cancel empty call"
                                      : billPaid
                                        ? "Close paid call"
                                        : "Close call (bill unpaid OK)"}
                            </Button>
                        ) : null}

                        <p className="mt-3 text-[12px] text-slate-gray">
                            Dispatcher:{" "}
                            {order.createdBy.employeeDisplayName || staff?.name}
                        </p>
                    </div>
                </div>
            </div>

            {menuOpen ? (
                <AddOrderMenu
                    outsideOrderId={outsideOrderId}
                    expectedVersion={sessionVersion}
                    tableLabel={label}
                    variant="dispatcher"
                    onClose={() => {
                        setMenuOpen(false);
                        void refetch();
                    }}
                />
            ) : null}
        </div>
    );
}
