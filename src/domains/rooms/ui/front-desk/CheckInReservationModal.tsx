import { useState, useEffect } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useCheckInReservationMutation,
    type RoomStay,
} from "@/context/services/roomsApi";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import {
    draftToPaymentInput,
    emptyPaymentDraft,
    RoomPaymentFields,
} from "../RoomPaymentFields";
import { fmtShortTime, fmtShortDate } from "./formatStay";

export default function CheckInReservationModal({
    stay,
    onClose,
}: {
    stay: RoomStay | null;
    onClose: () => void;
}) {
    const t = useTranslations("rooms");
    const [checkInRes, { isLoading }] = useCheckInReservationMutation();
    const [collectNow, setCollectNow] = useState(false);
    const [payDraft, setPayDraft] = useState(() => emptyPaymentDraft());

    useEffect(() => {
        if (!stay) return;
        setCollectNow(false);
        setPayDraft(
            emptyPaymentDraft(
                stay.balanceRemaining > 0 ? String(stay.balanceRemaining) : "",
            ),
        );
    }, [stay]);

    if (!stay) return null;

    async function handleConfirm(e: React.FormEvent) {
        e.preventDefault();
        if (!stay) return;
        const payment = collectNow
            ? draftToPaymentInput(payDraft, "CHECK_IN")
            : undefined;
        if (collectNow && !payment) {
            toast.error(t("frontDesk.enterValidAmountError"));
            return;
        }
        try {
            await checkInRes({
                stayId: stay.id,
                body: { initialPayment: payment },
            }).unwrap();
            toast.success(
                t("frontDesk.checkedInToRoomToast", {
                    guest: stay.guestName,
                    room: stay.roomNumber,
                }),
            );
            onClose();
        } catch (err) {
            toast.fromUnknown(err, t("frontDesk.checkInFailed"));
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <button
                type="button"
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label={t("closeAria")}
            />
            <form
                onSubmit={handleConfirm}
                className="relative z-10 w-full max-w-md space-y-4 rounded-2xl border border-hairline bg-background p-5 shadow-2xl"
            >
                <div className="flex items-start justify-between">
                    <div>
                        <h3 className="text-[16px] font-semibold">
                            {t("frontDesk.checkInResTitle", {
                                room: stay.roomNumber,
                            })}
                        </h3>
                        <p className="text-[12px] text-slate-gray">
                            {stay.guestName} ·{" "}
                            {stay.stayMode === "DAY_USE"
                                ? t("frontDesk.dayUseFlatDesc", {
                                      hours: Math.max(1, stay.hours || 1),
                                  })
                                : t("duration.nightsCount", {
                                      count: stay.nights,
                                  })}
                            {t("frontDesk.outPrefix", {
                                date: `${fmtShortDate(stay.plannedCheckOutAt)}${
                                    stay.stayMode === "DAY_USE"
                                        ? ` ${fmtShortTime(stay.plannedCheckOutAt)}`
                                        : ""
                                }`,
                            })}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1 text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <div className="grid grid-cols-3 gap-2 rounded-xl bg-secondary/40 p-3 text-center text-[12px]">
                    <div>
                        <p className="text-[10px] text-slate-gray">
                            {t("frontDesk.totalLabel")}
                        </p>
                        <p className="font-semibold tabular-nums">
                            {formatEtb(stay.totalDue)}
                        </p>
                    </div>
                    <div>
                        <p className="text-[10px] text-slate-gray">
                            {t("frontDesk.depositLabel")}
                        </p>
                        <p className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                            {formatEtb(stay.amountPaid)}
                        </p>
                    </div>
                    <div>
                        <p className="text-[10px] text-slate-gray">
                            {t("frontDesk.remainingLabel")}
                        </p>
                        <p className="font-semibold tabular-nums">
                            {formatEtb(Math.max(0, stay.balanceRemaining))}
                        </p>
                    </div>
                </div>

                {stay.balanceRemaining > 0.01 && (
                    <div className="space-y-3 rounded-xl border border-hairline p-3">
                        <label className="flex cursor-pointer items-center justify-between text-[13px] font-medium">
                            <span>{t("frontDesk.collectOnArrival")}</span>
                            <input
                                type="checkbox"
                                checked={collectNow}
                                onChange={e => setCollectNow(e.target.checked)}
                                className="size-4 accent-brand"
                            />
                        </label>
                        {collectNow && (
                            <RoomPaymentFields
                                compact
                                value={payDraft}
                                onChange={setPayDraft}
                                suggestedFull={stay.balanceRemaining}
                                suggestedOneNight={stay.ratePerNight}
                            />
                        )}
                    </div>
                )}

                <div className="flex justify-end gap-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                    >
                        {t("cancel")}
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                    >
                        {isLoading && <RestorchSpinner className="size-3.5" />}
                        {t("frontDesk.confirmCheckInBtn")}
                    </button>
                </div>
            </form>
        </div>
    );
}
