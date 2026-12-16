"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";
import {
    useCreatePaymentBankMutation,
    useListPaymentBankCatalogAdminQuery,
    useUpdatePaymentBankMutation,
    type PaymentBank,
} from "@/context/services/paymentBanksApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";

export default function SuperAdminPaymentBanksBoard() {
    const { data, isLoading, refetch } = useListPaymentBankCatalogAdminQuery();
    const [createBank, { isLoading: creating }] =
        useCreatePaymentBankMutation();
    const [updateBank, { isLoading: updating }] =
        useUpdatePaymentBankMutation();
    const banks = useMemo(() => data?.data ?? [], [data?.data]);

    const [key, setKey] = useState("");
    const [label, setLabel] = useState("");
    const [hint, setHint] = useState<"BANK" | "TELEBIRR">("BANK");

    const sorted = useMemo(
        () => [...banks].sort((a, b) => a.sortOrder - b.sortOrder),
        [banks],
    );

    async function onCreate() {
        const normalizedKey = key.trim().toLowerCase();
        if (!normalizedKey || !label.trim()) {
            toast.error("Key and label are required");
            return;
        }
        try {
            await createBank({
                key: normalizedKey,
                label: label.trim(),
                transferChannelHint: hint,
                active: true,
                sortOrder: (sorted.at(-1)?.sortOrder ?? 0) + 10,
            }).unwrap();
            setKey("");
            setLabel("");
            toast.success("Bank added");
            void refetch();
        } catch (err: unknown) {
            const message =
                (err as { data?: { message?: string } })?.data?.message ||
                "Could not create bank";
            toast.error(String(message));
        }
    }

    async function toggleActive(bank: PaymentBank) {
        try {
            await updateBank({ id: bank.id, active: !bank.active }).unwrap();
            toast.success(bank.active ? "Bank deactivated" : "Bank activated");
            void refetch();
        } catch {
            toast.error("Could not update bank");
        }
    }

    if (isLoading) {
        return (
            <div className="flex justify-center py-16">
                <RestorchSpinner className="size-6" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="rounded-xl border border-hairline bg-card p-4 space-y-3">
                <h3 className="text-sm font-semibold">Add payment bank</h3>
                <div className="grid gap-2 sm:grid-cols-4">
                    <Input
                        placeholder="key (e.g. dashen)"
                        value={key}
                        onChange={e => setKey(e.target.value)}
                        className="h-9"
                    />
                    <Input
                        placeholder="Label"
                        value={label}
                        onChange={e => setLabel(e.target.value)}
                        className="h-9"
                    />
                    <select
                        className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                        value={hint}
                        onChange={e =>
                            setHint(e.target.value as "BANK" | "TELEBIRR")
                        }
                    >
                        <option value="BANK">BANK</option>
                        <option value="TELEBIRR">TELEBIRR</option>
                    </select>
                    <Button
                        type="button"
                        className="h-9 gap-1.5"
                        disabled={creating}
                        onClick={() => void onCreate()}
                    >
                        <Plus className="size-3.5" />
                        Add
                    </Button>
                </div>
            </div>

            <div className="rounded-xl border border-hairline bg-card overflow-hidden">
                <table className="w-full text-sm">
                    <thead className="bg-secondary/40 text-left text-[11px] uppercase tracking-wide text-slate-gray">
                        <tr>
                            <th className="px-4 py-2.5 font-medium">Key</th>
                            <th className="px-4 py-2.5 font-medium">Label</th>
                            <th className="px-4 py-2.5 font-medium">Channel</th>
                            <th className="px-4 py-2.5 font-medium">
                                Verifier
                            </th>
                            <th className="px-4 py-2.5 font-medium">Status</th>
                            <th className="px-4 py-2.5 font-medium text-right">
                                Action
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        {sorted.map(bank => (
                            <tr
                                key={bank.id}
                                className="border-t border-hairline"
                            >
                                <td className="px-4 py-2.5 font-mono text-xs">
                                    {bank.key}
                                </td>
                                <td className="px-4 py-2.5 font-medium">
                                    {bank.label}
                                </td>
                                <td className="px-4 py-2.5 text-xs text-muted-foreground">
                                    {bank.transferChannelHint}
                                </td>
                                <td className="px-4 py-2.5 text-xs">
                                    {bank.verifierSupported ? "Yes" : "No"}
                                </td>
                                <td className="px-4 py-2.5">
                                    <span
                                        className={cn(
                                            "inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium",
                                            bank.active
                                                ? "bg-emerald-500/10 text-emerald-700"
                                                : "bg-secondary text-slate-gray",
                                        )}
                                    >
                                        {bank.active ? "Active" : "Inactive"}
                                    </span>
                                </td>
                                <td className="px-4 py-2.5 text-right">
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-xs"
                                        disabled={updating}
                                        onClick={() => void toggleActive(bank)}
                                    >
                                        {bank.active
                                            ? "Deactivate"
                                            : "Activate"}
                                    </Button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
