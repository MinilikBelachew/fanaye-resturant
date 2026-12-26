"use client";

import { useState } from "react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Building2, Coffee, Store, MapPin, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    useCreateOutsideOrderMutation,
    type DestinationType,
} from "@/context/services/outsideOrdersApi";
import { cn } from "@/lib/utils";
import { toast } from "@/lib/toast";
import { useTranslations } from "next-intl";
import { asApiError } from "@/lib/apiError";

const DEST_TYPES: Array<{
    type: DestinationType;
    icon: typeof Building2;
}> = [
    { type: "BUILDING", icon: Building2 },
    { type: "CAFE", icon: Coffee },
    { type: "KIOSK", icon: Store },
    { type: "OTHER", icon: MapPin },
];

export default function NewOutsideOrderModal({
    onClose,
    onSuccess,
}: {
    onClose: () => void;
    onSuccess: (outsideOrderId: string) => void;
}) {
    const t = useTranslations("outsideOrders");
    const tExt = useTranslations("outsideExtra");
    const [destinationType, setDestinationType] =
        useState<DestinationType>("BUILDING");
    const [destinationName, setDestinationName] = useState("");
    const [destinationNote, setDestinationNote] = useState("");
    const [customerName, setCustomerName] = useState("");
    const [customerPhone, setCustomerPhone] = useState("");
    const [requiresMaterialReturn, setRequiresMaterialReturn] = useState(true);

    const [createOrder, { isLoading }] = useCreateOutsideOrderMutation();

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!destinationName.trim()) {
            toast.error(t("destNameRequired"));
            return;
        }

        try {
            const res = await createOrder({
                destinationType,
                destinationName: destinationName.trim(),
                destinationNote: destinationNote.trim() || undefined,
                customerName: customerName.trim() || undefined,
                customerPhone: customerPhone.trim() || undefined,
                requiresMaterialReturn,
            }).unwrap();

            toast.success(t("orderCreated"));
            onSuccess(res.data.id);
            onClose();
        } catch (err: unknown) {
            toast.error(asApiError(err).data?.message || t("createError"));
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex justify-end">
            <button
                type="button"
                aria-label={tExt("closeAria")}
                className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
                onClick={onClose}
            />
            <div className="relative z-10 flex h-full w-full max-w-full flex-col border-l border-border bg-background shadow-2xl animate-in slide-in-from-right duration-200 sm:max-w-xl">
                {/* Header */}
                <div className="flex shrink-0 items-center justify-between border-b border-border/70 px-4 py-3 sm:px-5 sm:py-4">
                    <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft sm:size-10">
                            <Building2 className="size-4 text-primary sm:size-5" />
                        </div>
                        <div className="min-w-0">
                            <h3 className="text-sm font-semibold text-foreground sm:text-base">
                                {t("title")}
                            </h3>
                            <p className="text-[11px] text-muted-foreground sm:text-xs">
                                {t("subtitle")}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-muted"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <form
                    onSubmit={handleSubmit}
                    className="flex min-h-0 flex-1 flex-col"
                >
                    <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 sm:space-y-5 sm:px-5 sm:py-5">
                        {/* Destination Type Select */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-foreground sm:text-sm">
                                {t("destTypeLabel")}
                            </label>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
                                {DEST_TYPES.map(({ type, icon: Icon }) => (
                                    <button
                                        key={type}
                                        type="button"
                                        onClick={() => setDestinationType(type)}
                                        className={cn(
                                            "flex flex-col items-center gap-1.5 rounded-xl border-2 p-2.5 text-center transition-all sm:gap-2 sm:p-4",
                                            destinationType === type
                                                ? "border-primary bg-primary-soft shadow-sm"
                                                : "border-border hover:border-border/80 hover:bg-muted/30",
                                        )}
                                    >
                                        <Icon
                                            className={cn(
                                                "size-5 shrink-0 sm:size-6",
                                                destinationType === type
                                                    ? "text-primary"
                                                    : "text-muted-foreground",
                                            )}
                                        />
                                        <span
                                            className={cn(
                                                "text-[10px] font-medium leading-tight sm:text-xs",
                                                destinationType === type
                                                    ? "text-primary"
                                                    : "text-foreground",
                                            )}
                                        >
                                            {t(
                                                `destTypes.${type}` as Parameters<
                                                    typeof t
                                                >[0],
                                            )}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Destination Name - REQUIRED */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-foreground sm:text-sm">
                                {t("destNameLabel")}{" "}
                                <span className="text-rose-500">*</span>
                            </label>
                            <Input
                                placeholder={t("destNamePlaceholder")}
                                value={destinationName}
                                onChange={e =>
                                    setDestinationName(e.target.value)
                                }
                                required
                                className="h-10"
                            />
                        </div>

                        {/* Delivery / Destination Note - OPTIONAL */}
                        <div className="space-y-2">
                            <label className="text-xs font-medium text-muted-foreground sm:text-sm">
                                {t("deliveryNoteLabel")}{" "}
                                <span className="text-xs">
                                    {t("optionalBadge")}
                                </span>
                            </label>
                            <Input
                                placeholder={t("deliveryNotePlaceholder")}
                                value={destinationNote}
                                onChange={e =>
                                    setDestinationNote(e.target.value)
                                }
                                className="h-10"
                            />
                        </div>

                        {/* Customer Details - OPTIONAL */}
                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-2">
                                <label className="text-xs font-medium text-muted-foreground sm:text-sm">
                                    {t("recipientNameLabel")}
                                </label>
                                <Input
                                    placeholder={t("recipientNamePlaceholder")}
                                    value={customerName}
                                    onChange={e =>
                                        setCustomerName(e.target.value)
                                    }
                                    className="h-10"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-medium text-muted-foreground sm:text-sm">
                                    {t("phoneLabel")}
                                </label>
                                <Input
                                    placeholder={t("phonePlaceholder")}
                                    value={customerPhone}
                                    onChange={e =>
                                        setCustomerPhone(e.target.value)
                                    }
                                    className="h-10"
                                />
                            </div>
                        </div>

                        {/* Returnable Materials Checkbox */}
                        <div className="flex items-start gap-3 rounded-xl border-2 bg-gradient-to-br from-primary/5 to-transparent p-3 sm:p-4">
                            <input
                                type="checkbox"
                                id="requiresMaterialReturn"
                                checked={requiresMaterialReturn}
                                onChange={e =>
                                    setRequiresMaterialReturn(e.target.checked)
                                }
                                className="mt-0.5 size-5 rounded border-border/80 text-primary focus:ring-2 focus:ring-primary/40"
                            />
                            <label
                                htmlFor="requiresMaterialReturn"
                                className="flex-1 cursor-pointer space-y-1"
                            >
                                <div className="text-sm font-semibold text-foreground">
                                    {t("trackingLabel")}
                                </div>
                                <div className="text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
                                    {t("trackingDesc")}
                                </div>
                            </label>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex shrink-0 items-center justify-end gap-2 border-t border-border/70 bg-card px-4 py-3 sm:gap-3 sm:px-5">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={onClose}
                            className="h-9 flex-1 sm:h-10 sm:flex-none"
                        >
                            {t("cancel")}
                        </Button>
                        <Button
                            type="submit"
                            disabled={isLoading || !destinationName.trim()}
                            className="h-9 flex-[1.4] px-4 sm:h-10 sm:flex-none sm:px-6"
                        >
                            {isLoading ? (
                                <>
                                    <RestorchSpinner className="mr-2 size-4" />
                                    {t("openingOrder")}
                                </>
                            ) : (
                                t("openOrder")
                            )}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
