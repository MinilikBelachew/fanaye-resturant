"use client";

import type { AddOrderMenuProps } from "./order-menu/useOrderMenu";
import { Receipt } from "lucide-react";
import CustomizeItemSheet from "@/domains/floor/ui/CustomizeItemSheet";
import { Button } from "@/components/ui/button";
import { formatEtb } from "@/lib/money";
import OrderTicketContent from "./order-menu/OrderTicketContent";
import { useOrderMenu } from "./order-menu/useOrderMenu";
import OrderMenuHeader from "./order-menu/OrderMenuHeader";
import CategoryBar from "./order-menu/CategoryBar";
import MenuGrid from "./order-menu/MenuGrid";

export default function AddOrderMenu(props: AddOrderMenuProps) {
    const order = useOrderMenu(props);
    const {
        tableLabel,
        variant,
        tExtra,
        data,
        sending,
        menuItems,
        lines,
        setLines,
        setEditingId,
        setDraft,
        error,
        mobileTicketOpen,
        setMobileTicketOpen,
        editing,
        editingItem,
        pieceCount,
        basketTotal,
        changeLineQty,
        setPieceInstruction,
        setPieceServingGroup,
        setAllServingGroup,
        removeLine,
        saveDraft,
        commit,
    } = order;
    function renderTicket(mobile: boolean) {
        return (
            <OrderTicketContent
                tableLabel={tableLabel}
                variant={variant}
                isVip={Boolean(data?.isVip)}
                lines={lines}
                menuItems={menuItems}
                pieceCount={pieceCount}
                basketTotal={basketTotal}
                sending={sending}
                error={error}
                onChangeQty={changeLineQty}
                onRemoveLine={removeLine}
                onClearAll={() => {
                    setLines([]);
                    if (mobile) setMobileTicketOpen(false);
                }}
                onEditLine={line => {
                    setDraft({ ...line });
                    setEditingId(line.id);
                    if (mobile) setMobileTicketOpen(false);
                }}
                onInstructionChange={(lineId, instruction) =>
                    setLines(current =>
                        current.map(line =>
                            line.id === lineId
                                ? { ...line, instruction }
                                : line,
                        ),
                    )
                }
                onServingGroupChange={(lineId, servingGroup) =>
                    setLines(current =>
                        current.map(line =>
                            line.id === lineId
                                ? { ...line, servingGroup }
                                : line,
                        ),
                    )
                }
                onPieceInstructionChange={setPieceInstruction}
                onPieceServingGroupChange={setPieceServingGroup}
                onSetAllServingGroup={setAllServingGroup}
                onCloseMobile={
                    mobile ? () => setMobileTicketOpen(false) : undefined
                }
                onSubmit={commit}
            />
        );
    }
    return (
        <div className="fixed inset-0 z-50 flex flex-col bg-background text-foreground animate-in fade-in duration-150">
            {/* 1. TOP NAVIGATION & HEADER (Responsive across Mobile, Tablet, Web) */}
            <OrderMenuHeader order={order} />

            {/* 2. CATEGORY FILTER TABS (Smoothly Scrollable on Mobile, Tablet & Desktop) */}
            <CategoryBar order={order} />

            {/* 3. SPLIT WORKSPACE: CATALOG (LEFT) & LIVE ORDER TICKET (RIGHT) */}
            <div className="flex min-h-0 flex-1 overflow-hidden">
                {/* LEFT: PRODUCT CATALOG GRID */}
                <MenuGrid order={order} />

                {/* RIGHT: DESKTOP LIVE ORDER TICKET (Toast / Square POS Style) */}
                <aside className="hidden h-full w-[340px] shrink-0 flex-col border-l border-hairline bg-card shadow-subtle lg:flex xl:w-[360px] 2xl:w-[380px]">
                    {renderTicket(false)}
                </aside>
            </div>

            {/* 4. MOBILE SLIDE-UP TICKET DRAWER & FLOATING BAR */}
            {lines.length > 0 && !mobileTicketOpen ? (
                <div className="fixed right-0 bottom-0 left-0 z-40 border-t border-hairline bg-card/95 p-3 backdrop-blur-md lg:hidden">
                    <Button
                        className="h-12 w-full justify-between rounded-[16px] bg-primary px-4 text-[14px] font-bold text-white shadow-md hover:bg-primary-deep"
                        onClick={() => setMobileTicketOpen(true)}
                    >
                        <span className="flex items-center gap-2">
                            <Receipt className="size-4" />
                            <span>
                                {tExtra("dishCount", { count: pieceCount })}
                            </span>
                        </span>
                        <span>
                            {tExtra("reviewOrder")} · {formatEtb(basketTotal)} →
                        </span>
                    </Button>
                </div>
            ) : null}

            {mobileTicketOpen ? (
                <div
                    className="fixed inset-0 z-50 flex flex-col justify-end lg:hidden bg-black/60 backdrop-blur-xs animate-in fade-in duration-200"
                    onClick={() => setMobileTicketOpen(false)}
                >
                    <div
                        className="flex max-h-[90svh] md:max-h-full md:h-full md:w-[420px] md:self-end w-full flex-col overflow-hidden md:rounded-l-[24px] md:rounded-t-none rounded-t-[24px] bg-card shadow-2xl animate-in slide-in-from-bottom-6 md:slide-in-from-right duration-200"
                        onClick={e => e.stopPropagation()}
                    >
                        {renderTicket(true)}
                    </div>
                </div>
            ) : null}

            {/* 5. CUSTOMIZE MODIFIER SHEET (MODAL / OVERLAY) */}
            {editing && editingItem ? (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 sm:p-6 animate-in fade-in duration-150">
                    <div className="relative mx-auto flex h-[min(90svh,700px)] w-full max-w-xl flex-col overflow-hidden rounded-[24px] bg-card shadow-2xl">
                        <CustomizeItemSheet
                            item={editingItem}
                            quantity={editing.quantity}
                            instruction={editing.instruction}
                            modifiers={editing.modifiers}
                            onQuantityChange={quantity =>
                                setDraft(current =>
                                    current
                                        ? { ...current, quantity }
                                        : current,
                                )
                            }
                            onInstructionChange={instruction =>
                                setDraft(current =>
                                    current
                                        ? { ...current, instruction }
                                        : current,
                                )
                            }
                            onModifiersChange={modifiers =>
                                setDraft(current =>
                                    current
                                        ? { ...current, modifiers }
                                        : current,
                                )
                            }
                            onDone={saveDraft}
                            onCancel={() => {
                                setDraft(null);
                                setEditingId(null);
                            }}
                        />
                    </div>
                </div>
            ) : null}
        </div>
    );
}
