"use client";

import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { useMemo, useState } from "react";
import {
    ArrowLeft,
    BedDouble,
    CheckCircle2,
    Plus,
    Receipt,
} from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useMyRoomsQuery,
    useOpenRoomSessionMutation,
} from "@/context/services/roomsApi";
import {
    useMarkOrderItemServedMutation,
    useRoomSessionOrdersQuery,
} from "@/context/services/ordersApi";
import {
    useCloseRoomSessionMutation,
    usePostBillToRoomFolioMutation,
    usePostRoomSessionToFolioMutation,
    useRequestRoomBillMutation,
    useRoomSessionBillQuery,
} from "@/context/services/billingApi";
import AddOrderMenu from "@/domains/floor/ui/AddOrderMenu";
import WaiterPaymentPanel from "@/domains/payments/ui/WaiterPaymentPanel";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { useAppSelector } from "@/context/hooks";

const KNOWN_SESSION_STATES = new Set([
    "OPEN",
    "BILL_REQUESTED",
    "BILL_GENERATED",
    "PAYMENT_PENDING",
    "PAID",
    "CLOSED",
    "AVAILABLE",
    "OCCUPIED",
    "CLEANING",
    "OOO",
    "RESERVED",
]);

const KNOWN_ORDER_STATES = new Set([
    "PENDING",
    "HELD",
    "FIRED",
    "SENT",
    "PREPARING",
    "COOKING",
    "READY",
    "SERVED",
    "CANCELLED",
]);

export default function WaiterRoomDetail({
    hotelRoomId,
}: {
    hotelRoomId: string;
}) {
    const t = useTranslations("waiter.rooms");
    const authSession = useAppSelector(state => state.identity.session);
    const rosterMode = authSession?.waiterFloorMode === "ROSTER";
    const clockedIn = Boolean(authSession?.shiftSessionId);
    const canWorkFloor = rosterMode || clockedIn;
    const polling = usePollingOptions("live");
    const { data: roomsRes, refetch: refetchRooms } = useMyRoomsQuery(
        undefined,
        polling,
    );
    const room = useMemo(
        () => roomsRes?.data?.find(r => r.hotelRoomId === hotelRoomId) ?? null,
        [roomsRes?.data, hotelRoomId],
    );
    const roomSessionId = room?.roomSessionId ?? null;
    const { data: ordersRes, refetch: refetchOrders } =
        useRoomSessionOrdersQuery(roomSessionId ?? "", {
            skip: !roomSessionId,
            ...polling,
        });
    const { data: billRes, refetch: refetchBill } = useRoomSessionBillQuery(
        roomSessionId ?? "",
        {
            skip: !roomSessionId,
            ...polling,
        },
    );
    const [openSession] = useOpenRoomSessionMutation();
    const [requestBill, { isLoading: requesting }] =
        useRequestRoomBillMutation();
    const [postSessionToFolio, { isLoading: postingSession }] =
        usePostRoomSessionToFolioMutation();
    const [postBillToFolio, { isLoading: postingBill }] =
        usePostBillToRoomFolioMutation();
    const [closeRoomSession, { isLoading: closing }] =
        useCloseRoomSessionMutation();
    const [markServed] = useMarkOrderItemServedMutation();
    const [menuOpen, setMenuOpen] = useState(false);

    const sessionVersion = ordersRes?.version ?? room?.sessionVersion ?? 1;
    const items = useMemo(
        () =>
            (ordersRes?.data ?? []).flatMap(order =>
                order.items.map(item => ({ ...item, orderId: order.orderId })),
            ),
        [ordersRes?.data],
    );

    const activeItems = useMemo(
        () => items.filter(i => i.state !== "CANCELLED"),
        [items],
    );
    const bill = billRes?.bill ?? null;
    const sessionStatus = room?.sessionStatus ?? null;
    const isPaid =
        sessionStatus === "PAID" ||
        bill?.status === "PAID" ||
        bill?.status === "CLOSED";
    const canCollectPayment = Boolean(
        bill &&
            roomSessionId &&
            (bill.status === "GENERATED" || bill.status === "PAYMENT_PENDING"),
    );
    const canPostToRoom = Boolean(
        roomSessionId &&
            !isPaid &&
            (canCollectPayment || activeItems.length > 0),
    );
    const canCloseSession = Boolean(
        roomSessionId &&
            (isPaid || (sessionStatus === "OPEN" && activeItems.length === 0)),
    );
    const canRequestBill = Boolean(
        roomSessionId &&
            !bill &&
            billRes?.billRequest?.status !== "PENDING" &&
            !isPaid &&
            activeItems.length > 0,
    );
    const posting = postingSession || postingBill;

    async function ensureSession() {
        if (roomSessionId || !room?.stayId) return roomSessionId;
        if (!canWorkFloor) {
            toast.error(t("clockInFirstToast"));
            return null;
        }
        const res = await openSession({ roomStayId: room.stayId }).unwrap();
        void refetchRooms();
        return res.data.roomSessionId;
    }

    async function onAddOrder() {
        try {
            const id = await ensureSession();
            if (!id) return;
            setMenuOpen(true);
        } catch (err) {
            toast.fromUnknown(err, t("openSessionShortFailed"));
        }
    }

    async function onRequestBill() {
        if (!roomSessionId) {
            toast.error(t("noOpenSessionToast"));
            return;
        }
        try {
            await requestBill({
                roomSessionId,
                expectedRoomSessionVersion: sessionVersion,
            }).unwrap();
            toast.success(t("billRequestedToast"));
            void refetchBill();
            void refetchRooms();
        } catch (err) {
            toast.fromUnknown(err, t("billRequestFailed"));
        }
    }

    async function onChargeToRoom() {
        if (!room || !roomSessionId) return;
        const ok = window.confirm(
            t("chargeToRoomConfirm", {
                room: room.roomNumber,
                guest: room.guestName || t("theGuestFallback"),
            }),
        );
        if (!ok) return;
        try {
            const res = bill
                ? await postBillToFolio(bill.billId).unwrap()
                : await postSessionToFolio(roomSessionId).unwrap();
            toast.success(
                t("chargedFolioToast", {
                    amount: formatEtb(Number(res.data.amountPosted)),
                    room: res.data.roomNumber,
                }),
            );
            void refetchRooms();
            void refetchOrders();
            void refetchBill();
        } catch (err) {
            toast.fromUnknown(err, t("chargeFolioFailed"));
        }
    }

    async function onCloseSession() {
        if (!roomSessionId) return;
        try {
            await closeRoomSession(roomSessionId).unwrap();
            toast.success(t("sessionClosedToast"));
            void refetchRooms();
        } catch (err) {
            toast.fromUnknown(err, t("closeSessionFailed"));
        }
    }

    if (!room) {
        return (
            <div className="space-y-4 pb-12">
                <Link
                    href="/waiter/rooms"
                    className="inline-flex items-center gap-1 text-[13px] text-slate-gray"
                >
                    <ArrowLeft className="h-4 w-4" /> {t("backToRooms")}
                </Link>
                <p className="text-[14px] text-slate-gray">
                    {t("roomNotFound")}
                </p>
            </div>
        );
    }

    const sessionLabel = room.sessionStatus
        ? KNOWN_SESSION_STATES.has(room.sessionStatus)
            ? t(`sessionStates.${room.sessionStatus}`)
            : room.sessionStatus
        : t("noSession");

    return (
        <div className="space-y-6 pb-12">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <Link
                        href="/waiter/rooms"
                        className="mb-2 inline-flex items-center gap-1 text-[13px] text-slate-gray"
                    >
                        <ArrowLeft className="h-4 w-4" /> {t("roomsBreadcrumb")}
                    </Link>
                    <h1 className="text-[22px] font-semibold tracking-tight">
                        {t("roomHeading", { room: room.roomNumber })}
                    </h1>
                    <p className="text-[13px] text-slate-gray">
                        {[room.guestName, sessionLabel]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {!isPaid && !bill && room.stayId && (
                        <Button
                            type="button"
                            onClick={onAddOrder}
                            className="gap-1.5"
                        >
                            <Plus className="h-4 w-4" /> {t("addOrder")}
                        </Button>
                    )}
                    {canRequestBill && (
                        <Button
                            type="button"
                            variant="outline"
                            disabled={requesting}
                            onClick={onRequestBill}
                            className="gap-1.5"
                        >
                            <Receipt className="h-4 w-4" />
                            {requesting
                                ? t("requestingBill")
                                : t("requestBill")}
                        </Button>
                    )}
                    {canPostToRoom && (
                        <Button
                            type="button"
                            variant="outline"
                            disabled={posting}
                            onClick={onChargeToRoom}
                            className="gap-1.5 border-brand/40 bg-brand-soft text-brand hover:bg-brand/15"
                        >
                            <BedDouble className="h-4 w-4" />
                            {posting ? t("postingToRoom") : t("chargeToRoom")}
                        </Button>
                    )}
                    {canCloseSession && (
                        <Button
                            type="button"
                            disabled={closing}
                            onClick={onCloseSession}
                            className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                        >
                            <CheckCircle2 className="h-4 w-4" />
                            {closing
                                ? t("closingSession")
                                : t("closeRoomSession")}
                        </Button>
                    )}
                </div>
            </div>

            {billRes?.billRequest && !bill ? (
                <div className="rounded-xl border border-amber-300/60 bg-amber-50/70 px-4 py-3 text-[13px] text-amber-900 dark:border-amber-700/40 dark:bg-amber-950/30 dark:text-amber-200">
                    {t("billRequestTitle")} ·{" "}
                    <strong>{billRes.billRequest.status}</strong>{" "}
                    {t("billRequestWaiting")}{" "}
                    <strong>{t("chargeToRoom")}</strong>{" "}
                    {t("billRequestSuffix")}
                </div>
            ) : null}

            {isPaid && roomSessionId ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300/60 bg-emerald-50/70 px-4 py-3 text-[13px] text-emerald-900 dark:border-emerald-700/40 dark:bg-emerald-950/30 dark:text-emerald-200">
                    <span>
                        <CheckCircle2 className="mr-1.5 inline size-4" />
                        {t("billPaidPrefix")}
                        {bill
                            ? t("billPaidBillInfo", {
                                  billNumber: bill.billNumber,
                                  total: formatEtb(Number(bill.total)),
                              })
                            : ""}
                        {t("billPaidSuffix")}
                    </span>
                </div>
            ) : null}

            {canCollectPayment && bill && roomSessionId ? (
                <section className="rounded-2xl border border-hairline bg-card p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hairline pb-3">
                        <div>
                            <h2 className="text-[14px] font-semibold">
                                {t("collectNowHeading", {
                                    billNumber: bill.billNumber,
                                })}
                            </h2>
                            <p className="text-[12px] text-slate-gray">
                                {t("collectNowTotalPrefix", {
                                    total: formatEtb(Number(bill.total)),
                                })}{" "}
                                <strong>{t("chargeToRoom")}</strong>{" "}
                                {t("collectNowSuffix")}
                            </p>
                        </div>
                    </div>
                    <WaiterPaymentPanel
                        bill={bill}
                        tableSessionId={roomSessionId}
                        onSuccess={() => {
                            void refetchBill();
                            void refetchRooms();
                        }}
                    />
                </section>
            ) : null}

            <section className="space-y-2">
                <h2 className="text-[15px] font-semibold">
                    {t("itemsHeading")}
                </h2>
                {items.length === 0 ? (
                    <p className="text-[13px] text-slate-gray">
                        {t("noOrdersYet")}
                    </p>
                ) : (
                    <ul className="divide-y divide-hairline border-y border-hairline">
                        {items.map(item => (
                            <li
                                key={item.orderItemId}
                                className="flex items-center justify-between gap-3 py-3"
                            >
                                <div>
                                    <p className="text-[14px] font-medium">
                                        {item.quantity}× {item.itemName}
                                    </p>
                                    <p className="text-[12px] text-slate-gray">
                                        {KNOWN_ORDER_STATES.has(item.state)
                                            ? t(`orderItemStates.${item.state}`)
                                            : item.state}{" "}
                                        · {item.stationName}
                                    </p>
                                </div>
                                {item.state === "READY" ? (
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={async () => {
                                            try {
                                                await markServed({
                                                    orderItemId:
                                                        item.orderItemId,
                                                    expectedVersion:
                                                        item.version,
                                                    tableSessionId:
                                                        roomSessionId ?? "",
                                                }).unwrap();
                                                void refetchOrders();
                                            } catch (err) {
                                                toast.fromUnknown(
                                                    err,
                                                    t("markServedFailed"),
                                                );
                                            }
                                        }}
                                    >
                                        {t("servedBtn")}
                                    </Button>
                                ) : null}
                            </li>
                        ))}
                    </ul>
                )}
            </section>

            {menuOpen && roomSessionId ? (
                <AddOrderMenu
                    roomSessionId={roomSessionId}
                    expectedVersion={sessionVersion}
                    tableLabel={t("roomHeading", { room: room.roomNumber })}
                    onClose={() => {
                        setMenuOpen(false);
                        void refetchOrders();
                        void refetchRooms();
                    }}
                />
            ) : null}
        </div>
    );
}
