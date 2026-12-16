"use client";

import { useEffect, useMemo, useState } from "react";
import { Landmark } from "lucide-react";
import {
    useGetEnabledPaymentBanksQuery,
    useListPaymentBankCatalogQuery,
    useSetBranchPaymentBanksMutation,
    useSetTenantPaymentBanksMutation,
} from "@/context/services/paymentBanksApi";
import { useAppSelector } from "@/context/hooks";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { toast } from "@/lib/toast";

function SettingSwitch({
    enabled,
    disabled,
    onToggle,
    onLabel,
    offLabel,
}: {
    enabled: boolean;
    disabled: boolean;
    onToggle: () => void;
    onLabel: string;
    offLabel: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={enabled}
            disabled={disabled}
            onClick={onToggle}
            className="inline-flex items-center gap-2.5 text-xs font-semibold text-foreground disabled:opacity-50"
        >
            <span
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                    enabled ? "bg-primary" : "bg-muted-foreground/30"
                }`}
            >
                <span
                    className={`inline-block size-4 transform rounded-full bg-white shadow transition-transform ${
                        enabled ? "translate-x-6" : "translate-x-1"
                    }`}
                />
            </span>
            <span>{enabled ? onLabel : offLabel}</span>
        </button>
    );
}

/**
 * Manager/owner Lookups settings: toggle payment banks for this branch
 * (or apply / inherit restaurant defaults).
 */
export default function PaymentBanksSettingsCard() {
    const session = useAppSelector(state => state.identity.session);
    const branchId = session?.branchId ?? undefined;
    const tenantId = session?.tenantId ?? undefined;

    const { data: catalogRes, isLoading: catalogLoading } =
        useListPaymentBankCatalogQuery();
    const {
        data: enabledRes,
        isLoading: enabledLoading,
        refetch,
    } = useGetEnabledPaymentBanksQuery(branchId ? { branchId } : undefined);
    const [setBranchBanks, { isLoading: savingBranch }] =
        useSetBranchPaymentBanksMutation();
    const [setTenantBanks, { isLoading: savingTenant }] =
        useSetTenantPaymentBanksMutation();

    const catalog = catalogRes?.data ?? [];
    const resolved = enabledRes?.data;
    const source = resolved?.source ?? "tenant";
    const isBranchOverride = source === "branch";

    const [selected, setSelected] = useState<string[]>([]);
    const [pendingKey, setPendingKey] = useState<string | null>(null);

    useEffect(() => {
        if (!resolved?.enabledKeys) return;
        setSelected(resolved.enabledKeys);
    }, [resolved?.enabledKeys]);

    const selectedSet = useMemo(() => new Set(selected), [selected]);
    const saving = savingBranch || savingTenant;
    const loading = catalogLoading || enabledLoading;

    async function persistBranch(nextKeys: string[]) {
        if (!branchId) {
            toast.error("No branch selected.");
            return;
        }
        await setBranchBanks({
            branchId,
            enabledPaymentBankKeys: nextKeys,
        }).unwrap();
        void refetch();
    }

    async function toggleBank(key: string) {
        const currentlyOn = selectedSet.has(key);
        if (currentlyOn && selected.length === 1) {
            toast.error("Keep at least one payment bank enabled.");
            return;
        }
        const next = currentlyOn
            ? selected.filter(k => k !== key)
            : [...selected, key];

        setSelected(next);
        setPendingKey(key);
        try {
            await persistBranch(next);
            toast.success(
                currentlyOn
                    ? `${catalog.find(b => b.key === key)?.label ?? key} disabled`
                    : `${catalog.find(b => b.key === key)?.label ?? key} enabled`,
            );
        } catch (err: unknown) {
            setSelected(selected);
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                "Could not update bank";
            toast.error(String(msg));
        } finally {
            setPendingKey(null);
        }
    }

    async function saveAsRestaurantDefault() {
        if (!tenantId) {
            toast.error("No restaurant context.");
            return;
        }
        try {
            await setTenantBanks({
                tenantId,
                enabledPaymentBankKeys: selected,
            }).unwrap();
            if (branchId) {
                await setBranchBanks({
                    branchId,
                    enabledPaymentBankKeys: null,
                }).unwrap();
            }
            toast.success("Saved as restaurant default for all branches");
            void refetch();
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                "Could not save restaurant banks";
            toast.error(String(msg));
        }
    }

    async function clearBranchOverride() {
        if (!branchId) return;
        try {
            await setBranchBanks({
                branchId,
                enabledPaymentBankKeys: null,
            }).unwrap();
            toast.success("Branch now inherits restaurant banks");
            void refetch();
        } catch (err: unknown) {
            const msg =
                (err as { data?: { message?: string } })?.data?.message ||
                "Could not clear override";
            toast.error(String(msg));
        }
    }

    return (
        <div className="rounded-2xl border border-hairline bg-card p-5 shadow-subtle space-y-4">
            <div className="flex items-start gap-3">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand border border-brand-border">
                    <Landmark className="size-5" />
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-[12px] font-normal text-foreground sm:text-sm sm:font-medium">
                            Payment banks
                        </h3>
                        <Badge
                            variant="outline"
                            className="text-[10.5px] font-medium"
                        >
                            {isBranchOverride
                                ? "Branch override"
                                : "Restaurant default"}
                        </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground max-w-xl leading-relaxed">
                        Toggle which banks waiters can select when receiving
                        transfer payments. Changes save for this branch
                        immediately.
                    </p>
                </div>
            </div>

            {loading ? (
                <div className="flex justify-center py-8">
                    <RestorchSpinner className="size-5" />
                </div>
            ) : (
                <>
                    <div className="space-y-2.5">
                        {catalog.map(bank => {
                            const on = selectedSet.has(bank.key);
                            const busy = pendingKey === bank.key;
                            return (
                                <div
                                    key={bank.key}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-hairline bg-surface-ivory/40 p-3.5 dark:bg-card/40"
                                >
                                    <div className="space-y-0.5 min-w-0">
                                        <p className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                                            {bank.label}
                                        </p>
                                        <p className="text-[11px] text-muted-foreground font-mono">
                                            {bank.key}
                                            {bank.transferChannelHint
                                                ? ` · ${bank.transferChannelHint}`
                                                : ""}
                                        </p>
                                    </div>
                                    <SettingSwitch
                                        enabled={on}
                                        disabled={saving || busy || !branchId}
                                        onToggle={() =>
                                            void toggleBank(bank.key)
                                        }
                                        onLabel="On"
                                        offLabel="Off"
                                    />
                                </div>
                            );
                        })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8"
                            disabled={
                                saving || !tenantId || selected.length === 0
                            }
                            onClick={() => void saveAsRestaurantDefault()}
                        >
                            {savingTenant
                                ? "Saving…"
                                : "Apply to whole restaurant"}
                        </Button>
                        {isBranchOverride ? (
                            <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                className="h-8 text-slate-gray"
                                disabled={saving}
                                onClick={() => void clearBranchOverride()}
                            >
                                Use restaurant default
                            </Button>
                        ) : null}
                    </div>
                </>
            )}
        </div>
    );
}
