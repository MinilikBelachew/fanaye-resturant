"use client";

import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useAppSelector } from "@/context/hooks";
import {
    type ButcheryMenuItem,
    useApproveTakeawayMeatSaleMutation,
    useCreateButcheryKitchenOrderMutation,
    useCreateTakeawayMeatSaleMutation,
    useGetButcherySettingsQuery,
    useIssueTableMeatTicketMutation,
    useListButcheryKitchenOrdersQuery,
    useListButcheryMenuItemsQuery,
    useListTableMeatJobsQuery,
    useListTakeawayMeatSalesQuery,
    useMarkTableMeatCantFulfillMutation,
    useMarkTableMeatReadyMutation,
    useMarkTableMeatTicketPrintedMutation,
    useRejectTakeawayMeatSaleMutation,
} from "@/context/services/butcheryApi";
import type { ButcherTicketPreviewItem } from "@/domains/butchery/ui/ButcherTicketPreview";
import { usePollingOptions } from "@/domains/notifications/application/useRealtimePollMs";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { toast } from "@/lib/toast";
import type {
    ButcheryCartLine,
    ButcheryChannel,
    ButcheryTab,
    TransferCaptureValue,
} from "./butcheryBoardTypes";

export function useButcheryBoard() {
    const tExtra = useTranslations("butcheryExtra");
    const t = useTranslations("butchery");
    const staff = useAppSelector(selectCurrentStaff);
    const panelRef = useRef<HTMLFormElement | null>(null);
    const takeawaySubmitLock = useRef(false);
    const kitchenSubmitLock = useRef(false);
    const approveLock = useRef(false);
    const meatActionLock = useRef(false);

    const { data: settings, isLoading: loadingSettings } =
        useGetButcherySettingsQuery();
    const enabled = settings?.butcheryEnabled ?? false;
    const canSell = settings?.canSell !== false;
    const isApproveOnly = settings?.isApproveOnly === true;

    const [activeTab, setActiveTab] = useState<ButcheryTab>("tables");

    useEffect(() => {
        if (!canSell && activeTab === "kitchen") {
            setActiveTab("tables");
        }
    }, [canSell, activeTab]);

    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("ALL");
    const [carts, setCarts] = useState<
        Record<ButcheryChannel, ButcheryCartLine[]>
    >({ kitchen: [], takeaway: [] });
    const channel: ButcheryChannel =
        activeTab === "takeaway" ? "takeaway" : "kitchen";
    const cart = carts[channel];
    const [paymentMethod, setPaymentMethod] = useState<"CASH" | "TRANSFER">(
        "CASH",
    );
    const [transferCapture, setTransferCapture] =
        useState<TransferCaptureValue>({
            bankProvider: "cbe",
            referenceNumber: "",
            receiptImageUrl: "",
        });
    const [kitchenPage, setKitchenPage] = useState(1);
    const [recentOpen, setRecentOpen] = useState(false);
    const [ticketModalOpen, setTicketModalOpen] = useState(false);
    const [ticketModalTickets, setTicketModalTickets] = useState<
        ButcherTicketPreviewItem[]
    >([]);

    const { data: menuRes } = useListButcheryMenuItemsQuery(undefined, {
        skip: !enabled,
    });
    const menuItems = useMemo(() => menuRes?.data ?? [], [menuRes?.data]);

    const polling = usePollingOptions("live");
    const { data: meatJobsRes, isLoading: loadingMeatJobs } =
        useListTableMeatJobsQuery(undefined, { skip: !enabled, ...polling });
    const meatJobs = useMemo(
        () => meatJobsRes?.data ?? [],
        [meatJobsRes?.data],
    );

    const { data: takeawayRes, isLoading: loadingTakeaway } =
        useListTakeawayMeatSalesQuery(undefined, {
            skip: !enabled,
            ...polling,
        });
    const takeawaySales = useMemo(
        () => takeawayRes?.data ?? [],
        [takeawayRes?.data],
    );

    const { currentData: kitchenRes, isFetching: fetchingKitchen } =
        useListButcheryKitchenOrdersQuery(
            { page: kitchenPage, limit: 10 },
            { skip: !enabled, ...polling },
        );
    const loadingKitchen = fetchingKitchen && !kitchenRes;
    const totalKitchenPages = kitchenRes?.meta?.totalPages;
    useEffect(() => {
        if (totalKitchenPages && kitchenPage > totalKitchenPages) {
            setKitchenPage(totalKitchenPages);
        }
    }, [kitchenPage, totalKitchenPages]);
    const kitchenOrders = useMemo(
        () => kitchenRes?.data ?? [],
        [kitchenRes?.data],
    );

    const [createTakeaway, { isLoading: creatingTakeaway }] =
        useCreateTakeawayMeatSaleMutation();
    const [approveSale, { isLoading: approving }] =
        useApproveTakeawayMeatSaleMutation();
    const [rejectSale, { isLoading: rejecting }] =
        useRejectTakeawayMeatSaleMutation();
    const [createKitchenOrder, { isLoading: creatingKitchen }] =
        useCreateButcheryKitchenOrderMutation();
    const [markMeatReady, { isLoading: markingReady }] =
        useMarkTableMeatReadyMutation();
    const [issueMeatTicket, { isLoading: issuingTicket }] =
        useIssueTableMeatTicketMutation();
    const [markTicketPrinted] = useMarkTableMeatTicketPrintedMutation();
    const [markMeatCant, { isLoading: markingCant }] =
        useMarkTableMeatCantFulfillMutation();

    const categories = useMemo(() => {
        const set = new Set<string>();
        for (const item of menuItems) {
            if (item.categoryName) set.add(item.categoryName);
        }
        return Array.from(set).sort();
    }, [menuItems]);

    const filteredMenuItems = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        return menuItems.filter(item => {
            if (
                selectedCategory !== "ALL" &&
                item.categoryName !== selectedCategory
            ) {
                return false;
            }
            if (q && !item.name.toLowerCase().includes(q)) return false;
            return true;
        });
    }, [menuItems, selectedCategory, searchQuery]);

    const busy = creatingKitchen || creatingTakeaway;
    const portions = cart.reduce((sum, line) => sum + line.quantity, 0);
    const total =
        cart.reduce(
            (sum, line) =>
                sum + Math.round(line.item.price * 100) * line.quantity,
            0,
        ) / 100;

    function changeCart(
        update: (current: ButcheryCartLine[]) => ButcheryCartLine[],
    ) {
        setCarts(prev => ({ ...prev, [channel]: update(prev[channel]) }));
    }

    function toggleItem(item: ButcheryMenuItem) {
        changeCart(current =>
            current.some(line => line.item.id === item.id)
                ? current.filter(line => line.item.id !== item.id)
                : [...current, { item, quantity: 1, note: "" }],
        );
    }

    function changeLine(
        id: string,
        update: (line: ButcheryCartLine) => ButcheryCartLine,
    ) {
        changeCart(current =>
            current.map(line => (line.item.id === id ? update(line) : line)),
        );
    }

    function orderItems() {
        return cart.map(({ item, quantity, note }) => ({
            menuItemId: item.id,
            quantity,
            note: note.trim() || undefined,
        }));
    }

    function openTicketPreview(tickets: ButcherTicketPreviewItem[]) {
        if (tickets.length === 0) return;
        setTicketModalTickets(tickets);
        setTicketModalOpen(true);
    }

    function openOrIssueTicket(params: {
        orderItemId: string;
        ticketNumber?: number | null;
        ticketIssuedAt?: string | null;
    }) {
        if (params.ticketNumber != null && params.ticketIssuedAt) {
            openTicketPreview([
                {
                    orderItemId: params.orderItemId,
                    ticketNumber: params.ticketNumber,
                    issuedAt: params.ticketIssuedAt,
                },
            ]);
            return;
        }
        if (meatActionLock.current || issuingTicket) return;
        meatActionLock.current = true;
        void issueMeatTicket(params.orderItemId)
            .unwrap()
            .then(res => {
                openTicketPreview([
                    {
                        orderItemId: params.orderItemId,
                        ticketNumber: res.data.ticketNumber,
                        issuedAt: res.data.issuedAt,
                    },
                ]);
            })
            .catch(err => toast.fromUnknown(err, t("couldNotOpenTicket")))
            .finally(() => {
                meatActionLock.current = false;
            });
    }

    function handleMarkMeatReady(orderItemId: string) {
        if (meatActionLock.current || markingReady || markingCant) return;
        meatActionLock.current = true;
        void markMeatReady(orderItemId)
            .unwrap()
            .then(() => toast.success(t("meatReadyToast")))
            .catch(err => toast.fromUnknown(err, t("couldNotMarkReady")))
            .finally(() => {
                meatActionLock.current = false;
            });
    }

    function handleMarkMeatCantFulfill(orderItemId: string) {
        if (meatActionLock.current || markingReady || markingCant) return;
        const reason = window.prompt(
            t("cantReasonPrompt"),
            t("cantReasonDefault"),
        );
        if (reason === null) return;
        meatActionLock.current = true;
        void markMeatCant({
            orderItemId,
            reason: reason.trim() || undefined,
        })
            .unwrap()
            .then(() => toast.success(t("markedUnavailable")))
            .catch(err => toast.fromUnknown(err, t("couldNotUpdate")))
            .finally(() => {
                meatActionLock.current = false;
            });
    }

    async function handleCreateTakeaway(e: React.FormEvent) {
        e.preventDefault();
        if (takeawaySubmitLock.current || creatingTakeaway) return;
        if (!cart.length) {
            toast.error(t("selectMeat"));
            return;
        }
        takeawaySubmitLock.current = true;
        try {
            const res = await createTakeaway({
                items: orderItems(),
                paymentMethod,
                transferChannel:
                    paymentMethod === "TRANSFER"
                        ? transferCapture.bankProvider
                        : undefined,
                transferReference:
                    paymentMethod === "TRANSFER"
                        ? transferCapture.referenceNumber.trim() || undefined
                        : undefined,
                receiptImageUrl:
                    paymentMethod === "TRANSFER"
                        ? transferCapture.receiptImageUrl.trim() || undefined
                        : undefined,
            }).unwrap();
            toast.success(
                tExtra("takeawayRecordedTitle", {
                    saleNumber: res.data.saleNumber,
                }),
                tExtra("takeawayRecordedDesc"),
            );
            changeCart(() => []);
            setTransferCapture({
                bankProvider: transferCapture.bankProvider || "cbe",
                referenceNumber: "",
                receiptImageUrl: "",
            });
        } catch (err) {
            toast.fromUnknown(err, t("failedTakeaway"));
        } finally {
            takeawaySubmitLock.current = false;
        }
    }

    async function handleCreateKitchenOrder(e: React.FormEvent) {
        e.preventDefault();
        if (kitchenSubmitLock.current || creatingKitchen) return;
        if (!cart.length) {
            toast.error(t("selectMeat"));
            return;
        }
        kitchenSubmitLock.current = true;
        try {
            const res = await createKitchenOrder({
                items: orderItems(),
            }).unwrap();
            const tickets = (res.data.tickets ?? []).map(tk => ({
                orderItemId: tk.orderItemId,
                ticketNumber: tk.ticketNumber,
                issuedAt: tk.issuedAt,
            }));
            setKitchenPage(1);
            openTicketPreview(tickets);
            const ticketLabel =
                tickets.length > 0
                    ? `${t("ticket")} ${tickets.map(tk => tk.ticketNumber).join(", ")}`
                    : res.data.itemName;
            toast.success(
                t("sentToStation", { station: res.data.stationName }),
                t("ticketGiveSlip", { tickets: ticketLabel }),
            );
            changeCart(() => []);
        } catch (err) {
            toast.fromUnknown(err, t("failedKitchen"));
        } finally {
            kitchenSubmitLock.current = false;
        }
    }

    function handleTicketsPrinted(orderItemIds: string[]) {
        for (const id of orderItemIds) {
            void markTicketPrinted(id);
        }
    }

    async function handleApprove(id: string) {
        if (approveLock.current || approving) return;
        approveLock.current = true;
        try {
            await approveSale(id).unwrap();
            toast.success(tExtra("saleApprovedToast"));
        } catch (err) {
            toast.fromUnknown(err, tExtra("approveSaleError"));
        } finally {
            approveLock.current = false;
        }
    }

    async function handleReject(id: string) {
        if (approveLock.current || rejecting) return;
        approveLock.current = true;
        try {
            await rejectSale({
                id,
                reason: tExtra("rejectedReasonDefault"),
            }).unwrap();
            toast.success(tExtra("saleRejectedToast"));
        } catch (err) {
            toast.fromUnknown(err, tExtra("rejectSaleError"));
        } finally {
            approveLock.current = false;
        }
    }

    return {
        t,
        staff,
        panelRef,
        loadingSettings,
        enabled,
        canSell,
        isApproveOnly,
        activeTab,
        setActiveTab,
        searchQuery,
        setSearchQuery,
        selectedCategory,
        setSelectedCategory,
        channel,
        cart,
        paymentMethod,
        setPaymentMethod,
        transferCapture,
        setTransferCapture,
        kitchenPage,
        setKitchenPage,
        recentOpen,
        setRecentOpen,
        ticketModalOpen,
        setTicketModalOpen,
        ticketModalTickets,
        categories,
        filteredMenuItems,
        meatJobs,
        loadingMeatJobs,
        takeawaySales,
        loadingTakeaway,
        kitchenOrders,
        kitchenTotalCount: kitchenRes?.meta?.total ?? kitchenOrders.length,
        kitchenCurrentPage: kitchenRes?.meta?.page ?? kitchenPage,
        kitchenTotalPages: kitchenRes?.meta?.totalPages ?? 1,
        loadingKitchen,
        busy,
        creatingTakeaway,
        creatingKitchen,
        approving,
        rejecting,
        markingReady,
        issuingTicket,
        markingCant,
        portions,
        total,
        changeCart,
        toggleItem,
        changeLine,
        openOrIssueTicket,
        handleMarkMeatReady,
        handleMarkMeatCantFulfill,
        handleCreateTakeaway,
        handleCreateKitchenOrder,
        handleTicketsPrinted,
        handleApprove,
        handleReject,
    };
}
