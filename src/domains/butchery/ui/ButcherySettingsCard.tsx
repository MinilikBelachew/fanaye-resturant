"use client";
import { asApiError } from "@/lib/apiError";

import { ExternalLink } from "lucide-react";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import { Checkbox } from "@/components/ui/checkbox";
import {
    useGetButcherySettingsQuery,
    useUpdateButcherySettingsMutation,
} from "@/context/services/butcheryApi";
import { Link } from "@/i18n/navigation";
import { toast } from "@/lib/toast";

export default function ButcherySettingsCard({
    branchId,
}: {
    branchId?: string;
}) {
    const { data, isLoading } = useGetButcherySettingsQuery(
        branchId ? { branchId } : undefined,
    );
    const [updateButcherySettings, { isLoading: isSaving }] =
        useUpdateButcherySettingsMutation();

    const enabled = data?.butcheryEnabled ?? false;
    const ticketsEnabled = data?.butcherTicketsEnabled ?? false;
    const selectedCategoryId = data?.butcheryCategoryId ?? "";
    const categories = data?.categories ?? [];
    const butchers = data?.butchers ?? [];
    const approveOnlyIds = data?.approveOnlyMembershipIds ?? [];

    const handleToggle = async () => {
        try {
            const next = !enabled;
            await updateButcherySettings({
                branchId,
                butcheryEnabled: next,
            }).unwrap();
            toast.success(
                next
                    ? "Butchery & Meat Counter enabled for this branch."
                    : "Butchery & Meat Counter disabled.",
            );
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message ||
                    "Could not update butchery setting.",
            );
        }
    };

    const handleCategoryChange = async (nextCategoryId: string) => {
        try {
            await updateButcherySettings({
                branchId,
                butcheryCategoryId: nextCategoryId || null,
            }).unwrap();
            toast.success("Butchery menu category updated.");
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message ||
                    "Could not update butchery menu category.",
            );
        }
    };

    const handleTicketsToggle = async () => {
        try {
            const next = !ticketsEnabled;
            await updateButcherySettings({
                branchId,
                butcherTicketsEnabled: next,
            }).unwrap();
            toast.success(
                next
                    ? "Waiter table meat orders will get ticket numbers."
                    : "Waiter table meat orders will not create tickets.",
            );
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message ||
                    "Could not update ticket setting.",
            );
        }
    };

    const handleToggleApproveOnly = async (
        membershipId: string,
        checked: boolean,
    ) => {
        const next = checked
            ? Array.from(new Set([...approveOnlyIds, membershipId]))
            : approveOnlyIds.filter(id => id !== membershipId);
        try {
            await updateButcherySettings({
                branchId,
                approveOnlyMembershipIds: next,
            }).unwrap();
            toast.success(
                checked
                    ? "Butcher set to Approve only (cannot sell)."
                    : "Butcher can sell again.",
            );
        } catch (err: unknown) {
            toast.error(
                asApiError(err).data?.message ||
                    "Could not update approve-only butchers.",
            );
        }
    };

    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <h3 className="text-[12px] font-normal text-foreground sm:text-[13px] sm:font-medium">
                        Butchery &amp; Meat Counter
                    </h3>
                    <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                        Sell menu portions with butcher staff, takeaway
                        approval, and dine-in kitchen dispatch.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {enabled ? (
                        <Link
                            href="/butchery"
                            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-hairline px-2.5 text-[11px] font-medium text-foreground hover:bg-muted/50"
                        >
                            Open
                            <ExternalLink className="size-3.5" />
                        </Link>
                    ) : null}
                    <SettingsToggle
                        enabled={enabled}
                        disabled={isLoading || isSaving}
                        onToggle={() => void handleToggle()}
                    />
                </div>
            </div>

            {enabled ? (
                <div className="mt-3 space-y-4 border-t border-hairline pt-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                            <div className="text-xs font-semibold text-foreground">
                                Tickets for waiter table meat
                            </div>
                            <p className="max-w-xl text-[11px] text-muted-foreground leading-relaxed">
                                When on, meat sent from a waiter table gets a
                                short ticket number for butcher print and waiter
                                lookup. Customer walk-up print at butcher still
                                works either way.
                            </p>
                        </div>
                        <SettingsToggle
                            enabled={ticketsEnabled}
                            disabled={isLoading || isSaving}
                            onToggle={() => void handleTicketsToggle()}
                        />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <div className="text-xs font-semibold text-foreground">
                                Butchery Menu Category
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Pick which menu category the Butcher sees (e.g.
                                Meat / Butchery). Leave on &ldquo;All
                                Categories&rdquo; to show the whole menu.
                            </p>
                        </div>
                        <select
                            value={selectedCategoryId}
                            disabled={isLoading || isSaving}
                            onChange={e =>
                                void handleCategoryChange(e.target.value)
                            }
                            className="h-9 min-w-[220px] rounded-md border border-input bg-background px-3 text-xs"
                        >
                            <option value="">All Categories (Default)</option>
                            {categories.map(cat => (
                                <option key={cat.id} value={cat.id}>
                                    {cat.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <div>
                            <div className="text-xs font-semibold text-foreground">
                                Approve-only butchers
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Checked staff can approve / reject takeaway
                                sales only — they cannot record sales or send
                                meat to kitchen. Leave unchecked so both can
                                sell (still can&apos;t approve their own sale).
                            </p>
                        </div>
                        {butchers.length === 0 ? (
                            <p className="rounded-lg border border-dashed border-border px-3 py-2.5 text-[11px] text-muted-foreground">
                                No butcher staff on this branch yet. Assign the
                                Butcher role in HR → Directory first.
                            </p>
                        ) : (
                            <div className="space-y-1.5 rounded-lg border border-hairline bg-secondary/20 p-2.5">
                                {butchers.map(b => {
                                    const checked = approveOnlyIds.includes(
                                        b.membershipId,
                                    );
                                    return (
                                        <label
                                            key={b.membershipId}
                                            className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 hover:bg-background/80"
                                        >
                                            <Checkbox
                                                checked={checked}
                                                disabled={isLoading || isSaving}
                                                onCheckedChange={value =>
                                                    void handleToggleApproveOnly(
                                                        b.membershipId,
                                                        value === true,
                                                    )
                                                }
                                            />
                                            <span className="min-w-0 flex-1">
                                                <span className="block text-xs font-medium text-foreground">
                                                    {b.name}
                                                </span>
                                                {b.email ? (
                                                    <span className="block truncate text-[10px] text-muted-foreground">
                                                        {b.email}
                                                    </span>
                                                ) : null}
                                            </span>
                                            <span className="shrink-0 text-[10px] font-semibold text-muted-foreground">
                                                {checked
                                                    ? "Approve only"
                                                    : "Can sell"}
                                            </span>
                                        </label>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            ) : null}
        </section>
    );
}
