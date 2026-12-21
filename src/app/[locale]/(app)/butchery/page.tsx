"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    Beef,
    CheckCircle2,
    Eye,
    Clock,
    Flame,
    HandCoins,
    Plus,
    Printer,
    Scale,
    Search,
    ShoppingBag,
    Split,
    Ticket,
    Trash2,
    XCircle,
} from "lucide-react";
import { useTranslations } from "next-intl";
import DashboardFrame from "@/components/custom/organisms/DashboardFrame";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    type ButcheryMenuItem,
    useApproveTakeawayMeatSaleMutation,
    useCreateButcheryKitchenOrderMutation,
    useCreateTakeawayMeatSaleMutation,
    useGetButcherySettingsQuery,
    useListButcheryKitchenOrdersQuery,
    useListButcheryMenuItemsQuery,
    useIssueTableMeatTicketMutation,
    useListTableMeatJobsQuery,
    useListTakeawayMeatSalesQuery,
    useMarkTableMeatCantFulfillMutation,
    useMarkTableMeatReadyMutation,
    useMarkTableMeatTicketPrintedMutation,
    useRejectTakeawayMeatSaleMutation,
} from "@/context/services/butcheryApi";
import {
    filePublicUrl,
    IMAGE_KEY_TO_URL,
    imageForDish,
} from "@/domains/catalog/application/menuImages";
import { useAppSelector } from "@/context/hooks";
import { selectCurrentStaff } from "@/domains/ordering/application/selectors";
import { ButcheryCashHandoverPanel } from "@/domains/butchery/ui/ButcheryCashHandoverPanel";
import ButcherTicketPreview, {
    type ButcherTicketPreviewItem,
} from "@/domains/butchery/ui/ButcherTicketPreview";
import { formatMeatWaitLabel } from "@/domains/butchery/ui/printButcherTicket";
import BankTransferCapture from "@/domains/payments/ui/BankTransferCapture";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

const QUICK_WEIGHTS = [
    { label: "¼ kg", value: "0.25" },
    { label: "½ kg", value: "0.5" },
    { label: "1 kg", value: "1" },
    { label: "1.5 kg", value: "1.5" },
    { label: "2 kg", value: "2" },
];

function resolveItemImage(item: ButcheryMenuItem): string | undefined {
    return (
        filePublicUrl(item.imagePath) ||
        (item.imageKey ? IMAGE_KEY_TO_URL[item.imageKey] : undefined) ||
        imageForDish(item.name)
    );
}

export default function ButcheryPage() {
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

    const [activeTab, setActiveTab] = useState<
        "tables" | "takeaway" | "kitchen" | "cash"
    >("tables");

    useEffect(() => {
        if (!canSell && activeTab === "kitchen") {
            setActiveTab("tables");
        }
    }, [canSell, activeTab]);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState("ALL");
    const [selectedMenuItemId, setSelectedMenuItemId] = useState("");
    const [weightKg, setWeightKg] = useState("1");
    const [splitRows, setSplitRows] = useState<
        Array<{ id: string; prepStyle: string; weightKg: string }>
    >([{ id: "row-1", prepStyle: "Tibs", weightKg: "1" }]);
    const [paymentMethod, setPaymentMethod] = useState<"CASH" | "TRANSFER">(
        "CASH",
    );
    const [transferCapture, setTransferCapture] = useState({
        bankProvider: "cbe",
        referenceNumber: "",
        receiptImageUrl: "",
    });
    const [note, setNote] = useState("");
    const [kitchenPage, setKitchenPage] = useState(1);
    const [recentOpen, setRecentOpen] = useState(false);
    const [ticketModalOpen, setTicketModalOpen] = useState(false);
    const [ticketModalTickets, setTicketModalTickets] = useState<
        ButcherTicketPreviewItem[]
    >([]);

    const prepStyles = useMemo(
        () =>
            settings?.prepStyles && settings.prepStyles.length > 0
                ? settings.prepStyles
                : ["Tibs", "Gashlight", "Derek Tibs", "Kurt", "Kitfo"],
        [settings?.prepStyles],
    );

    const { data: menuRes } = useListButcheryMenuItemsQuery(undefined, {
        skip: !enabled,
    });
    const menuItems = useMemo(() => menuRes?.data ?? [], [menuRes?.data]);

    const { data: meatJobsRes, isLoading: loadingMeatJobs } =
        useListTableMeatJobsQuery(undefined, {
            skip: !enabled,
            pollingInterval: 8000,
        });
    const meatJobs = useMemo(
        () => meatJobsRes?.data ?? [],
        [meatJobsRes?.data],
    );

    const { data: takeawayRes, isLoading: loadingTakeaway } =
        useListTakeawayMeatSalesQuery(undefined, {
            skip: !enabled,
            pollingInterval: 10000,
        });
    const takeawaySales = useMemo(
        () => takeawayRes?.data ?? [],
        [takeawayRes?.data],
    );

    const { currentData: kitchenRes, isFetching: fetchingKitchen } =
        useListButcheryKitchenOrdersQuery(
            { page: kitchenPage, limit: 10 },
            {
                skip: !enabled,
                pollingInterval: 10000,
            },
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
    const _butcherTicketsEnabled =
        meatJobsRes?.butcherTicketsEnabled ??
        settings?.butcherTicketsEnabled ??
        false;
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

    const selectedItem = useMemo(
        () => menuItems.find(i => i.id === selectedMenuItemId) ?? null,
        [menuItems, selectedMenuItemId],
    );

    const parsedWeight = Number(weightKg) || 0;
    const lineTotal = selectedItem
        ? Math.round(selectedItem.price * parsedWeight * 100) / 100
        : 0;

    const splitSumKg = useMemo(
        () =>
            Math.round(
                splitRows.reduce(
                    (sum, r) => sum + (Number(r.weightKg) || 0),
                    0,
                ) * 1000,
            ) / 1000,
        [splitRows],
    );

    const remainingKg = useMemo(() => {
        const rem = parsedWeight - splitSumKg;
        return Math.round(rem * 1000) / 1000;
    }, [parsedWeight, splitSumKg]);

    const splitExceedsTotal = splitSumKg > parsedWeight + 0.001;

    function handleSelectMenuItem(id: string) {
        setSelectedMenuItemId(id);
        if (typeof window !== "undefined" && window.innerWidth < 1024) {
            setTimeout(() => {
                panelRef.current?.scrollIntoView({
                    behavior: "smooth",
                    block: "nearest",
                });
            }, 60);
        }
    }

    function handleTotalWeightChange(nextVal: string) {
        setWeightKg(nextVal);
        if (splitRows.length === 1) {
            setSplitRows(prev => [{ ...prev[0], weightKg: nextVal }]);
        }
    }

    function handleAddSplitRow() {
        const defaultStyle =
            prepStyles.find(s => !splitRows.some(r => r.prepStyle === s)) ??
            prepStyles[0] ??
            "Tibs";
        const suggestWeight = remainingKg > 0 ? String(remainingKg) : "0.5";
        setSplitRows(prev => [
            ...prev,
            {
                id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
                prepStyle: defaultStyle,
                weightKg: suggestWeight,
            },
        ]);
    }

    async function handleCreateTakeaway(e: React.FormEvent) {
        e.preventDefault();
        if (takeawaySubmitLock.current || creatingTakeaway) return;
        if (!selectedMenuItemId) {
            toast.error("Select a meat item from the menu.");
            return;
        }
        if (parsedWeight <= 0) {
            toast.error("Enter a valid weight in kg.");
            return;
        }
        takeawaySubmitLock.current = true;
        try {
            const res = await createTakeaway({
                menuItemId: selectedMenuItemId,
                weightKg: parsedWeight,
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
                note: note.trim() || undefined,
            }).unwrap();
            toast.success(
                `Takeaway ${res.data.saleNumber} recorded`,
                "Waiting for 2nd butcher / manager approval.",
            );
            setWeightKg("1");
            setTransferCapture({
                bankProvider: transferCapture.bankProvider || "cbe",
                referenceNumber: "",
                receiptImageUrl: "",
            });
            setNote("");
        } catch (err) {
            toast.fromUnknown(err, t("failedTakeaway"));
        } finally {
            takeawaySubmitLock.current = false;
        }
    }

    async function handleCreateKitchenOrder(e: React.FormEvent) {
        e.preventDefault();
        if (kitchenSubmitLock.current || creatingKitchen) return;
        if (!selectedMenuItemId) {
            toast.error(t("selectMeat"));
            return;
        }
        if (parsedWeight <= 0) {
            toast.error(t("enterWeight"));
            return;
        }
        if (splitExceedsTotal) {
            toast.error(
                t("splitExceeds", { sum: splitSumKg, total: parsedWeight }),
            );
            return;
        }

        const validRows = splitRows
            .map(r => ({
                prepStyle: r.prepStyle,
                weightKg: Number(r.weightKg) || 0,
            }))
            .filter(r => r.weightKg > 0);

        if (validRows.length === 0) {
            toast.error(t("enterStyleWeight"));
            return;
        }

        kitchenSubmitLock.current = true;
        try {
            const res = await createKitchenOrder({
                items: validRows.map(r => ({
                    menuItemId: selectedMenuItemId,
                    weightKg: r.weightKg,
                    prepStyle: r.prepStyle || undefined,
                    note: note.trim() || undefined,
                })),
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
            setWeightKg("1");
            setSplitRows([
                {
                    id: `row-${Date.now()}`,
                    prepStyle: prepStyles[0] || "Tibs",
                    weightKg: "1",
                },
            ]);
            setNote("");
        } catch (err) {
            toast.fromUnknown(err, t("failedKitchen"));
        } finally {
            kitchenSubmitLock.current = false;
        }
    }

    function openTicketPreview(tickets: ButcherTicketPreviewItem[]) {
        if (tickets.length === 0) return;
        setTicketModalTickets(tickets);
        setTicketModalOpen(true);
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
            toast.success("Takeaway meat sale approved.");
        } catch (err) {
            toast.fromUnknown(err, "Could not approve sale.");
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
                reason: "Rejected by 2nd butcher",
            }).unwrap();
            toast.success("Takeaway meat sale rejected.");
        } catch (err) {
            toast.fromUnknown(err, "Could not reject sale.");
        } finally {
            approveLock.current = false;
        }
    }

    return (
        <DashboardFrame>
            {loadingSettings ? (
                <div className="flex items-center justify-center py-16 text-xs text-muted-foreground">
                    <RestorchSpinner className="mr-2 size-4" />
                    {t("loadingWorkspace")}
                </div>
            ) : !enabled ? (
                <div className="mt-6 rounded-2xl border border-dashed border-border p-8 text-center">
                    <Beef className="mx-auto size-8 text-muted-foreground/60 mb-2" />
                    <h3 className="text-sm font-semibold text-foreground">
                        {t("disabledTitle")}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                        {t("disabledBody")}
                    </p>
                </div>
            ) : (
                <div className="space-y-4 pb-8">
                    {isApproveOnly ? (
                        <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-[12px] text-amber-800 dark:text-amber-200">
                            {t("approveOnlyBanner")}
                        </div>
                    ) : null}

                    {meatJobs.length > 0 && activeTab !== "tables" ? (
                        <button
                            type="button"
                            onClick={() => setActiveTab("tables")}
                            className="w-full rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-left text-xs font-semibold text-rose-800 dark:text-rose-200 hover:bg-rose-500/15 transition"
                        >
                            {t("tablesQueueBanner", {
                                count: meatJobs.length,
                            })}
                        </button>
                    ) : null}

                    {/* Top Mode Switcher + Search Bar */}
                    <div className="rounded-2xl border border-hairline bg-card p-2.5 sm:p-3 shadow-subtle flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                        <div
                            className={cn(
                                "grid sm:inline-flex rounded-xl bg-muted/60 p-1 gap-1 w-full sm:w-auto",
                                canSell ? "grid-cols-4" : "grid-cols-3",
                            )}
                        >
                            <button
                                type="button"
                                onClick={() => setActiveTab("tables")}
                                className={cn(
                                    "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                                    activeTab === "tables"
                                        ? "bg-foreground text-background shadow-sm"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <Beef className="size-3.5 shrink-0" />
                                <span className="truncate">
                                    {t("tabTables")}
                                    {meatJobs.length > 0
                                        ? ` (${meatJobs.length})`
                                        : ""}
                                </span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveTab("takeaway")}
                                className={cn(
                                    "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                                    activeTab === "takeaway"
                                        ? "bg-foreground text-background shadow-sm"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <ShoppingBag className="size-3.5 shrink-0" />
                                <span className="truncate">
                                    {canSell
                                        ? t("tabTakeaway")
                                        : t("tabApprovals")}
                                </span>
                            </button>
                            {canSell ? (
                                <button
                                    type="button"
                                    onClick={() => setActiveTab("kitchen")}
                                    className={cn(
                                        "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                                        activeTab === "kitchen"
                                            ? "bg-foreground text-background shadow-sm"
                                            : "text-muted-foreground hover:text-foreground",
                                    )}
                                >
                                    <Flame className="size-3.5 shrink-0" />
                                    <span className="truncate">
                                        {t("tabGuest")}
                                    </span>
                                </button>
                            ) : null}
                            <button
                                type="button"
                                onClick={() => setActiveTab("cash")}
                                className={cn(
                                    "inline-flex items-center justify-center gap-1.5 rounded-lg px-3 sm:px-4 py-2 text-xs font-semibold transition",
                                    activeTab === "cash"
                                        ? "bg-foreground text-background shadow-sm"
                                        : "text-muted-foreground hover:text-foreground",
                                )}
                            >
                                <HandCoins className="size-3.5 shrink-0" />
                                <span className="truncate">{t("tabCash")}</span>
                            </button>
                        </div>

                        {activeTab !== "cash" &&
                        activeTab !== "tables" &&
                        canSell ? (
                            <div className="relative w-full sm:w-64">
                                <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                                <Input
                                    value={searchQuery}
                                    onChange={e =>
                                        setSearchQuery(e.target.value)
                                    }
                                    placeholder={t("searchPlaceholder")}
                                    className="h-9 pl-8 text-xs"
                                />
                            </div>
                        ) : null}
                    </div>

                    {activeTab === "cash" ? (
                        <ButcheryCashHandoverPanel />
                    ) : activeTab === "tables" ? (
                        <div className="rounded-2xl border border-hairline bg-card p-3 sm:p-4 shadow-subtle space-y-3">
                            <h3 className="text-sm font-bold text-foreground">
                                {t("meatForTables")}
                            </h3>
                            {loadingMeatJobs ? (
                                <div className="py-8 text-center text-xs text-muted-foreground">
                                    {t("loadingMeatJobs")}
                                </div>
                            ) : meatJobs.length === 0 ? (
                                <div className="py-10 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                                    {t("noTableMeat")}
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    {meatJobs.map(job => (
                                        <div
                                            key={job.orderItemId}
                                            className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-3 flex flex-wrap items-center justify-between gap-3"
                                        >
                                            <div className="min-w-0 space-y-0.5">
                                                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                                                    {job.ticketNumber !=
                                                    null ? (
                                                        <span className="inline-flex items-center gap-1 rounded-md bg-foreground px-2 py-0.5 text-[12px] font-bold text-background">
                                                            <Ticket className="size-3.5" />
                                                            {job.ticketNumber}
                                                        </span>
                                                    ) : null}
                                                    <span>
                                                        {job.tableDisplayName}
                                                    </span>
                                                    <span>·</span>
                                                    <span>
                                                        {job.quantity}×{" "}
                                                        {job.itemName}
                                                    </span>
                                                </div>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {t("waiter")}:{" "}
                                                    {job.waiterName}
                                                    {job.specialInstruction
                                                        ? ` · ${job.specialInstruction}`
                                                        : ""}
                                                    {` · → ${job.stationName}`}
                                                    {` · ${formatMeatWaitLabel(job.confirmedAt)}`}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={
                                                        issuingTicket ||
                                                        markingReady ||
                                                        markingCant
                                                    }
                                                    onClick={() => {
                                                        if (
                                                            job.ticketNumber !=
                                                                null &&
                                                            job.ticketIssuedAt
                                                        ) {
                                                            openTicketPreview([
                                                                {
                                                                    orderItemId:
                                                                        job.orderItemId,
                                                                    ticketNumber:
                                                                        job.ticketNumber,
                                                                    issuedAt:
                                                                        job.ticketIssuedAt,
                                                                },
                                                            ]);
                                                            return;
                                                        }
                                                        if (
                                                            meatActionLock.current ||
                                                            issuingTicket
                                                        )
                                                            return;
                                                        meatActionLock.current = true;
                                                        void issueMeatTicket(
                                                            job.orderItemId,
                                                        )
                                                            .unwrap()
                                                            .then(res => {
                                                                openTicketPreview(
                                                                    [
                                                                        {
                                                                            orderItemId:
                                                                                job.orderItemId,
                                                                            ticketNumber:
                                                                                res
                                                                                    .data
                                                                                    .ticketNumber,
                                                                            issuedAt:
                                                                                res
                                                                                    .data
                                                                                    .issuedAt,
                                                                        },
                                                                    ],
                                                                );
                                                            })
                                                            .catch(err =>
                                                                toast.fromUnknown(
                                                                    err,
                                                                    t(
                                                                        "couldNotOpenTicket",
                                                                    ),
                                                                ),
                                                            )
                                                            .finally(() => {
                                                                meatActionLock.current = false;
                                                            });
                                                    }}
                                                    className="h-8 text-xs gap-1"
                                                >
                                                    <Printer className="size-3.5" />
                                                    {job.ticketNumber != null
                                                        ? t("reprint")
                                                        : t("ticket")}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    disabled={
                                                        markingReady ||
                                                        markingCant
                                                    }
                                                    onClick={() => {
                                                        if (
                                                            meatActionLock.current ||
                                                            markingReady ||
                                                            markingCant
                                                        )
                                                            return;
                                                        meatActionLock.current = true;
                                                        void markMeatReady(
                                                            job.orderItemId,
                                                        )
                                                            .unwrap()
                                                            .then(() =>
                                                                toast.success(
                                                                    t(
                                                                        "meatReadyToast",
                                                                    ),
                                                                ),
                                                            )
                                                            .catch(err =>
                                                                toast.fromUnknown(
                                                                    err,
                                                                    t(
                                                                        "couldNotMarkReady",
                                                                    ),
                                                                ),
                                                            )
                                                            .finally(() => {
                                                                meatActionLock.current = false;
                                                            });
                                                    }}
                                                    className="h-8 text-xs gap-1"
                                                >
                                                    <CheckCircle2 className="size-3.5" />
                                                    {t("meatReady")}
                                                </Button>
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={
                                                        markingReady ||
                                                        markingCant
                                                    }
                                                    onClick={() => {
                                                        if (
                                                            meatActionLock.current ||
                                                            markingReady ||
                                                            markingCant
                                                        )
                                                            return;
                                                        const reason =
                                                            window.prompt(
                                                                t(
                                                                    "cantReasonPrompt",
                                                                ),
                                                                t(
                                                                    "cantReasonDefault",
                                                                ),
                                                            );
                                                        if (reason === null)
                                                            return;
                                                        meatActionLock.current = true;
                                                        void markMeatCant({
                                                            orderItemId:
                                                                job.orderItemId,
                                                            reason:
                                                                reason.trim() ||
                                                                undefined,
                                                        })
                                                            .unwrap()
                                                            .then(() =>
                                                                toast.success(
                                                                    t(
                                                                        "markedUnavailable",
                                                                    ),
                                                                ),
                                                            )
                                                            .catch(err =>
                                                                toast.fromUnknown(
                                                                    err,
                                                                    t(
                                                                        "couldNotUpdate",
                                                                    ),
                                                                ),
                                                            )
                                                            .finally(() => {
                                                                meatActionLock.current = false;
                                                            });
                                                    }}
                                                    className="h-8 text-xs gap-1 text-rose-600 border-rose-500/30"
                                                >
                                                    <XCircle className="size-3.5" />
                                                    {t("cantFulfill")}
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    ) : (
                        <>
                            {/* Category Filter Pills — sellers only */}
                            {canSell && categories.length > 0 && (
                                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setSelectedCategory("ALL")
                                        }
                                        className={cn(
                                            "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border transition",
                                            selectedCategory === "ALL"
                                                ? "border-foreground bg-foreground text-background"
                                                : "border-border bg-card text-muted-foreground hover:text-foreground",
                                        )}
                                    >
                                        {t("allCategories")}
                                    </button>
                                    {categories.map(cat => (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() =>
                                                setSelectedCategory(cat)
                                            }
                                            className={cn(
                                                "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold border transition",
                                                selectedCategory === cat
                                                    ? "border-foreground bg-foreground text-background"
                                                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                                            )}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Responsive Grid: Mobile stacks Menu -> Weigh Panel -> History; Tablet/Desktop puts Menu+History left (7 cols) & Weigh Panel right (5 cols) */}
                            <div
                                className={cn(
                                    "grid grid-cols-1 gap-4 sm:gap-5 items-start",
                                    canSell && "lg:grid-cols-12",
                                )}
                            >
                                {/* 1. Visual Menu Cards — sellers only */}
                                {canSell ? (
                                    <div className="lg:col-span-7 order-1 space-y-3">
                                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5 sm:gap-2">
                                            {filteredMenuItems.map(item => {
                                                const img =
                                                    resolveItemImage(item);
                                                const isSelected =
                                                    selectedMenuItemId ===
                                                    item.id;
                                                return (
                                                    <button
                                                        key={item.id}
                                                        type="button"
                                                        onClick={() =>
                                                            handleSelectMenuItem(
                                                                item.id,
                                                            )
                                                        }
                                                        className={cn(
                                                            "group text-left rounded-xl border bg-card overflow-hidden transition-all active:scale-[0.98]",
                                                            isSelected
                                                                ? "border-primary ring-2 ring-primary/30"
                                                                : "border-hairline hover:border-border",
                                                        )}
                                                    >
                                                        <div className="relative h-16 sm:h-20 w-full bg-muted/40 overflow-hidden flex items-center justify-center">
                                                            {img ? (
                                                                <img
                                                                    src={img}
                                                                    alt={
                                                                        item.name
                                                                    }
                                                                    className="h-full w-full object-cover"
                                                                />
                                                            ) : (
                                                                <Beef className="size-6 text-muted-foreground/40" />
                                                            )}
                                                        </div>
                                                        <div className="p-1.5 space-y-0.5">
                                                            <div className="text-[11px] font-semibold text-foreground line-clamp-1">
                                                                {item.name}
                                                            </div>
                                                            <div className="text-[10px] font-bold text-primary">
                                                                {formatEtb(
                                                                    item.price,
                                                                )}
                                                                /kg
                                                            </div>
                                                        </div>
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ) : null}

                                {/* 2. Weigh / Split / Order Panel — sellers only */}
                                {canSell ? (
                                    <form
                                        ref={panelRef}
                                        onSubmit={
                                            activeTab === "takeaway"
                                                ? handleCreateTakeaway
                                                : handleCreateKitchenOrder
                                        }
                                        className="lg:col-span-5 lg:row-span-2 order-2 lg:sticky lg:top-20 rounded-2xl border border-hairline bg-card p-3 sm:p-4 shadow-subtle space-y-3"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <Scale className="size-4 text-rose-500" />
                                                <h2 className="text-sm font-bold text-foreground">
                                                    {activeTab === "takeaway"
                                                        ? t("takeawaySale")
                                                        : t("guestToKitchen")}
                                                </h2>
                                            </div>
                                            {selectedItem && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedMenuItemId(
                                                            "",
                                                        )
                                                    }
                                                    className="text-[11px] text-muted-foreground hover:text-foreground"
                                                >
                                                    {t("clear")}
                                                </button>
                                            )}
                                        </div>

                                        {selectedItem ? (
                                            <div className="rounded-xl border border-border/60 bg-muted/20 p-3 flex items-center justify-between gap-3">
                                                <div>
                                                    <div className="text-xs font-bold text-foreground">
                                                        {selectedItem.name}
                                                    </div>
                                                    <div className="text-[11px] text-muted-foreground">
                                                        {formatEtb(
                                                            selectedItem.price,
                                                        )}{" "}
                                                        / kg
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <div className="text-[10px] uppercase tracking-wide text-muted-foreground">
                                                        {t("thisLine")}
                                                    </div>
                                                    <div className="text-xs font-bold text-foreground">
                                                        {formatEtb(lineTotal)}
                                                    </div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="rounded-xl border border-dashed border-border p-2.5 text-center text-xs text-muted-foreground">
                                                {t("tapMeatItem")}
                                            </div>
                                        )}

                                        {/* 1. Total Weight at Top */}
                                        <div className="space-y-2">
                                            <div className="flex items-center justify-between">
                                                <label className="text-xs font-medium text-foreground">
                                                    {activeTab === "kitchen"
                                                        ? t("totalOrderWeight")
                                                        : t("weightKg")}
                                                </label>
                                                {activeTab === "kitchen" &&
                                                selectedItem &&
                                                parsedWeight > 0 ? (
                                                    <span className="text-[11px] font-semibold text-foreground">
                                                        {formatEtb(lineTotal)}
                                                    </span>
                                                ) : null}
                                            </div>
                                            <div className="grid grid-cols-5 gap-1.5">
                                                {QUICK_WEIGHTS.map(w => (
                                                    <button
                                                        key={w.value}
                                                        type="button"
                                                        onClick={() =>
                                                            handleTotalWeightChange(
                                                                w.value,
                                                            )
                                                        }
                                                        className={cn(
                                                            "rounded-lg border py-2 text-[11px] font-semibold transition",
                                                            weightKg === w.value
                                                                ? "border-foreground bg-foreground text-background"
                                                                : "border-border bg-background text-foreground hover:bg-muted",
                                                        )}
                                                    >
                                                        {w.label}
                                                    </button>
                                                ))}
                                            </div>
                                            <Input
                                                type="number"
                                                step="0.05"
                                                min="0.05"
                                                value={weightKg}
                                                onChange={e =>
                                                    handleTotalWeightChange(
                                                        e.target.value,
                                                    )
                                                }
                                                className="h-9 text-xs"
                                                placeholder="e.g. 1, 2, 3"
                                            />
                                        </div>

                                        {/* 2. Direct Inline Split Rows (Inside / Kitchen) */}
                                        {activeTab === "kitchen" && (
                                            <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-2.5">
                                                <div className="flex items-center justify-between gap-2">
                                                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                                                        <Split className="size-3.5 text-rose-500" />
                                                        Split by Style
                                                    </span>
                                                    <span
                                                        className={cn(
                                                            "rounded-full px-2 py-0.5 text-[10px] font-bold",
                                                            splitExceedsTotal
                                                                ? "bg-rose-500/15 text-rose-600"
                                                                : remainingKg ===
                                                                    0
                                                                  ? "bg-emerald-500/15 text-emerald-600"
                                                                  : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                                                        )}
                                                    >
                                                        {splitExceedsTotal
                                                            ? `Over by ${Math.abs(remainingKg)} kg`
                                                            : remainingKg === 0
                                                              ? `${splitSumKg} / ${parsedWeight} kg`
                                                              : `${remainingKg} kg left`}
                                                    </span>
                                                </div>

                                                <div className="space-y-2">
                                                    {splitRows.map(row => (
                                                        <div
                                                            key={row.id}
                                                            className="flex items-center gap-2"
                                                        >
                                                            <select
                                                                value={
                                                                    row.prepStyle
                                                                }
                                                                onChange={e =>
                                                                    setSplitRows(
                                                                        prev =>
                                                                            prev.map(
                                                                                r =>
                                                                                    r.id ===
                                                                                    row.id
                                                                                        ? {
                                                                                              ...r,
                                                                                              prepStyle:
                                                                                                  e
                                                                                                      .target
                                                                                                      .value,
                                                                                          }
                                                                                        : r,
                                                                            ),
                                                                    )
                                                                }
                                                                className="h-9 flex-1 min-w-0 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
                                                            >
                                                                {prepStyles.map(
                                                                    style => (
                                                                        <option
                                                                            key={
                                                                                style
                                                                            }
                                                                            value={
                                                                                style
                                                                            }
                                                                        >
                                                                            {
                                                                                style
                                                                            }
                                                                        </option>
                                                                    ),
                                                                )}
                                                            </select>

                                                            <div className="relative w-24 shrink-0">
                                                                <Input
                                                                    type="number"
                                                                    step="0.05"
                                                                    min="0.05"
                                                                    value={
                                                                        row.weightKg
                                                                    }
                                                                    onChange={e =>
                                                                        setSplitRows(
                                                                            prev =>
                                                                                prev.map(
                                                                                    r =>
                                                                                        r.id ===
                                                                                        row.id
                                                                                            ? {
                                                                                                  ...r,
                                                                                                  weightKg:
                                                                                                      e
                                                                                                          .target
                                                                                                          .value,
                                                                                              }
                                                                                            : r,
                                                                                ),
                                                                        )
                                                                    }
                                                                    className="h-9 pr-7 text-xs"
                                                                    placeholder="kg"
                                                                />
                                                                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] text-muted-foreground">
                                                                    kg
                                                                </span>
                                                            </div>

                                                            {splitRows.length >
                                                            1 ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        setSplitRows(
                                                                            prev =>
                                                                                prev.filter(
                                                                                    r =>
                                                                                        r.id !==
                                                                                        row.id,
                                                                                ),
                                                                        )
                                                                    }
                                                                    className="p-1.5 text-muted-foreground hover:text-rose-600 shrink-0"
                                                                >
                                                                    <Trash2 className="size-3.5" />
                                                                </button>
                                                            ) : null}
                                                        </div>
                                                    ))}
                                                </div>

                                                {splitExceedsTotal ? (
                                                    <p className="text-[11px] font-medium text-rose-600">
                                                        {t("splitExceeds", {
                                                            sum: splitSumKg,
                                                            total: parsedWeight,
                                                        })}
                                                    </p>
                                                ) : null}

                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    disabled={remainingKg <= 0}
                                                    onClick={handleAddSplitRow}
                                                    className="w-full h-8 text-xs font-semibold"
                                                >
                                                    <Plus className="mr-1.5 size-3.5" />
                                                    {t("addStyleSplit")}
                                                </Button>
                                            </div>
                                        )}

                                        {/* Payment (Takeaway) */}
                                        {activeTab === "takeaway" && (
                                            <>
                                                <div className="space-y-1.5">
                                                    <label className="text-xs font-medium text-foreground">
                                                        {t("paymentMethod")}
                                                    </label>
                                                    <div className="grid grid-cols-2 gap-2">
                                                        {(
                                                            [
                                                                "CASH",
                                                                "TRANSFER",
                                                            ] as const
                                                        ).map(m => (
                                                            <button
                                                                key={m}
                                                                type="button"
                                                                onClick={() =>
                                                                    setPaymentMethod(
                                                                        m,
                                                                    )
                                                                }
                                                                className={cn(
                                                                    "h-9 rounded-lg border text-xs font-semibold transition",
                                                                    paymentMethod ===
                                                                        m
                                                                        ? "border-foreground bg-foreground text-background"
                                                                        : "border-border bg-background text-foreground",
                                                                )}
                                                            >
                                                                {m === "CASH"
                                                                    ? t(
                                                                          "payCash",
                                                                      )
                                                                    : t(
                                                                          "payTransfer",
                                                                      )}
                                                            </button>
                                                        ))}
                                                    </div>
                                                </div>

                                                {paymentMethod ===
                                                "TRANSFER" ? (
                                                    <BankTransferCapture
                                                        compact
                                                        value={transferCapture}
                                                        onChange={
                                                            setTransferCapture
                                                        }
                                                    />
                                                ) : null}
                                            </>
                                        )}

                                        <div className="space-y-1.5">
                                            <label className="text-xs font-medium text-foreground">
                                                {t("noteOptional")}
                                            </label>
                                            <Input
                                                value={note}
                                                onChange={e =>
                                                    setNote(e.target.value)
                                                }
                                                placeholder={
                                                    activeTab === "takeaway"
                                                        ? t("noteTakeawayPh")
                                                        : t("noteGuestPh")
                                                }
                                                className="h-9 text-xs"
                                            />
                                        </div>

                                        {/* Step 3: Order Total + Submit */}
                                        <div className="rounded-xl bg-muted/50 border border-border/60 px-3.5 py-2.5 flex items-center justify-between">
                                            <div className="text-xs font-medium text-muted-foreground">
                                                {activeTab === "kitchen"
                                                    ? t("orderTotalKg", {
                                                          kg: splitSumKg,
                                                      })
                                                    : t("orderTotal")}
                                            </div>
                                            <span className="text-base font-bold text-foreground">
                                                {formatEtb(
                                                    activeTab === "kitchen" &&
                                                        selectedItem
                                                        ? Math.round(
                                                              selectedItem.price *
                                                                  splitSumKg *
                                                                  100,
                                                          ) / 100
                                                        : lineTotal,
                                                )}
                                            </span>
                                        </div>

                                        <Button
                                            type="submit"
                                            disabled={
                                                creatingTakeaway ||
                                                creatingKitchen ||
                                                !selectedItem ||
                                                (activeTab === "kitchen" &&
                                                    (splitExceedsTotal ||
                                                        splitSumKg <= 0))
                                            }
                                            className="w-full h-10 text-xs font-semibold"
                                        >
                                            {creatingTakeaway || creatingKitchen
                                                ? t("submitting")
                                                : activeTab === "takeaway"
                                                  ? t("recordSale")
                                                  : t("guestToKitchen")}
                                        </Button>
                                    </form>
                                ) : null}

                                {/* 3. Live Queue / History (3rd on mobile, below menu on desktop) */}
                                <div
                                    className={cn(
                                        "order-3 rounded-2xl border border-hairline bg-card p-3 shadow-subtle space-y-2",
                                        canSell ? "lg:col-span-7" : "w-full",
                                    )}
                                >
                                    {activeTab === "takeaway" ? (
                                        <button
                                            type="button"
                                            aria-expanded={recentOpen}
                                            onClick={() =>
                                                setRecentOpen(v => !v)
                                            }
                                            className="flex w-full items-center justify-between gap-2 text-left"
                                        >
                                            <span className="text-sm font-bold text-foreground">
                                                {t("recentTakeaway", {
                                                    count: takeawaySales.length,
                                                })}
                                            </span>
                                            <span className="text-[11px] text-muted-foreground">
                                                {recentOpen
                                                    ? t("hide")
                                                    : t("show")}
                                            </span>
                                        </button>
                                    ) : (
                                        <h3 className="text-sm font-bold text-foreground">
                                            {t("recentGuest", {
                                                count:
                                                    kitchenRes?.meta?.total ??
                                                    kitchenOrders.length,
                                            })}
                                        </h3>
                                    )}
                                    {activeTab === "takeaway" &&
                                    !recentOpen ? null : activeTab ===
                                      "takeaway" ? (
                                        <>
                                            {loadingTakeaway ? (
                                                <div className="py-6 text-center text-xs text-muted-foreground">
                                                    {t("loadingSales")}
                                                </div>
                                            ) : takeawaySales.length === 0 ? (
                                                <div className="py-6 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                                                    {t("noTakeawayToday")}
                                                </div>
                                            ) : (
                                                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                                                    {takeawaySales.map(sale => {
                                                        const isOwnSale =
                                                            sale.createdByMembershipId ===
                                                            staff?.id;
                                                        return (
                                                            <div
                                                                key={sale.id}
                                                                className="rounded-xl border border-border/60 p-3 flex flex-wrap items-center justify-between gap-3"
                                                            >
                                                                <div className="space-y-0.5">
                                                                    <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                                                                        <span>
                                                                            {
                                                                                sale.saleNumber
                                                                            }
                                                                        </span>
                                                                        <span>
                                                                            ·
                                                                        </span>
                                                                        <span>
                                                                            {
                                                                                sale.weightKg
                                                                            }{" "}
                                                                            kg{" "}
                                                                            {
                                                                                sale.itemName
                                                                            }
                                                                        </span>
                                                                        <span
                                                                            className={cn(
                                                                                "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                                                                sale.status ===
                                                                                    "APPROVED"
                                                                                    ? "bg-emerald-500/10 text-emerald-600"
                                                                                    : sale.status ===
                                                                                        "REJECTED"
                                                                                      ? "bg-rose-500/10 text-rose-600"
                                                                                      : "bg-amber-500/10 text-amber-600",
                                                                            )}
                                                                        >
                                                                            {
                                                                                sale.status
                                                                            }
                                                                        </span>
                                                                    </div>
                                                                    <div className="text-[11px] text-muted-foreground">
                                                                        {formatEtb(
                                                                            sale.totalAmount,
                                                                        )}{" "}
                                                                        ·{" "}
                                                                        {
                                                                            sale.paymentMethod
                                                                        }
                                                                        {sale.paymentMethod ===
                                                                        "TRANSFER"
                                                                            ? ` · ${paymentBankLabel(sale.transferChannel)}`
                                                                            : ""}
                                                                        {sale.transferReference
                                                                            ? ` · ${sale.transferReference}`
                                                                            : ""}{" "}
                                                                        ·
                                                                        Seller:{" "}
                                                                        {
                                                                            sale.createdByName
                                                                        }
                                                                        {sale.approvedByName
                                                                            ? ` · Approved by: ${sale.approvedByName}`
                                                                            : ""}
                                                                    </div>
                                                                </div>

                                                                {sale.status ===
                                                                    "PENDING_APPROVAL" && (
                                                                    <div className="flex items-center gap-1.5">
                                                                        {isOwnSale ? (
                                                                            <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-medium">
                                                                                <Clock className="size-3" />
                                                                                Needs
                                                                                2nd
                                                                                butcher
                                                                            </span>
                                                                        ) : (
                                                                            <>
                                                                                <Button
                                                                                    type="button"
                                                                                    size="sm"
                                                                                    disabled={
                                                                                        approving ||
                                                                                        rejecting
                                                                                    }
                                                                                    onClick={() =>
                                                                                        void handleApprove(
                                                                                            sale.id,
                                                                                        )
                                                                                    }
                                                                                    className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white"
                                                                                >
                                                                                    <CheckCircle2 className="mr-1 size-3" />
                                                                                    Approve
                                                                                </Button>
                                                                                <Button
                                                                                    type="button"
                                                                                    size="sm"
                                                                                    variant="outline"
                                                                                    disabled={
                                                                                        approving ||
                                                                                        rejecting
                                                                                    }
                                                                                    onClick={() =>
                                                                                        void handleReject(
                                                                                            sale.id,
                                                                                        )
                                                                                    }
                                                                                    className="h-7 text-[11px] text-rose-600"
                                                                                >
                                                                                    <XCircle className="mr-1 size-3" />
                                                                                    Reject
                                                                                </Button>
                                                                            </>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <>
                                            {loadingKitchen ? (
                                                <div className="py-6 text-center text-xs text-muted-foreground">
                                                    {t("loading")}
                                                </div>
                                            ) : kitchenOrders.length === 0 ? (
                                                <div className="py-6 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                                                    {t("noGuestToday")}
                                                </div>
                                            ) : (
                                                <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                                                    {kitchenOrders.map(ord => (
                                                        <div
                                                            key={ord.orderId}
                                                            className="rounded-xl border border-border/60 p-3 space-y-1.5"
                                                        >
                                                            <div className="flex items-center gap-2 text-xs">
                                                                <span className="flex-1 font-semibold text-foreground">
                                                                    {ord.items.some(
                                                                        i =>
                                                                            i.ticketNumber !=
                                                                            null,
                                                                    )
                                                                        ? `${t("ticket")} ${ord.items
                                                                              .map(
                                                                                  i =>
                                                                                      i.ticketNumber,
                                                                              )
                                                                              .filter(
                                                                                  (
                                                                                      n,
                                                                                  ): n is number =>
                                                                                      n !=
                                                                                      null,
                                                                              )
                                                                              .join(
                                                                                  ", ",
                                                                              )}`
                                                                        : `#${ord.orderId
                                                                              .slice(
                                                                                  0,
                                                                                  4,
                                                                              )
                                                                              .toUpperCase()}`}{" "}
                                                                    ·{" "}
                                                                    {
                                                                        ord.createdByName
                                                                    }
                                                                </span>
                                                                <span
                                                                    className={cn(
                                                                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                                                        ord.tableSessionId
                                                                            ? "bg-emerald-500/10 text-emerald-600"
                                                                            : "bg-amber-500/10 text-amber-600",
                                                                    )}
                                                                >
                                                                    {ord.tableDisplayName
                                                                        ? t(
                                                                              "tableLabel",
                                                                              {
                                                                                  name: ord.tableDisplayName,
                                                                              },
                                                                          )
                                                                        : t(
                                                                              "unclaimed",
                                                                          )}
                                                                </span>
                                                            </div>
                                                            {ord.items.map(
                                                                item => {
                                                                    const openItem =
                                                                        () => {
                                                                            if (
                                                                                item.ticketNumber !=
                                                                                    null &&
                                                                                item.ticketIssuedAt
                                                                            ) {
                                                                                openTicketPreview(
                                                                                    [
                                                                                        {
                                                                                            orderItemId:
                                                                                                item.orderItemId,
                                                                                            ticketNumber:
                                                                                                item.ticketNumber,
                                                                                            issuedAt:
                                                                                                item.ticketIssuedAt,
                                                                                        },
                                                                                    ],
                                                                                );
                                                                                return;
                                                                            }
                                                                            if (
                                                                                meatActionLock.current ||
                                                                                issuingTicket
                                                                            )
                                                                                return;
                                                                            meatActionLock.current = true;
                                                                            void issueMeatTicket(
                                                                                item.orderItemId,
                                                                            )
                                                                                .unwrap()
                                                                                .then(
                                                                                    res => {
                                                                                        openTicketPreview(
                                                                                            [
                                                                                                {
                                                                                                    orderItemId:
                                                                                                        item.orderItemId,
                                                                                                    ticketNumber:
                                                                                                        res
                                                                                                            .data
                                                                                                            .ticketNumber,
                                                                                                    issuedAt:
                                                                                                        res
                                                                                                            .data
                                                                                                            .issuedAt,
                                                                                                },
                                                                                            ],
                                                                                        );
                                                                                    },
                                                                                )
                                                                                .catch(
                                                                                    err =>
                                                                                        toast.fromUnknown(
                                                                                            err,
                                                                                            t(
                                                                                                "couldNotOpenTicket",
                                                                                            ),
                                                                                        ),
                                                                                )
                                                                                .finally(
                                                                                    () => {
                                                                                        meatActionLock.current = false;
                                                                                    },
                                                                                );
                                                                        };
                                                                    return (
                                                                        <div
                                                                            key={
                                                                                item.orderItemId
                                                                            }
                                                                            className="flex items-center gap-2 text-xs bg-muted/30 rounded-lg px-2.5 py-1.5"
                                                                        >
                                                                            <div className="min-w-0 flex-1 space-y-0.5">
                                                                                <div className="flex flex-wrap items-center gap-1.5">
                                                                                    {item.ticketNumber !=
                                                                                    null ? (
                                                                                        <span className="inline-flex items-center gap-1 rounded-md bg-foreground px-1.5 py-0.5 text-[10px] font-bold text-background">
                                                                                            <Ticket className="size-3" />
                                                                                            {
                                                                                                item.ticketNumber
                                                                                            }
                                                                                        </span>
                                                                                    ) : null}
                                                                                    <span className="font-medium text-foreground">
                                                                                        {
                                                                                            item.itemName
                                                                                        }
                                                                                        {item.specialInstruction
                                                                                            ? ` (${item.specialInstruction})`
                                                                                            : ""}
                                                                                    </span>
                                                                                </div>
                                                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                                                    <span className="font-medium text-foreground">
                                                                                        {formatEtb(
                                                                                            item.unitPrice,
                                                                                        )}
                                                                                    </span>
                                                                                    <span className="rounded bg-background px-1.5 py-0.5 text-[10px] font-semibold border border-border/50 text-foreground">
                                                                                        {
                                                                                            item.state
                                                                                        }
                                                                                    </span>
                                                                                </div>
                                                                            </div>
                                                                            <Button
                                                                                type="button"
                                                                                size="sm"
                                                                                variant="outline"
                                                                                disabled={
                                                                                    issuingTicket
                                                                                }
                                                                                onClick={
                                                                                    openItem
                                                                                }
                                                                                className="h-8 shrink-0 text-xs gap-1 ml-auto"
                                                                            >
                                                                                {item.ticketNumber !=
                                                                                null ? (
                                                                                    <>
                                                                                        <Eye className="size-3.5" />
                                                                                        {t(
                                                                                            "show",
                                                                                        )}
                                                                                    </>
                                                                                ) : (
                                                                                    <>
                                                                                        <Ticket className="size-3.5" />
                                                                                        {t(
                                                                                            "ticket",
                                                                                        )}
                                                                                    </>
                                                                                )}
                                                                            </Button>
                                                                        </div>
                                                                    );
                                                                },
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                            {(kitchenRes?.meta?.totalPages ??
                                                1) > 1 ? (
                                                <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                                                    <span>
                                                        Page{" "}
                                                        {kitchenRes?.meta
                                                            ?.page ??
                                                            kitchenPage}{" "}
                                                        of{" "}
                                                        {kitchenRes?.meta
                                                            ?.totalPages ?? 1}
                                                    </span>
                                                    <div className="flex gap-1.5">
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            disabled={
                                                                kitchenPage <= 1
                                                            }
                                                            onClick={() =>
                                                                setKitchenPage(
                                                                    p =>
                                                                        Math.max(
                                                                            1,
                                                                            p -
                                                                                1,
                                                                        ),
                                                                )
                                                            }
                                                        >
                                                            Prev
                                                        </Button>
                                                        <Button
                                                            type="button"
                                                            variant="outline"
                                                            size="sm"
                                                            disabled={
                                                                kitchenPage >=
                                                                (kitchenRes
                                                                    ?.meta
                                                                    ?.totalPages ??
                                                                    1)
                                                            }
                                                            onClick={() =>
                                                                setKitchenPage(
                                                                    p =>
                                                                        Math.min(
                                                                            kitchenRes
                                                                                ?.meta
                                                                                ?.totalPages ??
                                                                                1,
                                                                            p +
                                                                                1,
                                                                        ),
                                                                )
                                                            }
                                                        >
                                                            Next
                                                        </Button>
                                                    </div>
                                                </div>
                                            ) : null}
                                        </>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            )}

            <ButcherTicketPreview
                open={ticketModalOpen}
                tickets={ticketModalTickets}
                onClose={() => setTicketModalOpen(false)}
                onPrinted={handleTicketsPrinted}
            />
        </DashboardFrame>
    );
}
