"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { ChefHat, Check, UserX, X } from "lucide-react";
import {
    useAssignChefToItemMutation,
    useGetChefSettingsQuery,
    useListBranchChefsQuery,
} from "@/context/services/stationsApi";
import type { StationTicket } from "@/domains/fulfillment/domain/stationTicket";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/toast";
import { cn } from "@/lib/utils";

export default function AssignChefButton({
    ticket,
    compact = false,
    overlay = false,
}: {
    ticket: StationTicket;
    compact?: boolean;
    overlay?: boolean;
}) {
    const t = useTranslations("assignChef");
    const [open, setOpen] = useState(false);
    const { data: settings } = useGetChefSettingsQuery();
    const enabled = settings?.chefAssignmentEnabled ?? false;

    const { data: chefs = [], isLoading: loadingChefs } =
        useListBranchChefsQuery(undefined, { skip: !enabled });
    const [assignChef, { isLoading: assigning }] =
        useAssignChefToItemMutation();

    // When setting is OFF, render nothing — zero UI changes
    if (!enabled) return null;

    const handleSelect = async (chefMembershipId: string | null) => {
        try {
            const updated = await assignChef({
                orderItemId: ticket.orderItemId,
                chefMembershipId,
            }).unwrap();
            setOpen(false);
            toast.success(
                updated.assignedChefName
                    ? t("assignedTo", { name: updated.assignedChefName })
                    : t("unassigned"),
                ticket.itemName,
            );
        } catch (err) {
            toast.fromUnknown(err, t("assignError"));
        }
    };

    const sheet =
        open && typeof document !== "undefined"
            ? createPortal(
                  <div
                      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200"
                      onClick={e => e.stopPropagation()}
                  >
                      <div
                          className="flex-1"
                          onClick={() => setOpen(false)}
                          aria-hidden="true"
                      />

                      <div className="relative flex h-full w-full max-w-md flex-col border-l border-hairline bg-card shadow-2xl animate-in slide-in-from-right duration-200">
                          {/* Header */}
                          <div className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-4">
                              <div className="min-w-0">
                                  <h2 className="flex items-center gap-2 text-base font-bold text-foreground">
                                      <ChefHat className="size-4 text-amber-600 shrink-0" />
                                      <span>{t("title")}</span>
                                  </h2>
                                  <p className="mt-0.5 text-xs text-muted-foreground truncate">
                                      {ticket.quantity}× {ticket.itemName} (
                                      {ticket.tableDisplayName})
                                  </p>
                              </div>
                              <button
                                  type="button"
                                  onClick={() => setOpen(false)}
                                  className="flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground transition cursor-pointer"
                                  aria-label={t("closeAria")}
                              >
                                  <X className="size-4" />
                              </button>
                          </div>

                          {/* Scrollable Chef List */}
                          <div className="flex-1 overflow-y-auto p-5 space-y-2.5">
                              {loadingChefs ? (
                                  <div className="space-y-2.5">
                                      <div className="h-16 animate-pulse rounded-xl bg-muted/40" />
                                      <div className="h-16 animate-pulse rounded-xl bg-muted/40" />
                                      <div className="h-16 animate-pulse rounded-xl bg-muted/40" />
                                  </div>
                              ) : chefs.length === 0 ? (
                                  <p className="py-8 text-center text-xs text-muted-foreground">
                                      {t("noChefs")}
                                  </p>
                              ) : (
                                  <>
                                      {chefs.map(chef => {
                                          const isSelected =
                                              ticket.assignedChefId ===
                                              chef.membershipId;
                                          return (
                                              <button
                                                  key={chef.membershipId}
                                                  type="button"
                                                  disabled={assigning}
                                                  onClick={() =>
                                                      void handleSelect(
                                                          chef.membershipId,
                                                      )
                                                  }
                                                  className={cn(
                                                      "w-full flex items-center justify-between gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer",
                                                      isSelected
                                                          ? "border-amber-500 bg-amber-500/15"
                                                          : "border-hairline bg-card hover:bg-secondary/60",
                                                  )}
                                              >
                                                  <div className="min-w-0">
                                                      <p className="text-sm font-semibold text-foreground truncate">
                                                          {chef.displayName}
                                                      </p>
                                                      <p className="text-xs text-muted-foreground truncate">
                                                          {chef.specialty
                                                              ? `${chef.specialty} · `
                                                              : ""}
                                                          {chef.activeItemCount}{" "}
                                                          {t("activeLabel")}
                                                      </p>
                                                  </div>
                                                  {isSelected ? (
                                                      <Check className="size-4 text-amber-600 shrink-0" />
                                                  ) : null}
                                              </button>
                                          );
                                      })}

                                      {ticket.assignedChefId ? (
                                          <button
                                              type="button"
                                              disabled={assigning}
                                              onClick={() =>
                                                  void handleSelect(null)
                                              }
                                              className="w-full flex items-center justify-center gap-1.5 rounded-xl border border-dashed border-hairline p-3 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-secondary/50 cursor-pointer"
                                          >
                                              <UserX className="size-3.5" />
                                              <span>{t("unassignBtn")}</span>
                                          </button>
                                      ) : null}
                                  </>
                              )}
                          </div>
                      </div>
                  </div>,
                  document.body,
              )
            : null;

    return (
        <>
            <Button
                type="button"
                size={compact ? "sm" : "default"}
                variant="outline"
                disabled={assigning}
                onClick={e => {
                    e.stopPropagation();
                    setOpen(true);
                }}
                className={cn(
                    "gap-1.5",
                    ticket.assignedChefName
                        ? overlay
                            ? "border-amber-300/50 bg-amber-500/25 text-amber-100 hover:bg-amber-500/35 backdrop-blur-md"
                            : "border-amber-500/50 bg-amber-500/15 text-amber-800 dark:text-amber-300 hover:bg-amber-500/25"
                        : overlay
                          ? "border-white/30 bg-white/15 text-white hover:bg-white/25 backdrop-blur-md"
                          : "border-hairline bg-secondary text-foreground hover:bg-secondary/80",
                )}
            >
                <ChefHat className="size-3.5 shrink-0" />
                <span className="truncate max-w-[110px]">
                    {ticket.assignedChefName || t("title")}
                </span>
            </Button>
            {sheet}
        </>
    );
}
