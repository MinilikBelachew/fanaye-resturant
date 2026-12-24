"use client";

import { Plus, Trash2, Users } from "lucide-react";
import {
    type BranchWaiterOption,
    type RoomFloorCoverage,
    type RoomServiceSettings,
} from "@/context/services/roomsApi";
import { Input } from "@/components/ui/input";
import { ToggleRow } from "./RoomFormSheet";

/** Hotel room-service settings toggles and floor waiter coverage assignment panel. */
export default function RoomsSettingsPanel({
    settings,
    enabled,
    savingSettings,
    savingCov,
    distinctFloors,
    waiters,
    coverages,
    covFloor,
    setCovFloor,
    covWaiterId,
    setCovWaiterId,
    toggleFeature,
    handleAddCoverage,
    deleteCoverage,
}: {
    settings: RoomServiceSettings | undefined;
    enabled: boolean;
    savingSettings: boolean;
    savingCov: boolean;
    distinctFloors: string[];
    waiters: BranchWaiterOption[];
    coverages: RoomFloorCoverage[];
    covFloor: string;
    setCovFloor: (value: string) => void;
    covWaiterId: string;
    setCovWaiterId: (value: string) => void;
    toggleFeature: (
        key: "roomServiceEnabled" | "breakfastEntitlementEnabled",
        value: boolean,
    ) => Promise<void>;
    handleAddCoverage: (e: React.FormEvent) => Promise<void>;
    deleteCoverage: (id: string) => unknown;
}) {
    return (
        <section className="space-y-3">
            <ToggleRow
                label="Hotel & Room Service"
                description="Enable hotel rooms, reservations, folios, and room service ordering"
                checked={settings?.roomServiceEnabled ?? false}
                disabled={savingSettings}
                onChange={v => void toggleFeature("roomServiceEnabled", v)}
            />
            <ToggleRow
                label="Breakfast entitlement"
                description={
                    settings?.breakfastEntitlementEnabled
                        ? `Window ${settings.breakfastValidFromLocal}–${settings.breakfastValidToLocal}`
                        : "Track daily included breakfast redemption per stay"
                }
                checked={settings?.breakfastEntitlementEnabled ?? false}
                disabled={savingSettings || !enabled}
                onChange={v =>
                    void toggleFeature("breakfastEntitlementEnabled", v)
                }
            />

            {enabled && (
                <div className="space-y-3 rounded-2xl border border-hairline bg-card p-4">
                    <div className="flex items-center gap-2">
                        <Users className="size-4 text-brand" />
                        <div>
                            <p className="text-[13px] font-semibold">
                                Floor Waiter Coverage (Room Service)
                            </p>
                            <p className="text-[11px] text-slate-gray">
                                Assign waiters to entire floors so they see
                                in-house rooms under Waiter → Rooms.
                            </p>
                        </div>
                    </div>
                    <form
                        onSubmit={handleAddCoverage}
                        className="flex flex-col gap-2 sm:flex-row"
                    >
                        <Input
                            list="hotel-floors-list"
                            value={covFloor}
                            onChange={e => setCovFloor(e.target.value)}
                            placeholder="Floor (e.g. 1, 2, 3)"
                            className="h-9 rounded-xl sm:w-40"
                        />
                        <datalist id="hotel-floors-list">
                            {distinctFloors.map(f => (
                                <option key={f} value={f} />
                            ))}
                        </datalist>
                        <select
                            value={covWaiterId}
                            onChange={e => setCovWaiterId(e.target.value)}
                            className="h-9 flex-1 rounded-xl border border-input bg-background px-3 text-[12px]"
                        >
                            <option value="">Select waiter…</option>
                            {waiters.map(w => (
                                <option key={w.id} value={w.id}>
                                    {w.displayName}
                                </option>
                            ))}
                        </select>
                        <button
                            type="submit"
                            disabled={savingCov}
                            className="inline-flex h-9 items-center justify-center gap-1 rounded-xl bg-foreground px-3.5 text-[12px] font-semibold text-background hover:bg-foreground/90 disabled:opacity-50"
                        >
                            <Plus className="size-3.5" />
                            Assign
                        </button>
                    </form>
                    {coverages.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                            {coverages.map(c => (
                                <span
                                    key={c.id}
                                    className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-secondary/50 px-3 py-1 text-[12px]"
                                >
                                    <span className="font-semibold">
                                        Floor {c.floor}
                                    </span>
                                    <span className="text-slate-gray">
                                        → {c.waiterName}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() =>
                                            void deleteCoverage(c.id)
                                        }
                                        className="ml-0.5 text-slate-gray hover:text-destructive"
                                    >
                                        <Trash2 className="size-3" />
                                    </button>
                                </span>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
