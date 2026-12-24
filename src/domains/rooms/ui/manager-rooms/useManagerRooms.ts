"use client";

import { useCallback, useMemo, useState } from "react";
import {
    useArchiveHotelRoomMutation,
    useDeleteRoomCoverageMutation,
    useHotelRoomsQuery,
    useMarkRoomCleanMutation,
    useRoomCoveragesQuery,
    useRoomSettingsQuery,
    useRoomWaitersQuery,
    useUpdateRoomSettingsMutation,
    useUpsertRoomCoverageMutation,
    type HotelRoom,
} from "@/context/services/roomsApi";
import { toast } from "@/lib/toast";

/** Queries, mutations, and action handlers for ManagerRoomsBoard. */
export function useManagerRooms() {
    const { data: settingsRes, isLoading: settingsLoading } =
        useRoomSettingsQuery();
    const enabled = Boolean(settingsRes?.data.roomServiceEnabled);
    const { data: roomsRes, isLoading: roomsLoading } = useHotelRoomsQuery(
        undefined,
        { skip: !enabled },
    );
    const { data: waitersRes } = useRoomWaitersQuery();
    const { data: coveragesRes } = useRoomCoveragesQuery(undefined, {
        skip: !enabled,
    });
    const [updateSettings, { isLoading: savingSettings }] =
        useUpdateRoomSettingsMutation();
    const [markClean, { isLoading: markingClean }] = useMarkRoomCleanMutation();
    const [archiveRoom] = useArchiveHotelRoomMutation();
    const [upsertCoverage, { isLoading: savingCov }] =
        useUpsertRoomCoverageMutation();
    const [deleteCoverage] = useDeleteRoomCoverageMutation();

    const settings = settingsRes?.data;
    const rooms = useMemo(() => roomsRes?.data ?? [], [roomsRes?.data]);
    const waiters = useMemo(() => waitersRes?.data ?? [], [waitersRes?.data]);
    const coverages = useMemo(
        () => coveragesRes?.data ?? [],
        [coveragesRes?.data],
    );

    const [sheetOpen, setSheetOpen] = useState(false);
    const [editingRoom, setEditingRoom] = useState<HotelRoom | null>(null);
    const [showSettings, setShowSettings] = useState(false);
    const [covFloor, setCovFloor] = useState("");
    const [covWaiterId, setCovWaiterId] = useState("");

    const available = rooms.filter(r => r.status === "AVAILABLE").length;
    const occupied = rooms.filter(r => r.status === "OCCUPIED").length;
    const cleaning = rooms.filter(r => r.status === "CLEANING").length;

    const distinctFloors = useMemo(
        () =>
            [
                ...new Set(
                    rooms
                        .map(r => r.floor)
                        .filter((f): f is string => Boolean(f)),
                ),
            ].sort(),
        [rooms],
    );

    async function toggleFeature(
        key: "roomServiceEnabled" | "breakfastEntitlementEnabled",
        value: boolean,
    ) {
        try {
            await updateSettings({ [key]: value }).unwrap();
            toast.success("Settings saved");
        } catch (err) {
            toast.fromUnknown(err, "Could not save settings");
        }
    }

    const handleMarkClean = useCallback(
        async (room: HotelRoom) => {
            try {
                await markClean(room.id).unwrap();
                toast.success(`Room ${room.roomNumber} is now available`);
            } catch (err) {
                toast.fromUnknown(err, "Could not update room status");
            }
        },
        [markClean],
    );

    const onArchive = useCallback(
        async (id: string, label: string) => {
            if (!confirm(`Archive Room ${label}? This cannot be undone.`))
                return;
            try {
                await archiveRoom(id).unwrap();
                toast.success(`Room ${label} archived`);
            } catch (err) {
                toast.fromUnknown(err, "Could not archive room");
            }
        },
        [archiveRoom],
    );

    async function handleAddCoverage(e: React.FormEvent) {
        e.preventDefault();
        if (!covFloor.trim() || !covWaiterId) {
            toast.error("Select a floor and waiter");
            return;
        }
        try {
            await upsertCoverage({
                floor: covFloor.trim(),
                waiterMembershipId: covWaiterId,
            }).unwrap();
            toast.success("Floor waiter coverage saved");
            setCovFloor("");
            setCovWaiterId("");
        } catch (err) {
            toast.fromUnknown(err, "Could not save floor coverage");
        }
    }

    return {
        settings,
        settingsLoading,
        enabled,
        rooms,
        roomsLoading,
        waiters,
        coverages,
        savingSettings,
        markingClean,
        savingCov,
        sheetOpen,
        setSheetOpen,
        editingRoom,
        setEditingRoom,
        showSettings,
        setShowSettings,
        covFloor,
        setCovFloor,
        covWaiterId,
        setCovWaiterId,
        available,
        occupied,
        cleaning,
        distinctFloors,
        toggleFeature,
        handleMarkClean,
        onArchive,
        handleAddCoverage,
        deleteCoverage,
    };
}
