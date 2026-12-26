import CameraCapture from "@/domains/payments/ui/CameraCapture";
import { Input } from "@/components/ui/input";
import { type BankProvider, inferBankFromReference } from "./paymentInput";
import { type WaiterPaymentState } from "./useWaiterPayment";

export default function ReceiptCapture({
    payment,
}: {
    payment: WaiterPaymentState;
}) {
    const {
        t,
        tPay,
        reference,
        setReference,
        bankProvider,
        setBankProvider,
        phoneNumber,
        setPhoneNumber,
        cameraOpen,
        setCameraOpen,
        bankOptions,
        bankLabels,
        busy,
        collectTransfer,
    } = payment;
    return (
        <>
            {cameraOpen ? (
                <CameraCapture
                    title={t("scanReceipt")}
                    isProcessing={busy}
                    onCancel={() => setCameraOpen(false)}
                    onCapture={dataUrl => {
                        void collectTransfer(dataUrl);
                    }}
                    controlsSlot={
                        <div className="space-y-2 rounded-xl border border-hairline bg-secondary/40 p-2.5">
                            <div>
                                <label className="block text-[11px] font-medium text-slate-gray mb-1">
                                    {t("bankProvider")}
                                </label>
                                <select
                                    className="flex h-9 w-full rounded-lg border border-input bg-background px-2.5 text-[13px] font-medium"
                                    value={bankProvider}
                                    disabled={busy}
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
                            <div>
                                <label className="block text-[11px] font-medium text-slate-gray mb-1">
                                    {tPay("transactionIdOptionalLabel")}
                                </label>
                                <Input
                                    value={reference}
                                    disabled={busy}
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
                                    placeholder={tPay(
                                        "transactionIdPlaceholder",
                                    )}
                                    autoCapitalize="characters"
                                    className="h-9 text-[13px]"
                                />
                            </div>
                            {bankProvider === "cbebirr" ? (
                                <Input
                                    value={phoneNumber}
                                    disabled={busy}
                                    onChange={event =>
                                        setPhoneNumber(event.target.value)
                                    }
                                    placeholder={t("phoneHint")}
                                    inputMode="tel"
                                    className="h-9 text-[13px]"
                                />
                            ) : null}
                        </div>
                    }
                />
            ) : null}
        </>
    );
}
