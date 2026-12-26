import { useEffect, useMemo, useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import { useAdminStaffQuery } from "@/context/services/staffApi";
import {
    useGetChefSettingsQuery,
    useGetStationsQuery,
} from "@/context/services/stationsApi";
import { useGetButcherySettingsQuery } from "@/context/services/butcheryApi";

export function useStaffRoles() {
    const t = useTranslations("managerStaff");
    const locale = useLocale();
    const isAmharic = locale === "am";
    const tCommon = useTranslations("common");
    const dispatch = useAppDispatch();
    const isOpen = useAppSelector(state => state.identity.isAddEditOpen);
    const editingStaff = useAppSelector(state => state.identity.editingStaff);
    const serviceMode = useAppSelector(
        state => state.identity.session?.serviceMode,
    );
    const sessionRoleCode = useAppSelector(
        state => state.identity.session?.roleCode,
    );
    const hasMainWarehouse = useAppSelector(
        state => state.identity.session?.hasMainWarehouse === true,
    );
    const sessionFloorMode = useAppSelector(
        state => state.identity.session?.waiterFloorMode,
    );
    const isEditMode = Boolean(editingStaff && editingStaff.name);

    const [targetBranchId, setTargetBranchId] = useState<string | undefined>();
    useEffect(() => {
        if (!isOpen) {
            return;
        }
        const stored =
            typeof window !== "undefined"
                ? sessionStorage.getItem("fanaye.staffTargetBranchId") ||
                  undefined
                : undefined;
        setTargetBranchId(stored);
    }, [isOpen]);
    const { data: staffData } = useAdminStaffQuery(
        targetBranchId ? { branchId: targetBranchId } : undefined,
        {
            skip: !isOpen,
        },
    );
    const { data: dbStations = [] } = useGetStationsQuery(undefined, {
        skip: !isOpen,
    });
    const { data: chefSettings } = useGetChefSettingsQuery(
        targetBranchId ? { branchId: targetBranchId } : undefined,
        { skip: !isOpen },
    );
    const { data: butcherySettings } = useGetButcherySettingsQuery(
        targetBranchId ? { branchId: targetBranchId } : undefined,
        { skip: !isOpen },
    );
    const shifts = useMemo(() => staffData?.shifts ?? [], [staffData?.shifts]);
    const shiftIds = useMemo(() => shifts.map(s => s.id), [shifts]);
    const primaryShiftId = shiftIds[0] ?? "";
    const rosterMode =
        (chefSettings?.waiterFloorMode ?? sessionFloorMode) === "ROSTER";

    const activeStations = useMemo(() => {
        return dbStations.filter(
            st => st.status !== "INACTIVE" && st.enabled !== false,
        );
    }, [dbStations]);

    const allRoles = useMemo(() => {
        if (serviceMode === "BAKERY") {
            return [
                {
                    id: "cashier",
                    label: t("roleCashier"),
                    description: t("roleCashierDesc"),
                },
            ];
        }

        const isOwner =
            !sessionRoleCode ||
            sessionRoleCode === "OWNER_ADMIN" ||
            editingStaff?.role === "manager" ||
            editingStaff?.role === "store_manager";
        const canAssignBranchStore = !hasMainWarehouse;

        const baseRoles = [
            ...(isOwner
                ? [
                      {
                          id: "manager",
                          label: t("roleManager"),
                          description: t("roleManagerDesc"),
                      },
                  ]
                : []),
            ...(isOwner || canAssignBranchStore
                ? [
                      {
                          id: "store_manager",
                          label: hasMainWarehouse
                              ? t("roleStoreManager")
                              : t("roleBranchStorekeeper"),
                          description: hasMainWarehouse
                              ? t("roleStoreManagerDesc")
                              : t("roleBranchStorekeeperDesc"),
                      },
                  ]
                : []),
            {
                id: "fnb_manager",
                label: t("roleFnbManager"),
                description: t("roleFnbManagerDesc"),
            },
            {
                id: "supervisor",
                label: t("roleSupervisor"),
                description: t("roleSupervisorDesc"),
            },
            {
                id: "waiter",
                label: t("roleWaiter"),
                description: t("roleWaiterDesc"),
            },
            {
                id: "dispatcher",
                label: t("roleDispatcher"),
                description: t("roleDispatcherDesc"),
            },
            {
                id: "cashier",
                label: t("roleCashier"),
                description: t("roleCashierDesc"),
            },
            {
                id: "receptionist",
                label: t("roleReceptionist"),
                description: t("roleReceptionistDesc"),
            },
            {
                id: "driver",
                label: t("roleDriver"),
                description: t("roleDriverDesc"),
            },
            {
                id: "purchaser",
                label: t("rolePurchaser"),
                description: t("rolePurchaserDesc"),
            },
            ...(chefSettings?.chefAssignmentEnabled ||
            editingStaff?.role === "chef"
                ? [
                      {
                          id: "chef",
                          label: t("roleChef"),
                          description: t("roleChefDesc"),
                      },
                  ]
                : []),
            ...(butcherySettings?.butcheryEnabled ||
            editingStaff?.role === "butcher"
                ? [
                      {
                          id: "butcher",
                          label: t("roleButcher"),
                          description: t("roleButcherDesc"),
                      },
                  ]
                : []),
        ];

        const stationRoles = activeStations.map(st => ({
            id: `station:${st.id}`,
            stationId: st.id,
            stationCode: st.code || st.name.toUpperCase().replace(/\s+/g, "_"),
            label: t("stationRoleLabel", { name: st.name }),
            description:
                st.description || t("stationRoleDesc", { name: st.name }),
            isStation: true,
            color: st.color,
        }));

        const fallbackStations =
            activeStations.length === 0
                ? [
                      {
                          id: "kitchen",
                          label: t("fallbackKitchen"),
                          description: t("fallbackKitchenDesc"),
                          isStation: true,
                      },
                      {
                          id: "barista",
                          label: t("fallbackBarista"),
                          description: t("fallbackBaristaDesc"),
                          isStation: true,
                      },
                      {
                          id: "cakes",
                          label: t("fallbackCakes"),
                          description: t("fallbackCakesDesc"),
                          isStation: true,
                      },
                      {
                          id: "soft_drinks",
                          label: t("fallbackSoftDrinks"),
                          description: t("fallbackSoftDrinksDesc"),
                          isStation: true,
                      },
                  ]
                : [];

        return [
            ...baseRoles,
            ...(activeStations.length > 0 ? stationRoles : fallbackStations),
        ];
    }, [
        activeStations,
        butcherySettings?.butcheryEnabled,
        chefSettings?.chefAssignmentEnabled,
        editingStaff?.role,
        hasMainWarehouse,
        serviceMode,
        sessionRoleCode,
        t,
    ]);

    return {
        t,
        tCommon,
        isAmharic,
        dispatch,
        isOpen,
        editingStaff,
        sessionRoleCode,
        hasMainWarehouse,
        isEditMode,
        staffData,
        shifts,
        shiftIds,
        primaryShiftId,
        rosterMode,
        activeStations,
        allRoles,
        targetBranchId,
    };
}
