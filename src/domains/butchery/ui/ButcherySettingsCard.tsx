"use client";

import { useState } from "react";
import { ExternalLink, Plus, X } from "lucide-react";
import SettingsToggle from "@/components/custom/molecules/SettingsToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
    const selectedCategoryId = data?.butcheryCategoryId ?? "";
    const categories = data?.categories ?? [];
    const prepStyles = data?.prepStyles ?? [];
    const [newStyle, setNewStyle] = useState("");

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
        } catch (err: any) {
            toast.error(
                err?.data?.message || "Could not update butchery setting.",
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
        } catch (err: any) {
            toast.error(
                err?.data?.message ||
                    "Could not update butchery menu category.",
            );
        }
    };

    const handleAddStyle = async () => {
        const trimmed = newStyle.trim();
        if (!trimmed) return;
        if (prepStyles.some(s => s.toLowerCase() === trimmed.toLowerCase())) {
            setNewStyle("");
            return;
        }
        try {
            await updateButcherySettings({
                branchId,
                prepStyles: [...prepStyles, trimmed],
            }).unwrap();
            setNewStyle("");
            toast.success("Preparation style added.");
        } catch (err: any) {
            toast.error(
                err?.data?.message || "Could not add preparation style.",
            );
        }
    };

    const handleRemoveStyle = async (style: string) => {
        const next = prepStyles.filter(s => s !== style);
        if (next.length === 0) {
            toast.error("Keep at least one preparation style.");
            return;
        }
        try {
            await updateButcherySettings({
                branchId,
                prepStyles: next,
            }).unwrap();
            toast.success("Preparation style removed.");
        } catch (err: any) {
            toast.error(
                err?.data?.message || "Could not remove preparation style.",
            );
        }
    };

    return (
        <section className="rounded-xl border border-hairline bg-card p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                    <h3 className="text-[13px] font-semibold text-foreground">
                        Butchery &amp; Meat Counter
                    </h3>
                    <p className="max-w-2xl text-[12px] text-muted-foreground leading-relaxed">
                        Sell meat by kg with butcher staff, takeaway approval,
                        and dine-in kitchen dispatch.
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
                                Dine-In Preparation Styles
                            </div>
                            <p className="text-[11px] text-muted-foreground">
                                Pre-created quick buttons for the Butcher when
                                sending meat to the Kitchen (e.g. Tibs,
                                Gashlight, Kurt).
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                            {prepStyles.map(style => (
                                <span
                                    key={style}
                                    className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground"
                                >
                                    <span>{style}</span>
                                    <button
                                        type="button"
                                        disabled={isSaving}
                                        onClick={() =>
                                            void handleRemoveStyle(style)
                                        }
                                        className="text-muted-foreground hover:text-rose-600"
                                    >
                                        <X className="size-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                        <div className="flex items-center gap-2 max-w-sm">
                            <Input
                                value={newStyle}
                                onChange={e => setNewStyle(e.target.value)}
                                placeholder="Add prep style (e.g. Shekla Tibs)"
                                className="h-8 text-xs"
                            />
                            <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isSaving || !newStyle.trim()}
                                onClick={() => void handleAddStyle()}
                                className="h-8 text-xs shrink-0"
                            >
                                <Plus className="mr-1 size-3" />
                                Add
                            </Button>
                        </div>
                    </div>
                </div>
            ) : null}
        </section>
    );
}
