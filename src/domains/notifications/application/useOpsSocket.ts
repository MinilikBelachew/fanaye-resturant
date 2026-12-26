"use client";

import { localizeOpsNotification } from "@/domains/notifications/application/localizeOpsNotification";

import { useEffect, useRef } from "react";
import { io, type Socket } from "socket.io-client";
import { SOCKET_BASE_URL } from "@/context/env";
import { useAppDispatch, useAppSelector } from "@/context/hooks";
import { api } from "@/context/services";
import { useListNotificationsQuery } from "@/context/services/notificationsApi";
import {
    hydrateInbox,
    pushNotification,
    setConnected,
} from "@/context/slices/notificationsSlice";
import {
    isNotificationVisibleForRole,
    type OpsNotification,
} from "@/domains/notifications/domain/opsNotification";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { toast } from "@/lib/toast";

function invalidateForType(
    dispatch: ReturnType<typeof useAppDispatch>,
    type: string,
) {
    if (type === "customer.arrived") {
        dispatch(api.util.invalidateTags(["Biometrics", "Notifications"]));
    }
    if (
        type === "item.ready" ||
        type === "item.delayed" ||
        type === "ticket.queued" ||
        type === "ticket.unacknowledged" ||
        type === "ticket.updated" ||
        type === "ticket.stale" ||
        type === "branch.rush_mode.toggled"
    ) {
        dispatch(
            api.util.invalidateTags([
                "Station",
                "Floor",
                "Order",
                "Notifications",
            ]),
        );
    }
    if (type === "station.status.changed" || type === "floor.updated") {
        dispatch(
            api.util.invalidateTags([
                "Station",
                "Menu",
                "Order",
                "Floor",
                ...(type === "station.status.changed"
                    ? (["Auth"] as const)
                    : []),
            ]),
        );
    }
    if (type === "menu.item.availability") {
        dispatch(
            api.util.invalidateTags([
                "Menu",
                "Order",
                "Station",
                "Notifications",
            ]),
        );
    }
    if (
        type === "approval.decided" ||
        type === "approval.requested" ||
        type === "bill.request.created" ||
        type === "bill.ready" ||
        type.startsWith("payment.")
    ) {
        dispatch(
            api.util.invalidateTags([
                ...(type.startsWith("approval.")
                    ? (["Approvals"] as const)
                    : []),
                "Bill",
                "OutsideOrders",
                "Finance",
                "Rooms",
                "Cash",
                "Floor",
                "Order",
                "DailyClose",
                "Notifications",
            ]),
        );
    }
    if (type.startsWith("cash_drop")) {
        dispatch(api.util.invalidateTags(["Cash", "Notifications"]));
    }
    if (type === "production.exception") {
        dispatch(
            api.util.invalidateTags([
                "Approvals",
                "Order",
                "Floor",
                "Notifications",
            ]),
        );
    }
    if (type.startsWith("guest.")) {
        dispatch(api.util.invalidateTags(["Floor", "Order", "Notifications"]));
    }
    if (type.startsWith("leave.")) {
        dispatch(api.util.invalidateTags(["Floor", "Notifications"]));
    }
    if (type.startsWith("outside_order.")) {
        dispatch(
            api.util.invalidateTags([
                "OutsideOrders",
                "Floor",
                "Bill",
                "Notifications",
            ]),
        );
    }
    if (type.startsWith("material.issue.")) {
        dispatch(
            api.util.invalidateTags([
                "Materials",
                "OutsideOrders",
                "Notifications",
            ]),
        );
    }
    if (type.startsWith("inventory.")) {
        dispatch(api.util.invalidateTags(["Inventory", "Notifications"]));
    }
    if (type.startsWith("marketing.")) {
        dispatch(api.util.invalidateTags(["Marketing", "Notifications"]));
    }
    if (type.startsWith("talent.")) {
        dispatch(api.util.invalidateTags(["Talent", "Notifications"]));
    }
    if (type.startsWith("market.prices")) {
        dispatch(api.util.invalidateTags(["MarketPrices"]));
    }
    if (type.startsWith("testimonials.")) {
        dispatch(api.util.invalidateTags(["Marketing"]));
    }
}

export function useOpsSocket() {
    const dispatch = useAppDispatch();
    const accessToken = useAppSelector(state => state.identity.accessToken);
    const staff = useAppSelector(selectCurrentStaff);
    const staffKey = staff?.id ?? null;
    const role = staff?.role ?? "";
    const socketRef = useRef<Socket | null>(null);
    const seenRef = useRef<Set<string>>(new Set());
    const staffRef = useRef(staff);
    staffRef.current = staff;

    const { data: inbox } = useListNotificationsQuery(
        { page: 1, limit: 40 },
        { skip: !accessToken || !staffKey },
    );

    useEffect(() => {
        if (!inbox?.data || !role) return;
        dispatch(
            hydrateInbox(
                inbox.data.filter(note =>
                    isNotificationVisibleForRole(note.type, role),
                ),
            ),
        );
    }, [dispatch, inbox?.data, role]);

    useEffect(() => {
        if (!accessToken || !staffKey) {
            socketRef.current?.disconnect();
            socketRef.current = null;
            dispatch(setConnected(false));
            return;
        }

        const base = (SOCKET_BASE_URL || "").replace(/\/+$/, "");
        const socket = io(`${base}/ops`, {
            auth: { token: accessToken },
            transports: ["websocket", "polling"],
            reconnection: true,
            reconnectionDelay: 1200,
            reconnectionDelayMax: 10_000,
        });
        socketRef.current = socket;

        let hadDisconnected = false;

        // Wait until the server has authenticated us and joined our rooms.
        socket.on("ops.connected", () => {
            dispatch(setConnected(true));
            if (hadDisconnected) {
                hadDisconnected = false;
                dispatch(
                    api.util.invalidateTags([
                        "Station",
                        "Shift",
                        "TenantActivity",
                        "Rooms",
                        "OutsideOrders",
                        "Inventory",
                        "Materials",
                        "Butchery",
                        "Floor",
                        "Order",
                        "Bill",
                        "Cash",
                        "Approvals",
                        "Notifications",
                    ]),
                );
            }
        });
        socket.on("disconnect", () => {
            hadDisconnected = true;
            dispatch(setConnected(false));
        });
        socket.on("connect_error", () => {
            hadDisconnected = true;
            dispatch(setConnected(false));
        });

        socket.on("ops.inventory.changed", () => {
            dispatch(api.util.invalidateTags(["Inventory"]));
        });
        socket.on("ops.notification", (raw: OpsNotification) => {
            const key = raw.id ?? `${raw.type}:${raw.createdAt}:${raw.title}`;
            if (seenRef.current.has(key)) return;
            seenRef.current.add(key);
            if (seenRef.current.size > 200) {
                seenRef.current = new Set([...seenRef.current].slice(-100));
            }

            invalidateForType(dispatch, raw.type);

            const current = staffRef.current;
            if (
                !current ||
                !isNotificationVisibleForRole(raw.type, current.role)
            ) {
                return;
            }

            dispatch(pushNotification({ ...raw, readAt: raw.readAt ?? null }));

            const localized = localizeOpsNotification(raw);
            if (raw.type === "customer.arrived") {
                toast.success(localized.title, localized.body ?? undefined);
            } else if (
                raw.severity === "URGENT" ||
                raw.severity === "ATTENTION"
            ) {
                toast.info(localized.title, localized.body ?? undefined);
            }
        });

        return () => {
            socket.removeAllListeners();
            socket.disconnect();
            socketRef.current = null;
            dispatch(setConnected(false));
        };
        // staffKey is stable; full staff object is read via staffRef for handlers.
    }, [accessToken, dispatch, staffKey]);
}
