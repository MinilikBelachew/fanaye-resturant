"use client";

import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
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
    const t = useTranslations("rooms");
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
            toast.success(t("managerRooms.settingsSavedToast"));
        } catch (err) {
            toast.fromUnknown(err, t("managerRooms.settingsSaveFailed"));
        }
    }

    const handleMarkClean = useCallback(
        async (room: HotelRoom) => {
            try {
                await markClean(room.id).unwrap();
                toast.success(
                    t("managerRooms.roomNowAvailableToast", {
                        room: room.roomNumber,
                    }),
                );
            } catch (err) {
                toast.fromUnknown(
                    err,
                    t("managerRooms.roomStatusUpdateFailed"),
                );
            }
        },
        [markClean, t],
    );

    const onArchive = useCallback(
        async (id: string, label: string) => {
            if (!confirm(t("managerRooms.archiveConfirmPrompt", { label })))
                return;
            try {
                await archiveRoom(id).unwrap();
                toast.success(t("managerRooms.archivedToast", { label }));
            } catch (err) {
                toast.fromUnknown(err, t("managerRooms.archiveFailed"));
            }
        },
        [archiveRoom, t],
    );

    async function handleAddCoverage(e: React.FormEvent) {
        e.preventDefault();
        if (!covFloor.trim() || !covWaiterId) {
            toast.error(t("managerRooms.selectFloorWaiterError"));
            return;
        }
        try {
            await upsertCoverage({
                floor: covFloor.trim(),
                waiterMembershipId: covWaiterId,
            }).unwrap();
            toast.success(t("managerRooms.coverageSavedToast"));
            setCovFloor("");
            setCovWaiterId("");
        } catch (err) {
            toast.fromUnknown(err, t("managerRooms.coverageSaveFailed"));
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
