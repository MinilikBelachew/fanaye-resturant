"use client";

import { Banknote, Building2 } from "lucide-react";
import { useTranslations } from "next-intl";
import {
    type InlineStayPaymentInput,
    type RoomBankProvider,
    type RoomPaymentMethod,
} from "@/context/services/roomsApi";
import BankTransferCapture from "@/domains/payments/ui/BankTransferCapture";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatEtb } from "@/lib/money";
import { cn } from "@/lib/utils";

export type TRooms = ReturnType<typeof useTranslations<"rooms">>;

export const ROOM_TYPE_OPTIONS = [
    { value: "STANDARD" },
    { value: "SINGLE" },
    { value: "DOUBLE" },
    { value: "TWIN" },
    { value: "DELUXE" },
    { value: "SUITE" },
    { value: "FAMILY" },
] as const;

const KNOWN_ROOM_TYPES = new Set<string>(ROOM_TYPE_OPTIONS.map(o => o.value));

export function formatRoomType(
    type: string | null | undefined,
    t: TRooms,
): string {
    const key = (type || "STANDARD").toUpperCase();
    if (KNOWN_ROOM_TYPES.has(key)) return t(`roomTypes.${key}`);
    return key.charAt(0) + key.slice(1).toLowerCase();
}

export function RoomStatusBadge({ status }: { status: string }) {
    const t = useTranslations("rooms");
    const s = (status || "").toUpperCase();
    const map: Record<string, { label: string; badge: string; dot: string }> = {
        AVAILABLE: {
            label: t("statuses.AVAILABLE"),
            badge: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
            dot: "bg-emerald-500",
        },
        OCCUPIED: {
            label: t("statuses.OCCUPIED"),
            badge: "bg-brand-soft text-brand",
            dot: "bg-brand",
        },
        CLEANING: {
            label: t("statuses.CLEANING"),
            badge: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
            dot: "bg-amber-500",
        },
        OOO: {
            label: t("statuses.OOO"),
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
    const t = useTranslations("rooms");
    const s = (status || "").toUpperCase();
    if (s === "PAID") {
        const overpaid =
            balanceRemaining !== undefined && balanceRemaining < -0.01;
        return (
            <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                {overpaid
                    ? t("paymentStatuses.creditAmount", {
                          amount: formatEtb(Math.abs(balanceRemaining)),
                      })
                    : t("paymentStatuses.paid")}
            </span>
        );
    }
    if (s === "PARTIAL") {
        return (
            <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                {t("paymentStatuses.partial")}
            </span>
        );
    }
    return (
        <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950/40 dark:text-rose-400">
            {t("paymentStatuses.unpaid")}
        </span>
    );
}

export function StayStatusBadge({ status }: { status: string }) {
    const t = useTranslations("rooms");
    const s = (status || "").toUpperCase();
    const map: Record<string, { label: string; cls: string }> = {
        RESERVED: {
            label: t("stayStatuses.RESERVED"),
            cls: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
        },
        IN_HOUSE: {
            label: t("stayStatuses.IN_HOUSE"),
            cls: "bg-brand-soft text-brand",
        },
        CHECKED_OUT: {
            label: t("stayStatuses.CHECKED_OUT"),
            cls: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
        },
        CANCELLED: {
            label: t("stayStatuses.CANCELLED"),
            cls: "bg-secondary text-slate-gray",
        },
        NO_SHOW: {
            label: t("stayStatuses.NO_SHOW"),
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
    amountLabel,
    compact = false,
}: {
    value: PaymentDraft;
    onChange: (next: PaymentDraft) => void;
    suggestedFull?: number;
    suggestedOneNight?: number;
    amountLabel?: string;
    compact?: boolean;
}) {
    const t = useTranslations("rooms");
    const resolvedAmountLabel = amountLabel ?? t("paymentFields.amountDefault");
    const quickPills: Array<{ label: string; amount: number }> = [];
    if (suggestedFull && suggestedFull > 0.01) {
        quickPills.push({
            label: t("paymentFields.quickFull", {
                amount: formatEtb(suggestedFull),
            }),
            amount: suggestedFull,
        });
        const half = Math.round((suggestedFull / 2) * 100) / 100;
        if (half >= 1 && half < suggestedFull) {
            quickPills.push({
                label: t("paymentFields.quickHalf", {
                    amount: formatEtb(half),
                }),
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
            label: t("paymentFields.quickOneNight", {
                amount: formatEtb(suggestedOneNight),
            }),
            amount: suggestedOneNight,
        });
    }

    return (
        <div className={cn("space-y-3", compact && "space-y-2.5")}>
            <div className="grid grid-cols-2 gap-2">
                {(
                    [
                        {
                            id: "CASH",
                            label: t("paymentFields.cash"),
                            icon: Banknote,
                        },
                        {
                            id: "TRANSFER",
                            label: t("paymentFields.transfer"),
                            icon: Building2,
                        },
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

            <div className="space-y-1.5">
                <Label className="text-[12px]">{resolvedAmountLabel}</Label>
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

            {value.method === "TRANSFER" ? (
                <BankTransferCapture
                    compact={compact}
                    value={{
                        bankProvider: value.bankProvider,
                        referenceNumber: value.referenceNumber,
                        receiptImageUrl: value.receiptImageUrl,
                    }}
                    onChange={next =>
                        onChange({
                            ...value,
                            bankProvider: next.bankProvider,
                            referenceNumber: next.referenceNumber,
                            receiptImageUrl: next.receiptImageUrl,
                        })
                    }
                />
            ) : null}

            <div className="space-y-1">
                <Label className="text-[11px]">
                    {t("paymentFields.note")}{" "}
                    <span className="text-slate-gray">({t("optional")})</span>
                </Label>
                <Input
                    value={value.note}
                    onChange={e => onChange({ ...value, note: e.target.value })}
                    placeholder={t("paymentFields.notePlaceholder")}
                    className="h-8 rounded-xl text-[12px]"
                />
            </div>
        </div>
    );
}
