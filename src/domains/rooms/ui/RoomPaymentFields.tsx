"use client";

import { useEffect, useMemo, useRef } from "react";
import { Banknote, Building2, Upload, X } from "lucide-react";
import {
    type InlineStayPaymentInput,
    type RoomBankProvider,
    type RoomPaymentMethod,
} from "@/context/services/roomsApi";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import { useGetEnabledPaymentBanksQuery } from "@/context/services/paymentBanksApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatEtb } from "@/lib/money";
import {
    FALLBACK_PAYMENT_BANK_KEYS,
    paymentBankLabel,
} from "@/lib/paymentBanks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export const ROOM_TYPE_OPTIONS = [
    { value: "STANDARD", label: "Standard" },
    { value: "SINGLE", label: "Single" },
    { value: "DOUBLE", label: "Double" },
    { value: "TWIN", label: "Twin" },
    { value: "DELUXE", label: "Deluxe" },
    { value: "SUITE", label: "Suite" },
    { value: "FAMILY", label: "Family" },
] as const;

export function formatRoomType(type: string | null | undefined): string {
    const key = (type || "STANDARD").toUpperCase();
    const found = ROOM_TYPE_OPTIONS.find(o => o.value === key);
    if (found) return found.label;
    return key.charAt(0) + key.slice(1).toLowerCase();
}

export function RoomStatusBadge({ status }: { status: string }) {
    const s = (status || "").toUpperCase();
    const map: Record<string, { label: string; badge: string; dot: string }> = {
        AVAILABLE: {
            label: "Available",
            badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
            dot: "bg-emerald-500",
        },
        OCCUPIED: {
            label: "Occupied",
            badge: "bg-brand-soft text-brand",
            dot: "bg-brand",
        },
        CLEANING: {
            label: "Cleaning",
            badge: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
            dot: "bg-amber-500",
        },
        OOO: {
            label: "Out of order",
            badge: "bg-secondary text-slate-gray",
            dot: "bg-slate-gray/60",
        },
    };
    const style = map[s] ?? {
        label: status,
        badge: "bg-secondary text-slate-gray",
        dot: "bg-slate-gray/60",
    };
    return (
        <span
            className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
                style.badge,
            )}
        >
            <span className={cn("mr-1.5 size-1.5 rounded-full", style.dot)} />
            {style.label}
        </span>
    );
}

export function PaymentStatusBadge({
    status,
    balanceRemaining,
}: {
    status: string;
    balanceRemaining?: number;
}) {
    const s = (status || "").toUpperCase();
    if (s === "PAID") {
        const overpaid =
            balanceRemaining !== undefined && balanceRemaining < -0.01;
        return (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                {overpaid
                    ? `Credit ${formatEtb(Math.abs(balanceRemaining))}`
                    : "Paid"}
            </span>
        );
    }
    if (s === "PARTIAL") {
        return (
            <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                Partial
            </span>
        );
    }
    return (
        <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
            Unpaid
        </span>
    );
}

export function StayStatusBadge({ status }: { status: string }) {
    const s = (status || "").toUpperCase();
    const map: Record<string, { label: string; cls: string }> = {
        RESERVED: {
            label: "Reserved",
            cls: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
        },
        IN_HOUSE: {
            label: "In house",
            cls: "bg-brand-soft text-brand",
        },
        CHECKED_OUT: {
            label: "Checked out",
            cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
        },
        CANCELLED: {
            label: "Cancelled",
            cls: "bg-secondary text-slate-gray",
        },
        NO_SHOW: {
            label: "No-show",
            cls: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400",
        },
    };
    const st = map[s] ?? {
        label: status,
        cls: "bg-secondary text-slate-gray",
    };
    return (
        <span
            className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium",
                st.cls,
            )}
        >
            {st.label}
        </span>
    );
}

export type PaymentDraft = {
    amount: string;
    method: RoomPaymentMethod;
    bankProvider: RoomBankProvider;
    referenceNumber: string;
    receiptImageUrl: string;
    note: string;
};

export function emptyPaymentDraft(defaultAmount = ""): PaymentDraft {
    return {
        amount: defaultAmount,
        method: "CASH",
        bankProvider: "cbe",
        referenceNumber: "",
        receiptImageUrl: "",
        note: "",
    };
}

export function draftToPaymentInput(
    draft: PaymentDraft,
    stage?: InlineStayPaymentInput["paymentStage"],
): InlineStayPaymentInput | undefined {
    const parsed = Number(draft.amount);
    if (!Number.isFinite(parsed) || parsed <= 0) return undefined;
    return {
        amount: Math.round((parsed + Number.EPSILON) * 100) / 100,
        method: draft.method,
        ...(stage ? { paymentStage: stage } : {}),
        ...(draft.method === "TRANSFER"
            ? {
                  bankProvider: draft.bankProvider,
                  referenceNumber: draft.referenceNumber.trim() || undefined,
                  receiptImageUrl: draft.receiptImageUrl.trim() || undefined,
              }
            : {}),
        note: draft.note.trim() || undefined,
    };
}

export function RoomPaymentFields({
    value,
    onChange,
    suggestedFull,
    suggestedOneNight,
    amountLabel = "Amount (ETB)",
    compact = false,
}: {
    value: PaymentDraft;
    onChange: (next: PaymentDraft) => void;
    suggestedFull?: number;
    suggestedOneNight?: number;
    amountLabel?: string;
    compact?: boolean;
}) {
    const fileRef = useRef<HTMLInputElement>(null);
    const [upload, { isLoading: uploading }] = useUploadMenuImageMutation();
    const { data: enabledBanksRes } = useGetEnabledPaymentBanksQuery();
    const bankOptions = useMemo(() => {
        const banks = enabledBanksRes?.data?.banks ?? [];
        if (banks.length > 0) {
            return banks.map(b => ({
                value: b.key,
                label: b.label,
            }));
        }
        return FALLBACK_PAYMENT_BANK_KEYS.map(key => ({
            value: key,
            label: paymentBankLabel(key),
        }));
    }, [enabledBanksRes]);

    useEffect(() => {
        if (!bankOptions.some(o => o.value === value.bankProvider)) {
            onChange({
                ...value,
                bankProvider: bankOptions[0]?.value ?? "cbe",
            });
        }
        // Only re-sync when the catalog options change.
        // eslint-disable-next-line react-hooks/exhaustive-deps -- avoid loop on every value change
    }, [bankOptions]);

    async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const res = await upload(file).unwrap();
            onChange({ ...value, receiptImageUrl: res.file.path });
            toast.success("Receipt uploaded");
        } catch (err) {
            toast.fromUnknown(err, "Receipt upload failed");
        }
        e.target.value = "";
    }

    const previewSrc = value.receiptImageUrl
        ? filePublicUrl(value.receiptImageUrl) || value.receiptImageUrl
        : "";

    const quickPills: Array<{ label: string; amount: number }> = [];
    if (suggestedFull && suggestedFull > 0.01) {
        quickPills.push({
            label: `Full (${formatEtb(suggestedFull)})`,
            amount: suggestedFull,
        });
        const half = Math.round((suggestedFull / 2) * 100) / 100;
        if (half >= 1 && half < suggestedFull) {
            quickPills.push({
                label: `50% (${formatEtb(half)})`,
                amount: half,
            });
        }
    }
    if (
        suggestedOneNight &&
        suggestedOneNight > 0.01 &&
        (!suggestedFull || Math.abs(suggestedOneNight - suggestedFull) > 0.01)
    ) {
        quickPills.push({
            label: `1 night (${formatEtb(suggestedOneNight)})`,
            amount: suggestedOneNight,
        });
    }

    return (
        <div className={cn("space-y-3", compact && "space-y-2.5")}>
            {/* Payment method pills */}
            <div className="grid grid-cols-2 gap-2">
                {(
                    [
                        { id: "CASH", label: "Cash", icon: Banknote },
                        { id: "TRANSFER", label: "Transfer", icon: Building2 },
                    ] as const
                ).map(item => {
                    const Icon = item.icon;
                    const active = value.method === item.id;
                    return (
                        <button
                            key={item.id}
                            type="button"
                            onClick={() =>
                                onChange({ ...value, method: item.id })
                            }
                            className={cn(
                                "flex h-9 items-center justify-center gap-1.5 rounded-xl border text-[12px] font-medium transition-colors",
                                active
                                    ? "border-brand bg-brand-soft text-brand"
                                    : "border-hairline bg-card text-slate-gray hover:text-foreground",
                            )}
                        >
                            <Icon className="size-3.5" />
                            {item.label}
                        </button>
                    );
                })}
            </div>

            {/* Amount + Quick buttons */}
            <div className="space-y-1.5">
                <Label className="text-[12px]">{amountLabel}</Label>
                <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={value.amount}
                    onChange={e =>
                        onChange({ ...value, amount: e.target.value })
                    }
                    placeholder="0.00"
                    className="h-9 rounded-xl tabular-nums"
                />
                {quickPills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {quickPills.map(pill => (
                            <button
                                key={pill.label}
                                type="button"
                                onClick={() =>
                                    onChange({
                                        ...value,
                                        amount: String(pill.amount),
                                    })
                                }
                                className="rounded-full border border-hairline bg-secondary/60 px-2.5 py-0.5 text-[11px] font-medium text-foreground hover:border-foreground/30"
                            >
                                {pill.label}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {/* Bank transfer extras */}
            {value.method === "TRANSFER" && (
                <div className="space-y-2.5 rounded-xl border border-hairline bg-secondary/30 p-3">
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="space-y-1">
                            <Label className="text-[11px]">Bank / wallet</Label>
                            <select
                                value={value.bankProvider}
                                onChange={e =>
                                    onChange({
                                        ...value,
                                        bankProvider: e.target.value,
                                    })
                                }
                                className="h-9 w-full rounded-xl border border-input bg-background px-2.5 text-[12px] outline-none focus:ring-2 focus:ring-ring/30"
                            >
                                {bankOptions.map(opt => (
                                    <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-[11px]">
                                Reference #{" "}
                                <span className="text-slate-gray">
                                    (optional)
                                </span>
                            </Label>
                            <Input
                                value={value.referenceNumber}
                                onChange={e =>
                                    onChange({
                                        ...value,
                                        referenceNumber: e.target.value,
                                    })
                                }
                                placeholder="e.g. FT24341..."
                                className="h-9 rounded-xl text-[12px]"
                            />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <Label className="text-[11px]">
                            Transfer receipt photo{" "}
                            <span className="text-slate-gray">(optional)</span>
                        </Label>
                        {previewSrc ? (
                            <div className="relative overflow-hidden rounded-lg border border-hairline">
                                <img
                                    src={previewSrc}
                                    alt="Receipt"
                                    className="h-24 w-full object-cover"
                                />
                                <button
                                    type="button"
                                    onClick={() =>
                                        onChange({
                                            ...value,
                                            receiptImageUrl: "",
                                        })
                                    }
                                    className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/60 text-white"
                                >
                                    <X className="size-3.5" />
                                </button>
                            </div>
                        ) : (
                            <button
                                type="button"
                                disabled={uploading}
                                onClick={() => fileRef.current?.click()}
                                className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-hairline bg-background text-[12px] text-slate-gray hover:border-foreground/30 hover:text-foreground disabled:opacity-50"
                            >
                                {uploading ? (
                                    <RestorchSpinner className="size-3.5" />
                                ) : (
                                    <Upload className="size-3.5" />
                                )}
                                Upload transfer screenshot / photo
                            </button>
                        )}
                        <input
                            ref={fileRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={handleFile}
                        />
                    </div>
                </div>
            )}

            {/* Optional note */}
            <div className="space-y-1">
                <Label className="text-[11px]">
                    Note <span className="text-slate-gray">(optional)</span>
                </Label>
                <Input
                    value={value.note}
                    onChange={e => onChange({ ...value, note: e.target.value })}
                    placeholder="e.g. Advance deposit, paid by company..."
                    className="h-8 rounded-xl text-[12px]"
                />
            </div>
        </div>
    );
}
