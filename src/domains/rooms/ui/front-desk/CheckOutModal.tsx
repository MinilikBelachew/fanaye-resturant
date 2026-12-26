import { useState, useEffect } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { AlertTriangle, LogOut, X } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    useCheckOutStayMutation,
    type RoomStay,
} from "@/context/services/roomsApi";
import { Input } from "@/components/ui/input";
import { formatEtb } from "@/lib/money";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import {
    draftToPaymentInput,
    emptyPaymentDraft,
    RoomPaymentFields,
} from "../RoomPaymentFields";

export default function CheckOutModal({
    stay,
    canUnpaidOverride,
    onClose,
    onOpenFolio,
}: {
    stay: RoomStay | null;
    canUnpaidOverride: boolean;
    onClose: () => void;
    onOpenFolio: (stayId: string) => void;
}) {
    const t = useTranslations("rooms");
    const [checkOut, { isLoading }] = useCheckOutStayMutation();
    const [collectFinal, setCollectFinal] = useState(true);
    const [payDraft, setPayDraft] = useState(() => emptyPaymentDraft());
    const [markCleanImmediately, setMarkCleanImmediately] = useState(false);
    const [allowOverride, setAllowOverride] = useState(false);
    const [overrideReason, setOverrideReason] = useState("");

    useEffect(() => {
        if (!stay) return;
        const owes = stay.balanceRemaining > 0.01;
        setCollectFinal(owes);
        setPayDraft(
            emptyPaymentDraft(owes ? String(stay.balanceRemaining) : ""),
        );
        setMarkCleanImmediately(false);
        setAllowOverride(false);
        setOverrideReason("");
    }, [stay]);

    if (!stay) return null;

    const hasOpenFoodSession = Boolean(stay.openSessionId);
    const owes = stay.balanceRemaining > 0.01;

    async function handleConfirm(e: React.FormEvent) {
        e.preventDefault();
        if (!stay) return;
        const finalPayment =
            owes && collectFinal
                ? draftToPaymentInput(payDraft, "CHECK_OUT")
                : undefined;
        try {
            await checkOut({
                stayId: stay.id,
                finalPayment,
                markCleanImmediately,
                allowUnpaidOverride: allowOverride || undefined,
                overrideReason: overrideReason.trim() || undefined,
            }).unwrap();
            toast.success(
                t("frontDesk.checkedOutToast", {
                    guest: stay.guestName,
                    room: stay.roomNumber,
                    status: markCleanImmediately
                        ? t("statuses.AVAILABLE")
                        : t("statuses.CLEANING"),
                }),
            );
            onClose();
        } catch (err) {
            toast.fromUnknown(err, t("frontDesk.checkOutFailed"));
        }
    }

    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <button
                type="button"
                className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
                onClick={onClose}
                aria-label={t("closeAria")}
            />
            <form
                onSubmit={handleConfirm}
                className="relative z-10 flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-2xl border border-hairline bg-background shadow-2xl"
            >
                <div className="flex items-start justify-between border-b border-hairline px-5 py-4">
                    <div>
                        <h3 className="text-[16px] font-semibold">
                            {t("frontDesk.checkOutTitle", {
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

                <div className="space-y-4 overflow-y-auto px-5 py-4">
                    {hasOpenFoodSession && (
                        <div className="rounded-xl border border-amber-400/60 bg-amber-50 p-3 text-[12px] text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                            <div className="flex items-center gap-1.5 font-semibold">
                                <AlertTriangle className="size-4" />
                                {t("frontDesk.openFoodOrderTitle", {
                                    status: stay.openSessionStatus ?? "",
                                })}
                            </div>
                            <p className="mt-1">
                                {t("frontDesk.openFoodOrderDesc")}
                            </p>
                            <button
                                type="button"
                                onClick={() => {
                                    onClose();
                                    onOpenFolio(stay.id);
                                }}
                                className="mt-2 text-[12px] font-semibold underline"
                            >
                                {t("frontDesk.openFolioToResolve")}
                            </button>
                        </div>
                    )}

                    <div className="space-y-1.5 rounded-xl bg-secondary/40 p-3 text-[12px]">
                        <div className="flex justify-between">
                            <span className="text-slate-gray">
                                {stay.stayMode === "DAY_USE"
                                    ? stay.hourlyBilling
                                        ? t("frontDesk.dayUseHourlyDesc", {
                                              hours: Math.max(
                                                  1,
                                                  stay.hours || 1,
                                              ),
                                              rate: formatEtb(
                                                  stay.ratePerNight,
                                              ),
                                          })
                                        : t("frontDesk.dayUseFlatDesc", {
                                              hours: Math.max(
                                                  1,
                                                  stay.hours || 1,
                                              ),
                                          })
                                    : t("frontDesk.roomNightsLabel")}
                            </span>
                            <span className="tabular-nums">
                                {formatEtb(stay.roomChargesTotal)}
                            </span>
                        </div>
                        {stay.breakfastChargesTotal > 0 && (
                            <div className="flex justify-between">
                                <span className="text-slate-gray">
                                    {t("frontDesk.breakfastLabel")}
                                </span>
                                <span className="tabular-nums">
                                    {formatEtb(stay.breakfastChargesTotal)}
                                </span>
                            </div>
                        )}
                        {stay.foodChargesTotal > 0 && (
                            <div className="flex justify-between">
                                <span className="text-slate-gray">
                                    {t("frontDesk.roomServiceFoodLabel")}
                                </span>
                                <span className="tabular-nums">
                                    {formatEtb(stay.foodChargesTotal)}
                                </span>
                            </div>
                        )}
                        {stay.extraChargesTotal > 0 && (
                            <div className="flex justify-between">
                                <span className="text-slate-gray">
                                    {t("frontDesk.extrasLabel")}
                                </span>
                                <span className="tabular-nums">
                                    {formatEtb(stay.extraChargesTotal)}
                                </span>
                            </div>
                        )}
                        {stay.discountTotal > 0 && (
                            <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                                <span>{t("frontDesk.discountLabel")}</span>
                                <span className="tabular-nums">
                                    -{formatEtb(stay.discountTotal)}
                                </span>
                            </div>
                        )}
                        <div className="flex justify-between border-t border-hairline pt-1.5 font-semibold">
                            <span>{t("frontDesk.totalDueLabel")}</span>
                            <span className="tabular-nums">
                                {formatEtb(stay.totalDue)}
                            </span>
                        </div>
                        <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                            <span>{t("frontDesk.alreadyPaidLabel")}</span>
                            <span className="tabular-nums">
                                {formatEtb(stay.amountPaid)}
                            </span>
                        </div>
                        <div className="flex justify-between border-t border-hairline pt-1.5 text-[14px] font-bold">
                            <span>
                                {stay.balanceRemaining < -0.01
                                    ? t("frontDesk.creditOwedToGuest")
                                    : t("frontDesk.remainingBalance")}
                            </span>
                            <span
                                className={cn(
                                    "tabular-nums",
                                    owes
                                        ? "text-rose-600 dark:text-rose-400"
                                        : "text-emerald-700 dark:text-emerald-400",
                                )}
                            >
                                {formatEtb(Math.abs(stay.balanceRemaining))}
                            </span>
                        </div>
                    </div>

                    {owes && (
                        <div className="space-y-3 rounded-xl border border-hairline p-3">
                            <label className="flex cursor-pointer items-center justify-between text-[13px] font-semibold">
                                <span>
                                    {t("frontDesk.collectFinalPayment")}
                                </span>
                                <input
                                    type="checkbox"
                                    checked={collectFinal}
                                    onChange={e =>
                                        setCollectFinal(e.target.checked)
                                    }
                                    className="size-4 accent-brand"
                                />
                            </label>
                            {collectFinal && (
                                <RoomPaymentFields
                                    compact
                                    value={payDraft}
                                    onChange={setPayDraft}
                                    suggestedFull={stay.balanceRemaining}
                                    amountLabel={t(
                                        "frontDesk.finalPaymentLabel",
                                    )}
                                />
                            )}
                            {canUnpaidOverride && (
                                <div className="space-y-2 border-t border-hairline pt-2.5">
                                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-amber-700 dark:text-amber-300">
                                        <input
                                            type="checkbox"
                                            checked={allowOverride}
                                            onChange={e =>
                                                setAllowOverride(
                                                    e.target.checked,
                                                )
                                            }
                                            className="size-3.5"
                                        />
                                        {t("frontDesk.managerOverrideLabel")}
                                    </label>
                                    {allowOverride && (
                                        <Input
                                            value={overrideReason}
                                            onChange={e =>
                                                setOverrideReason(
                                                    e.target.value,
                                                )
                                            }
                                            placeholder={t(
                                                "frontDesk.overridePlaceholder",
                                            )}
                                            className="h-8 rounded-xl text-[12px]"
                                        />
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    <label className="flex cursor-pointer items-center gap-2 text-[12px] text-slate-gray">
                        <input
                            type="checkbox"
                            checked={markCleanImmediately}
                            onChange={e =>
                                setMarkCleanImmediately(e.target.checked)
                            }
                            className="size-4 accent-brand"
                        />
                        {t("frontDesk.markCleanImmediately")}
                    </label>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-3.5">
                    <button
                        type="button"
                        onClick={onClose}
                        className="h-9 rounded-xl px-4 text-[13px] font-medium text-slate-gray hover:bg-secondary"
                    >
                        {t("cancel")}
                    </button>
                    <button
                        type="submit"
                        disabled={isLoading || hasOpenFoodSession}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-foreground px-4 text-[13px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                    >
                        {isLoading ? (
                            <RestorchSpinner className="size-3.5" />
                        ) : (
                            <LogOut className="size-3.5" />
                        )}
                        {t("frontDesk.completeCheckOutBtn")}
                    </button>
                </div>
            </form>
        </div>
    );
}
