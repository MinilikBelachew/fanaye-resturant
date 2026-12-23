"use client";

import type { WaiterPaymentPanelProps } from "./waiter-payment/useWaiterPayment";
import { Camera, ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEtb } from "@/lib/money";
import { type BankProvider } from "./waiter-payment/paymentInput";
import { useWaiterPayment } from "./waiter-payment/useWaiterPayment";
import ReceiptCapture from "./waiter-payment/ReceiptCapture";
import PhotoSettlement from "./waiter-payment/PhotoSettlement";

export default function WaiterPaymentPanel(props: WaiterPaymentPanelProps) {
    const payment = useWaiterPayment(props);
    const {
        bill,
        hideCashCollection,
        t,
        total,
        paidSoFar,
        due,
        amount,
        setAmount,
        bankProvider,
        setBankProvider,
        phoneNumber,
        setPhoneNumber,
        accountSuffix,
        setAccountSuffix,
        setCameraOpen,
        setPhotoModalOpen,
        setPhotoModalError,
        error,
        setError,
        pendingFallback,
        payingCash,
        payingTransfer,
        extracting,
        bankOptions,
        bankLabels,
        busy,
        paid,
        collectCash,
        settleTransfer,
    } = payment;
    if (paid) {
        return (
            <div className="rounded-[16px] border border-hairline bg-accent/50 p-4">
                <p className="text-[13px] font-medium text-accent-foreground">
                    {t("paid")}
                </p>
                <p className="mt-1 text-[14px] text-slate-gray">
                    {t("paidCanClose", {
                        amount: formatEtb(total),
                    })}
                </p>
            </div>
        );
    }

    return (
        <>
            <div className="space-y-3 rounded-[16px] border border-hairline bg-card p-4">
                <div>
                    <p className="text-[12px] font-medium tracking-[0.08em] text-steel-gray uppercase">
                        {t("collect")} · {bill.billNumber}
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[13px]">
                        <div className="rounded-xl border border-hairline bg-secondary/30 px-3 py-2">
                            <p className="text-[11px] text-slate-gray">
                                {t("paidSoFar")}
                            </p>
                            <p className="font-semibold">
                                {formatEtb(paidSoFar)}
                            </p>
                        </div>
                        <div className="rounded-xl border border-hairline bg-secondary/30 px-3 py-2">
                            <p className="text-[11px] text-slate-gray">
                                {t("remainingLabel")}
                            </p>
                            <p className="font-semibold">{formatEtb(due)}</p>
                        </div>
                    </div>
                </div>
                {/* Collect Cash button: hidden when hideCashCollection (cashier desk). */}
                {!hideCashCollection ? (
                    <div className="space-y-2">
                        <label className="text-[13px] text-slate-gray">
                            {t("payAmountNow")}
                        </label>
                        <Input
                            value={amount}
                            onChange={event => setAmount(event.target.value)}
                            inputMode="decimal"
                        />
                        <Button
                            className="h-11 w-full"
                            disabled={busy}
                            onClick={() => void collectCash()}
                        >
                            {payingCash
                                ? t("recording")
                                : t("collectCash", {
                                      amount: formatEtb(Number(amount) || 0),
                                  })}
                        </Button>
                    </div>
                ) : (
                    <p className="rounded-xl border border-hairline bg-secondary/30 px-3 py-2 text-[12px] text-slate-gray">
                        Cash is collected by the waiter. Use transfer below, or
                        receive a waiter cash drop.
                    </p>
                )}

                <div className="space-y-3 border-t border-hairline pt-3">
                    <p className="text-[12px] font-medium tracking-[0.08em] text-steel-gray uppercase">
                        Digital / Transfer Verification
                    </p>
                    <div>
                        <label className="text-[12px] text-slate-gray">
                            {t("bankProvider")}
                        </label>
                        <select
                            className="mt-1 flex h-10 w-full rounded-md border border-input bg-background px-3 text-[13px]"
                            value={bankProvider}
                            onChange={event =>
                                setBankProvider(
                                    event.target.value as BankProvider,
                                )
                            }
                        >
                            {bankOptions.map(opt => (
                                <option key={opt} value={opt}>
                                    {bankLabels[opt] ?? opt}
                                </option>
                            ))}
                        </select>
                    </div>
                    {bankProvider === "boa" ? (
                        <Input
                            value={accountSuffix}
                            onChange={event =>
                                setAccountSuffix(event.target.value)
                            }
                            placeholder={t("accountSuffixHint")}
                            inputMode="numeric"
                        />
                    ) : null}
                    {bankProvider === "cbebirr" ? (
                        <Input
                            value={phoneNumber}
                            onChange={event =>
                                setPhoneNumber(event.target.value)
                            }
                            placeholder={t("phoneHint")}
                            inputMode="tel"
                        />
                    ) : null}
                    <div className="flex flex-col gap-2">
                        <Button
                            variant="outline"
                            className="h-12 w-full gap-2 border-foreground/15 bg-secondary/40 hover:bg-secondary/70 font-medium text-[13px]"
                            disabled={busy}
                            onClick={() => {
                                setError("");
                                setCameraOpen(true);
                            }}
                        >
                            <Camera className="h-4 w-4" />
                            {extracting
                                ? t("readingReceipt")
                                : t("scanReceipt")}
                        </Button>
                        <Button
                            variant="outline"
                            className="h-11 w-full gap-2 border-foreground/15 bg-background hover:bg-secondary/40 font-medium text-[13px]"
                            disabled={busy}
                            onClick={() => {
                                setError("");
                                setPhotoModalError("");
                                setPhotoModalOpen(true);
                            }}
                        >
                            <ImagePlus className="h-4 w-4" />
                            Photo &amp; Settle (No Verify)
                        </Button>
                    </div>

                    {/* Manual reference accordion temporarily hidden
                    <div className="pt-1">
                        <button
                            type="button"
                            onClick={() => setShowManual(prev => !prev)}
                            className="flex items-center gap-1.5 text-[12px] text-slate-gray hover:text-foreground"
                        >
                            {showManual ? (
                                <>
                                    <ChevronUp className="h-3.5 w-3.5" />
                                    Hide manual entry
                                </>
                            ) : (
                                <>
                                    <ChevronDown className="h-3.5 w-3.5" />
                                    Or enter reference manually
                                </>
                            )}
                        </button>

                        {showManual ? (
                            <div className="mt-3 space-y-2.5 rounded-lg border border-hairline bg-accent/20 p-3">
                                <div>
                                    <label className="text-[12px] text-slate-gray">
                                        {t("transferReference")}
                                    </label>
                                    <Input
                                        value={reference}
                                        onChange={event => {
                                            const next = event.target.value;
                                            setReference(next);
                                            const inferred =
                                                inferBankFromReference(next);
                                            if (
                                                inferred &&
                                                (inferred === "telebirr" ||
                                                    bankProvider === "telebirr")
                                            ) {
                                                setBankProvider(inferred);
                                            }
                                        }}
                                        placeholder="e.g. DKT8TQBZU2, FT..., or v2-..."
                                        autoCapitalize="characters"
                                    />
                                </div>
                                <Button
                                    className="h-10 w-full text-[13px]"
                                    disabled={
                                        busy || reference.trim().length < 4
                                    }
                                    onClick={() => void collectManualTransfer()}
                                >
                                    {payingTransfer
                                        ? t("recording")
                                        : "Verify & Settle Transfer"}
                                </Button>
                            </div>
                        ) : null}
                    </div>
                    */}

                    <p className="text-[11px] text-slate-gray">
                        {t("verifySplitHint")}
                    </p>
                </div>
                {error ? (
                    <p className="text-[13px] text-red-600">{error}</p>
                ) : null}
                {pendingFallback ? (
                    <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2">
                        <p className="text-[12px] text-amber-800 dark:text-amber-200 font-medium">
                            Verifier unreachable — photo is already attached.
                            Submit now for manual Manager/Cashier review:
                        </p>
                        <Button
                            type="button"
                            size="sm"
                            disabled={busy}
                            onClick={() => {
                                void settleTransfer({
                                    ...pendingFallback,
                                    allowUnverifiedFallback: true,
                                });
                            }}
                            className="h-9 w-full text-xs bg-amber-600 hover:bg-amber-700 text-white"
                        >
                            {payingTransfer
                                ? t("recording")
                                : "Submit with Receipt Photo (Unverified)"}
                        </Button>
                    </div>
                ) : null}
            </div>
            <ReceiptCapture payment={payment} />
            <PhotoSettlement payment={payment} />
        </>
    );
}
