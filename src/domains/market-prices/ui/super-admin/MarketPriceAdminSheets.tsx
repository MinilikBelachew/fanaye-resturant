"use client";

import { Camera, Trash2, Upload, X } from "lucide-react";
import { filePublicUrl } from "@/domains/catalog/application/mapAdminMenu";
import type { SuperAdminMarketPricesState } from "./useSuperAdminMarketPrices";

export function MarketPriceAdminSheets({
    m,
}: {
    m: SuperAdminMarketPricesState;
}) {
    return (
        <>
            {m.itemSheetOpen ? (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
                    <div
                        className="fixed inset-0"
                        onClick={() => m.setItemSheetOpen(false)}
                    />
                    <div className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border bg-card shadow-2xl">
                        <div className="flex items-center justify-between border-b border-border px-6 py-4">
                            <h2 className="text-lg font-semibold text-foreground">
                                {m.editingItem
                                    ? "Edit Market Item"
                                    : "Add Market Item"}
                            </h2>
                            <button
                                type="button"
                                onClick={() => m.setItemSheetOpen(false)}
                                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={e => void m.handleSaveItem(e)}
                            className="flex flex-1 flex-col overflow-y-auto px-6 py-5"
                        >
                            <div className="flex-1 space-y-4">
                                <div>
                                    <label className="mb-1.5 block text-xs font-medium text-foreground">
                                        Item Photo (Optional)
                                    </label>
                                    {m.itemPhotoUrl ? (
                                        <div className="relative h-40 w-full overflow-hidden rounded-2xl border border-border bg-muted">
                                            <img
                                                src={
                                                    filePublicUrl(
                                                        m.itemPhotoUrl,
                                                    ) ?? m.itemPhotoUrl
                                                }
                                                alt="Item preview"
                                                className="h-full w-full object-cover"
                                            />
                                            <div className="absolute inset-x-3 bottom-3 flex justify-end gap-2">
                                                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-background/90 px-3 py-1.5 text-xs font-medium text-foreground shadow-sm">
                                                    <Upload className="h-3.5 w-3.5" />
                                                    <span>Change</span>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        disabled={
                                                            m.isUploadingPhoto
                                                        }
                                                        onChange={e =>
                                                            void m.handlePhotoChange(
                                                                e,
                                                            )
                                                        }
                                                        className="hidden"
                                                    />
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        m.setItemPhotoUrl("")
                                                    }
                                                    className="inline-flex items-center gap-1 rounded-xl bg-rose-600/90 px-3 py-1.5 text-xs font-medium text-white shadow-sm"
                                                >
                                                    <Trash2 className="h-3.5 w-3.5" />
                                                    <span>Remove</span>
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <label className="flex h-32 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border bg-muted/30 text-center hover:border-primary/50">
                                            <Camera className="h-5 w-5 text-primary" />
                                            <span className="text-xs font-medium text-foreground">
                                                {m.isUploadingPhoto
                                                    ? "Uploading..."
                                                    : "Click to upload item photo"}
                                            </span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                disabled={m.isUploadingPhoto}
                                                onChange={e =>
                                                    void m.handlePhotoChange(e)
                                                }
                                                className="hidden"
                                            />
                                        </label>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-foreground">
                                        Item Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={m.itemName}
                                        onChange={e =>
                                            m.setItemName(e.target.value)
                                        }
                                        placeholder="e.g. Red Onion"
                                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-foreground">
                                            Category *
                                        </label>
                                        <select
                                            required
                                            value={m.itemCatId}
                                            onChange={e =>
                                                m.setItemCatId(e.target.value)
                                            }
                                            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                        >
                                            {m.categories.map(c => (
                                                <option key={c.id} value={c.id}>
                                                    {c.name}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="mb-1 block text-xs font-medium text-foreground">
                                            Unit *
                                        </label>
                                        <select
                                            required
                                            value={m.itemUnitId}
                                            onChange={e =>
                                                m.setItemUnitId(e.target.value)
                                            }
                                            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                        >
                                            {m.units.map(u => (
                                                <option key={u.id} value={u.id}>
                                                    {u.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-foreground">
                                        Description (Optional)
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={m.itemDesc}
                                        onChange={e =>
                                            m.setItemDesc(e.target.value)
                                        }
                                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                    />
                                </div>

                                <div className="flex flex-wrap gap-4 pt-1">
                                    <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
                                        <input
                                            type="checkbox"
                                            checked={m.itemFeatured}
                                            onChange={e =>
                                                m.setItemFeatured(
                                                    e.target.checked,
                                                )
                                            }
                                            className="h-4 w-4 rounded border-border"
                                        />
                                        Featured on Landing Page
                                    </label>
                                    {m.editingItem ? (
                                        <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
                                            <input
                                                type="checkbox"
                                                checked={m.itemActive}
                                                onChange={e =>
                                                    m.setItemActive(
                                                        e.target.checked,
                                                    )
                                                }
                                                className="h-4 w-4 rounded border-border"
                                            />
                                            Active
                                        </label>
                                    ) : null}
                                </div>
                            </div>

                            <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
                                <button
                                    type="button"
                                    onClick={() => m.setItemSheetOpen(false)}
                                    className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={
                                        m.isCreatingItem || m.isUpdatingItem
                                    }
                                    className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                                >
                                    {m.isCreatingItem || m.isUpdatingItem
                                        ? "Saving..."
                                        : "Save Item"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}

            {m.reporterSheetOpen ? (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs">
                    <div
                        className="fixed inset-0"
                        onClick={() => m.setReporterSheetOpen(false)}
                    />
                    <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-2xl">
                        <div className="flex items-center justify-between border-b border-border px-6 py-4">
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">
                                    Add Market Reporter
                                </h2>
                                <p className="text-xs text-muted-foreground">
                                    Creates a restricted account for posting
                                    market prices.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => m.setReporterSheetOpen(false)}
                                className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={e => void m.handleCreateReporter(e)}
                            className="flex flex-1 flex-col justify-between px-6 py-5"
                        >
                            <div className="space-y-4">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-foreground">
                                        Full Name *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={m.repName}
                                        onChange={e =>
                                            m.setRepName(e.target.value)
                                        }
                                        placeholder="e.g. Dawit Tadesse"
                                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-foreground">
                                        Phone Number *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={m.repPhone}
                                        onChange={e =>
                                            m.setRepPhone(e.target.value)
                                        }
                                        placeholder="+2519..."
                                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-foreground">
                                        Email (Optional)
                                    </label>
                                    <input
                                        type="email"
                                        value={m.repEmail}
                                        onChange={e =>
                                            m.setRepEmail(e.target.value)
                                        }
                                        placeholder="reporter@domain.com"
                                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                    />
                                </div>
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-foreground">
                                        Initial Password *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        minLength={4}
                                        value={m.repPassword}
                                        onChange={e =>
                                            m.setRepPassword(e.target.value)
                                        }
                                        placeholder="Minimum 4 characters"
                                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground"
                                    />
                                </div>
                            </div>

                            <div className="mt-6 flex justify-end gap-2 border-t border-border pt-4">
                                <button
                                    type="button"
                                    onClick={() =>
                                        m.setReporterSheetOpen(false)
                                    }
                                    className="rounded-xl border border-border px-4 py-2 text-sm font-medium text-foreground hover:bg-muted"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={m.isCreatingReporter}
                                    className="rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90 disabled:opacity-50"
                                >
                                    {m.isCreatingReporter
                                        ? "Creating..."
                                        : "Create Reporter"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            ) : null}
        </>
    );
}
