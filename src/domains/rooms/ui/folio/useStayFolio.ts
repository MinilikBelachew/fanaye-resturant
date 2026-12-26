"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
    useAddFolioChargeMutation,
    useRecordStayPaymentMutation,
    useStayFolioQuery,
    useVoidFolioChargeMutation,
    useVoidStayPaymentMutation,
    type RoomPaymentStage,
} from "@/context/services/roomsApi";
import {
    useCloseRoomSessionMutation,
    usePostRoomSessionToFolioMutation,
} from "@/context/services/billingApi";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { draftToPaymentInput, emptyPaymentDraft } from "../RoomPaymentFields";

/** Query, inline form state, and action handlers for StayFolioSheet. */
export function useStayFolio(stayId: string | null) {
    const t = useTranslations("rooms");
    const { data, isLoading, isFetching, refetch } = useStayFolioQuery(
        stayId ?? "",
        { skip: !stayId },
    );
    const [recordPayment, { isLoading: paying }] =
        useRecordStayPaymentMutation();
    const [voidPayment] = useVoidStayPaymentMutation();
    const [addCharge, { isLoading: addingCharge }] =
        useAddFolioChargeMutation();
    const [voidCharge] = useVoidFolioChargeMutation();
    const [postSessionToFolio, { isLoading: postingFood }] =
        usePostRoomSessionToFolioMutation();
    const [closeRoomSession, { isLoading: closingSession }] =
        useCloseRoomSessionMutation();

    const [activeForm, setActiveForm] = useState<
        "none" | "payment" | "refund" | "charge"
    >("none");
    const [payDraft, setPayDraft] = useState(() => emptyPaymentDraft());
    const [chargeType, setChargeType] = useState<
        "EXTRA" | "LATE_CHECKOUT" | "DISCOUNT"
    >("EXTRA");
    const [chargeDesc, setChargeDesc] = useState("");
    const [chargeQty, setChargeQty] = useState("1");
    const [chargeUnit, setChargeUnit] = useState("");
    const [showReceipt, setShowReceipt] = useState(false);
    const [showEdit, setShowEdit] = useState(false);

    useEffect(() => {
        setActiveForm("none");
        setShowReceipt(false);
        setShowEdit(false);
    }, [stayId]);

    const folio = data?.data;
    const stay = folio?.stay;
    const totals = folio?.totals;
    const isEditable =
        stay?.status === "IN_HOUSE" || stay?.status === "RESERVED";

    function openPayForm(mode: "payment" | "refund") {
        const defaultAmt =
            mode === "payment" && totals && totals.balanceRemaining > 0.01
                ? String(totals.balanceRemaining)
                : mode === "refund" && totals && totals.balanceRemaining < -0.01
                  ? String(Math.abs(totals.balanceRemaining))
                  : "";
        setPayDraft(emptyPaymentDraft(defaultAmt));
        setActiveForm(mode);
    }

    async function handleRecordPayment(e: React.FormEvent) {
        e.preventDefault();
        if (!stay) return;
        const stage: RoomPaymentStage =
            activeForm === "refund"
                ? "REFUND"
                : stay.status === "RESERVED"
                  ? "DEPOSIT"
                  : "PARTIAL";
        const payload = draftToPaymentInput(payDraft, stage);
        if (!payload) {
            toast.error(t("folio.enterValidPaymentError"));
            return;
        }
        try {
            await recordPayment({ stayId: stay.id, ...payload }).unwrap();
            toast.success(
                activeForm === "refund"
                    ? t("folio.refundRecorded")
                    : t("folio.paymentRecorded"),
            );
            setActiveForm("none");
            setPayDraft(emptyPaymentDraft());
        } catch (err) {
            toast.fromUnknown(err, t("folio.couldNotRecordPayment"));
        }
    }

    async function handleAddCharge(e: React.FormEvent) {
        e.preventDefault();
        if (!stay) return;
        const unit = Number(chargeUnit);
        const qty = Number(chargeQty) || 1;
        if (!chargeDesc.trim() || !Number.isFinite(unit) || unit <= 0) {
            toast.error(t("folio.enterDescPositiveAmountError"));
            return;
        }
        try {
            await addCharge({
                stayId: stay.id,
                chargeType,
                description: chargeDesc.trim(),
                quantity: qty,
                unitAmount: unit,
            }).unwrap();
            toast.success(
                chargeType === "DISCOUNT"
                    ? t("folio.creditApplied")
                    : t("folio.chargeAdded"),
            );
            setChargeDesc("");
            setChargeQty("1");
            setChargeUnit("");
            setActiveForm("none");
        } catch (err) {
            toast.fromUnknown(err, t("folio.couldNotAddCharge"));
        }
    }

    async function handleVoidCharge(chargeId: string, desc: string) {
        if (!stay) return;
        const reason = window.prompt(t("folio.voidChargePrompt", { desc }));
        if (!reason || reason.trim().length < 2) return;
        try {
            await voidCharge({
                stayId: stay.id,
                chargeId,
                reason: reason.trim(),
            }).unwrap();
            toast.success(t("folio.chargeVoided"));
        } catch (err) {
            toast.fromUnknown(err, t("folio.couldNotVoidCharge"));
        }
    }

    async function handleVoidPayment(paymentId: string, amount: number) {
        if (!stay) return;
        const reason = window.prompt(
            t("folio.voidPaymentPrompt", { amount: formatEtb(amount) }),
        );
        if (!reason || reason.trim().length < 2) return;
        try {
            await voidPayment({
                stayId: stay.id,
                paymentId,
                reason: reason.trim(),
            }).unwrap();
            toast.success(t("folio.paymentVoided"));
        } catch (err) {
            toast.fromUnknown(err, t("folio.couldNotVoidPayment"));
        }
    }

    async function handlePostSession(sessionId: string) {
        try {
            const res = await postSessionToFolio(sessionId).unwrap();
            toast.success(
                t("folio.postedToFolio", {
                    amount: formatEtb(Number(res.data.amountPosted)),
                    room: res.data.roomNumber,
                }),
            );
            void refetch();
        } catch (err) {
            toast.fromUnknown(err, t("folio.couldNotPostFolio"));
        }
    }

    async function handleCloseSession(sessionId: string) {
        try {
            await closeRoomSession(sessionId).unwrap();
            toast.success(t("folio.roomSessionClosed"));
            void refetch();
        } catch (err) {
            toast.fromUnknown(err, t("folio.couldNotCloseSession"));
        }
    }

    return {
        folio,
        stay,
        totals,
        isEditable,
        isLoading,
        isFetching,
        paying,
        addingCharge,
        postingFood,
        closingSession,
        activeForm,
        setActiveForm,
        payDraft,
        setPayDraft,
        chargeType,
        setChargeType,
        chargeDesc,
        setChargeDesc,
        chargeQty,
        setChargeQty,
        chargeUnit,
        setChargeUnit,
        showReceipt,
        setShowReceipt,
        showEdit,
        setShowEdit,
        openPayForm,
        handleRecordPayment,
        handleAddCharge,
        handleVoidCharge,
        handleVoidPayment,
        handlePostSession,
        handleCloseSession,
    };
}

export type StayFolioState = ReturnType<typeof useStayFolio>;
