"use client";

import { useMemo, useState } from "react";
import { useLocale } from "next-intl";
import { Plus, X } from "lucide-react";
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
    const isAm = useLocale() === "am";
    const { data, isLoading, refetch } = useListPaymentBankCatalogAdminQuery();
    const [createBank, { isLoading: creating }] =
        useCreatePaymentBankMutation();
    const [updateBank, { isLoading: updating }] =
        useUpdatePaymentBankMutation();
    const banks = useMemo(() => data?.data ?? [], [data?.data]);

    const [sheetOpen, setSheetOpen] = useState(false);
    const [key, setKey] = useState("");
    const [label, setLabel] = useState("");
    const [hint, setHint] = useState<"BANK" | "TELEBIRR">("BANK");

    const sorted = useMemo(
        () => [...banks].sort((a, b) => a.sortOrder - b.sortOrder),
        [banks],
    );

    function openSheet() {
        setKey("");
        setLabel("");
        setHint("BANK");
        setSheetOpen(true);
    }

    function closeSheet() {
        if (creating) return;
        setSheetOpen(false);
    }

    async function onCreate() {
        const normalizedKey = key.trim().toLowerCase();
        if (!normalizedKey || !label.trim()) {
            toast.error(
                isAm ? "ቁልፍ እና ስም ያስፈልጋሉ" : "Key and label are required",
            );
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
            setSheetOpen(false);
            toast.success(isAm ? "ባንክ ታክሏል" : "Bank added");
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
        <div className="space-y-4">
            <div className="flex justify-end">
                <Button
                    type="button"
                    className="h-9 gap-1.5"
                    onClick={openSheet}
                >
                    <Plus className="size-3.5" />
                    {isAm ? "ባንክ ጨምር" : "Add payment bank"}
                </Button>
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

            {sheetOpen ? (
                <div className="fixed inset-0 z-[60] flex justify-end bg-black/50 backdrop-blur-[2px]">
                    <button
                        type="button"
                        className="flex-1"
                        aria-label={isAm ? "ዝጋ" : "Close"}
                        onClick={closeSheet}
                    />
                    <aside className="relative flex h-full w-full max-w-md flex-col border-l border-hairline bg-card shadow-2xl">
                        <div className="flex items-center justify-between border-b border-hairline px-5 py-4">
                            <div>
                                <h3 className="text-[16px] font-semibold text-foreground">
                                    {isAm ? "የክፍያ ባንክ ጨምር" : "Add payment bank"}
                                </h3>
                                <p className="mt-0.5 text-[12px] text-muted-foreground">
                                    {isAm
                                        ? "አዲሱ ባንክ ወይም ዋሌት ወደ መድረክ ካታሎግ ይገባል።"
                                        : "The new bank or wallet is added to the platform catalog."}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={closeSheet}
                                className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground"
                            >
                                <X className="size-5" />
                            </button>
                        </div>
                        <form
                            className="flex flex-1 flex-col"
                            onSubmit={event => {
                                event.preventDefault();
                                void onCreate();
                            }}
                        >
                            <div className="flex-1 space-y-4 overflow-y-auto p-5">
                                <label className="block space-y-1.5 text-[12px]">
                                    <span className="font-semibold text-foreground">
                                        {isAm ? "ቁልፍ" : "Key"}
                                    </span>
                                    <Input
                                        placeholder="dashen"
                                        value={key}
                                        onChange={e => setKey(e.target.value)}
                                        className="h-9"
                                        autoFocus
                                    />
                                </label>
                                <label className="block space-y-1.5 text-[12px]">
                                    <span className="font-semibold text-foreground">
                                        {isAm ? "ስም" : "Label"}
                                    </span>
                                    <Input
                                        placeholder="Dashen"
                                        value={label}
                                        onChange={e => setLabel(e.target.value)}
                                        className="h-9"
                                    />
                                </label>
                                <label className="block space-y-1.5 text-[12px]">
                                    <span className="font-semibold text-foreground">
                                        {isAm ? "ቻናል" : "Channel"}
                                    </span>
                                    <select
                                        className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                                        value={hint}
                                        onChange={e =>
                                            setHint(
                                                e.target.value as
                                                    | "BANK"
                                                    | "TELEBIRR",
                                            )
                                        }
                                    >
                                        <option value="BANK">BANK</option>
                                        <option value="TELEBIRR">
                                            TELEBIRR
                                        </option>
                                    </select>
                                </label>
                            </div>
                            <div className="flex items-center justify-end gap-2 border-t border-hairline px-5 py-4">
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="h-9"
                                    onClick={closeSheet}
                                >
                                    {isAm ? "ሰርዝ" : "Cancel"}
                                </Button>
                                <Button
                                    type="submit"
                                    className="h-9 gap-1.5"
                                    disabled={creating}
                                >
                                    <Plus className="size-3.5" />
                                    {creating
                                        ? isAm
                                            ? "በማከል ላይ…"
                                            : "Adding…"
                                        : isAm
                                          ? "ጨምር"
                                          : "Add bank"}
                                </Button>
                            </div>
                        </form>
                    </aside>
                </div>
            ) : null}
        </div>
    );
}
