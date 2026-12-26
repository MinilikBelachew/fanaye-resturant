"use client";

import { CheckCircle2, Clock, Eye, Ticket, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type {
    ButcheryKitchenOrder,
    ButcheryTakeawaySale,
} from "@/context/services/butcheryApi";
import { formatEtb } from "@/lib/money";
import { paymentBankLabel } from "@/lib/paymentBanks";
import { cn } from "@/lib/utils";
import type { ButcheryTab, TButchery } from "./butcheryBoardTypes";

function saleStatusLabel(
    status: string,
    tExtra: ReturnType<typeof useTranslations<"butcheryExtra">>,
) {
    switch (status) {
        case "APPROVED":
            return tExtra("statusApproved");
        case "REJECTED":
            return tExtra("statusRejected");
        case "PENDING_APPROVAL":
            return tExtra("statusPending");
        default:
            return status;
    }
}

function TakeawayHistoryList({
    t,
    takeawaySales,
    loadingTakeaway,
    currentStaffId,
    approving,
    rejecting,
    onApprove,
    onReject,
}: {
    t: TButchery;
    takeawaySales: ButcheryTakeawaySale[];
    loadingTakeaway: boolean;
    currentStaffId?: string;
    approving: boolean;
    rejecting: boolean;
    onApprove: (id: string) => Promise<void>;
    onReject: (id: string) => Promise<void>;
}) {
    const tExtra = useTranslations("butcheryExtra");
    const tBanks = useTranslations("paymentBanks");
    if (loadingTakeaway) {
        return (
            <div className="py-6 text-center text-xs text-muted-foreground">
                {t("loadingSales")}
            </div>
        );
    }
    if (takeawaySales.length === 0) {
        return (
            <div className="py-6 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                {t("noTakeawayToday")}
            </div>
        );
    }

    return (
        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
            {takeawaySales.map(sale => {
                const isOwnSale = sale.createdByMembershipId === currentStaffId;
                return (
                    <div
                        key={sale.id}
                        className="rounded-xl border border-border/60 p-3 flex flex-wrap items-center justify-between gap-3"
                    >
                        <div className="space-y-0.5">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-foreground">
                                <span>{sale.saleNumber}</span>
                                <span>·</span>
                                {sale.items?.length ? (
                                    <span className="grid gap-1">
                                        {sale.items.map((line, index) => (
                                            <span key={index}>
                                                {line.quantity} &times;{" "}
                                                {line.itemName} &middot;{" "}
                                                {formatEtb(
                                                    Number(line.unitPrice) *
                                                        line.quantity,
                                                )}
                                                {line.note && (
                                                    <span className="font-normal">
                                                        {" "}
                                                        ({line.note})
                                                    </span>
                                                )}
                                            </span>
                                        ))}
                                    </span>
                                ) : (
                                    <span>
                                        {sale.quantity != null ? (
                                            <>{sale.quantity} &times; </>
                                        ) : (
                                            <>
                                                {sale.weightKg}{" "}
                                                {tExtra("kgUnit")}{" "}
                                            </>
                                        )}
                                        {sale.itemName}
                                    </span>
                                )}
                                <span
                                    className={cn(
                                        "rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                        sale.status === "APPROVED"
                                            ? "bg-emerald-500/10 text-emerald-600"
                                            : sale.status === "REJECTED"
                                              ? "bg-rose-500/10 text-rose-600"
                                              : "bg-amber-500/10 text-amber-600",
                                    )}
                                >
                                    {saleStatusLabel(sale.status, tExtra)}
                                </span>
                            </div>
                            <div className="text-[11px] text-muted-foreground">
                                {formatEtb(sale.totalAmount)} ·{" "}
                                {sale.paymentMethod === "CASH"
                                    ? tExtra("cashMethod")
                                    : sale.paymentMethod === "TRANSFER"
                                      ? tExtra("transferMethod")
                                      : sale.paymentMethod}
                                {sale.paymentMethod === "TRANSFER"
                                    ? ` · ${paymentBankLabel(sale.transferChannel, undefined, tBanks)}`
                                    : ""}
                                {sale.transferReference
                                    ? ` · ${sale.transferReference}`
                                    : ""}{" "}
                                · {tExtra("sellerColon")} {sale.createdByName}
                                {sale.approvedByName
                                    ? ` · ${tExtra("approvedByColon")} ${sale.approvedByName}`
                                    : ""}
                            </div>
                        </div>

                        {sale.status === "PENDING_APPROVAL" && (
                            <div className="flex items-center gap-1.5">
                                {isOwnSale ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] text-amber-600 font-medium">
                                        <Clock className="size-3" />
                                        {tExtra("needsSecondButcher")}
                                    </span>
                                ) : (
                                    <>
                                        <Button
                                            type="button"
                                            size="sm"
                                            disabled={approving || rejecting}
                                            onClick={() =>
                                                void onApprove(sale.id)
                                            }
                                            className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white"
                                        >
                                            <CheckCircle2 className="mr-1 size-3" />
                                            {tExtra("approveBtn")}
                                        </Button>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            disabled={approving || rejecting}
                                            onClick={() =>
                                                void onReject(sale.id)
                                            }
                                            className="h-7 text-[11px] text-rose-600"
                                        >
                                            <XCircle className="mr-1 size-3" />
                                            {tExtra("rejectBtn")}
                                        </Button>
                                    </>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

function GuestKitchenHistoryList({
    t,
    kitchenOrders,
    loadingKitchen,
    issuingTicket,
    kitchenPage,
    kitchenCurrentPage,
    kitchenTotalPages,
    onChangePage,
    onOpenOrIssueTicket,
}: {
    t: TButchery;
    kitchenOrders: ButcheryKitchenOrder[];
    loadingKitchen: boolean;
    issuingTicket: boolean;
    kitchenPage: number;
    kitchenCurrentPage: number;
    kitchenTotalPages: number;
    onChangePage: (updater: (page: number) => number) => void;
    onOpenOrIssueTicket: (params: {
        orderItemId: string;
        ticketNumber?: number | null;
        ticketIssuedAt?: string | null;
    }) => void;
}) {
    const tExtra = useTranslations("butcheryExtra");
    return (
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
                                    {ord.items.some(i => i.ticketNumber != null)
                                        ? `${t("ticket")} ${ord.items
                                              .map(i => i.ticketNumber)
                                              .filter(
                                                  (n): n is number => n != null,
                                              )
                                              .join(", ")}`
                                        : `#${ord.orderId
                                              .slice(0, 4)
                                              .toUpperCase()}`}{" "}
                                    · {ord.createdByName}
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
                                        ? t("tableLabel", {
                                              name: ord.tableDisplayName,
                                          })
                                        : t("unclaimed")}
                                </span>
                            </div>
                            {ord.items.map(item => (
                                <div
                                    key={item.orderItemId}
                                    className="flex items-center gap-2 text-xs bg-muted/30 rounded-lg px-2.5 py-1.5"
                                >
                                    <div className="min-w-0 flex-1 space-y-0.5">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            {item.ticketNumber != null ? (
                                                <span className="inline-flex items-center gap-1 rounded-md bg-foreground px-1.5 py-0.5 text-[10px] font-bold text-background">
                                                    <Ticket className="size-3" />
                                                    {item.ticketNumber}
                                                </span>
                                            ) : null}
                                            <span className="font-medium text-foreground">
                                                {item.quantity > 1 && (
                                                    <>
                                                        {item.quantity}{" "}
                                                        &times;{" "}
                                                    </>
                                                )}
                                                {item.itemName}
                                                {item.specialInstruction
                                                    ? ` (${item.specialInstruction})`
                                                    : ""}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2 text-muted-foreground">
                                            <span className="font-medium text-foreground">
                                                {formatEtb(
                                                    item.unitPrice *
                                                        (item.quantity ?? 1),
                                                )}
                                            </span>
                                            <span className="rounded bg-background px-1.5 py-0.5 text-[10px] font-semibold border border-border/50 text-foreground">
                                                {item.state}
                                            </span>
                                        </div>
                                    </div>
                                    {(item.ticketNumber != null ||
                                        !ord.items.some(
                                            i => i.ticketNumber != null,
                                        )) && (
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline"
                                            disabled={issuingTicket}
                                            onClick={() =>
                                                onOpenOrIssueTicket({
                                                    orderItemId:
                                                        item.orderItemId,
                                                    ticketNumber:
                                                        item.ticketNumber,
                                                    ticketIssuedAt:
                                                        item.ticketIssuedAt,
                                                })
                                            }
                                            className="h-8 shrink-0 text-xs gap-1 ml-auto"
                                        >
                                            {item.ticketNumber != null ? (
                                                <>
                                                    <Eye className="size-3.5" />
                                                    {t("show")}
                                                </>
                                            ) : (
                                                <>
                                                    <Ticket className="size-3.5" />
                                                    {t("ticket")}
                                                </>
                                            )}
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    ))}
                </div>
            )}
            {kitchenTotalPages > 1 ? (
                <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                        {tExtra("pageOf", {
                            page: kitchenCurrentPage,
                            totalPages: kitchenTotalPages,
                        })}
                    </span>
                    <div className="flex gap-1.5">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={kitchenPage <= 1}
                            onClick={() =>
                                onChangePage(p => Math.max(1, p - 1))
                            }
                        >
                            {tExtra("prevBtn")}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={kitchenPage >= kitchenTotalPages}
                            onClick={() =>
                                onChangePage(p =>
                                    Math.min(kitchenTotalPages, p + 1),
                                )
                            }
                        >
                            {tExtra("nextBtn")}
                        </Button>
                    </div>
                </div>
            ) : null}
        </>
    );
}

export function ButcheryHistorySection({
    t,
    activeTab,
    canSell,
    recentOpen,
    onToggleRecentOpen,
    takeawaySales,
    loadingTakeaway,
    currentStaffId,
    approving,
    rejecting,
    onApprove,
    onReject,
    kitchenOrders,
    kitchenTotalCount,
    loadingKitchen,
    issuingTicket,
    kitchenPage,
    kitchenCurrentPage,
    kitchenTotalPages,
    onChangePage,
    onOpenOrIssueTicket,
}: {
    t: TButchery;
    activeTab: ButcheryTab;
    canSell: boolean;
    recentOpen: boolean;
    onToggleRecentOpen: () => void;
    takeawaySales: ButcheryTakeawaySale[];
    loadingTakeaway: boolean;
    currentStaffId?: string;
    approving: boolean;
    rejecting: boolean;
    onApprove: (id: string) => Promise<void>;
    onReject: (id: string) => Promise<void>;
    kitchenOrders: ButcheryKitchenOrder[];
    kitchenTotalCount: number;
    loadingKitchen: boolean;
    issuingTicket: boolean;
    kitchenPage: number;
    kitchenCurrentPage: number;
    kitchenTotalPages: number;
    onChangePage: (updater: (page: number) => number) => void;
    onOpenOrIssueTicket: (params: {
        orderItemId: string;
        ticketNumber?: number | null;
        ticketIssuedAt?: string | null;
    }) => void;
}) {
    return (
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
                    onClick={onToggleRecentOpen}
                    className="flex w-full items-center justify-between gap-2 text-left"
                >
                    <span className="text-sm font-bold text-foreground">
                        {t("recentTakeaway", { count: takeawaySales.length })}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                        {recentOpen ? t("hide") : t("show")}
                    </span>
                </button>
            ) : (
                <h3 className="text-sm font-bold text-foreground">
                    {t("recentGuest", { count: kitchenTotalCount })}
                </h3>
            )}
            {activeTab === "takeaway" && !recentOpen ? null : activeTab ===
              "takeaway" ? (
                <TakeawayHistoryList
                    t={t}
                    takeawaySales={takeawaySales}
                    loadingTakeaway={loadingTakeaway}
                    currentStaffId={currentStaffId}
                    approving={approving}
                    rejecting={rejecting}
                    onApprove={onApprove}
                    onReject={onReject}
                />
            ) : (
                <GuestKitchenHistoryList
                    t={t}
                    kitchenOrders={kitchenOrders}
                    loadingKitchen={loadingKitchen}
                    issuingTicket={issuingTicket}
                    kitchenPage={kitchenPage}
                    kitchenCurrentPage={kitchenCurrentPage}
                    kitchenTotalPages={kitchenTotalPages}
                    onChangePage={onChangePage}
                    onOpenOrIssueTicket={onOpenOrIssueTicket}
                />
            )}
        </div>
    );
}
