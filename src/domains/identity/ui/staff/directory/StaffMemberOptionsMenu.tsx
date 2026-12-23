import { createPortal } from "react-dom";
import {
    ChevronRight,
    Edit3,
    KeyRound,
    Lock,
    MoreVertical,
    Trash2,
    UtensilsCrossed,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useAppDispatch } from "@/context/hooks";
import { openEditStaff } from "@/context/slices/identitySlice";
import type { AdminStaffMember } from "@/domains/identity/domain/staffApi";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { directoryEditStaff } from "@/domains/identity/ui/staff/staffMember";

export default function StaffMemberOptionsMenu({
    member,
    basePath,
    isWaiter,
    isManagerOrOwner,
    menuOpenMemberId,
    setMenuOpenMemberId,
    menuPos,
    setMenuPos,
    onAssign,
    onPin,
    onPassword,
    onDelete,
}: {
    member: AdminStaffMember;
    basePath: string;
    isWaiter: boolean;
    isManagerOrOwner: boolean;
    menuOpenMemberId: string | null;
    setMenuOpenMemberId: (id: string | null) => void;
    menuPos: { top: number; left: number } | null;
    setMenuPos: (pos: { top: number; left: number } | null) => void;
    onAssign: (member: AdminStaffMember) => void;
    onPin: (member: AdminStaffMember) => void;
    onPassword: (member: AdminStaffMember) => void;
    onDelete: (member: AdminStaffMember) => void;
}) {
    const t = useTranslations("managerStaff");
    const tDetail = useTranslations("managerStaffDetail");
    const dispatch = useAppDispatch();

    return (
        <>
            <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={e => {
                    e.stopPropagation();
                    if (menuOpenMemberId === member.id) {
                        setMenuOpenMemberId(null);
                        setMenuPos(null);
                        return;
                    }
                    const rect = (
                        e.currentTarget as HTMLElement
                    ).getBoundingClientRect();
                    const menuW = 192;
                    const menuH = 260;
                    const left = Math.min(
                        Math.max(8, rect.right - menuW),
                        window.innerWidth - menuW - 8,
                    );
                    const openUp = rect.bottom + menuH > window.innerHeight - 8;
                    const top = openUp
                        ? Math.max(8, rect.top - menuH - 6)
                        : rect.bottom + 6;
                    setMenuPos({ top, left });
                    setMenuOpenMemberId(member.id);
                }}
                className={cn(
                    "size-8 p-0 rounded-lg text-slate-gray hover:text-foreground hover:bg-secondary transition-colors",
                    menuOpenMemberId === member.id &&
                        "bg-secondary text-foreground",
                )}
                title={t("staffOptions")}
            >
                <MoreVertical className="size-4" />
            </Button>

            {menuOpenMemberId === member.id &&
            menuPos &&
            typeof document !== "undefined"
                ? createPortal(
                      <>
                          <div
                              className="fixed inset-0 z-[200]"
                              onClick={() => {
                                  setMenuOpenMemberId(null);
                                  setMenuPos(null);
                              }}
                          />
                          <div
                              className="fixed z-[210] w-48 rounded-xl border border-hairline bg-white p-1 shadow-xl animate-in fade-in zoom-in-95 dark:bg-card"
                              style={{
                                  top: menuPos.top,
                                  left: menuPos.left,
                              }}
                          >
                              <Link
                                  href={`${basePath}/${member.id}`}
                                  onClick={() => {
                                      setMenuOpenMemberId(null);
                                      setMenuPos(null);
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
                              >
                                  <ChevronRight className="size-3.5 text-primary" />
                                  <span>{tDetail("viewDetail")}</span>
                              </Link>
                              {isManagerOrOwner ? (
                                  <button
                                      type="button"
                                      onClick={() => {
                                          setMenuOpenMemberId(null);
                                          setMenuPos(null);
                                          onPassword(member);
                                      }}
                                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
                                  >
                                      <Lock className="size-3.5 text-slate-gray" />
                                      <span>{t("menuResetPassword")}</span>
                                  </button>
                              ) : (
                                  <button
                                      type="button"
                                      onClick={() => {
                                          setMenuOpenMemberId(null);
                                          setMenuPos(null);
                                          onPin(member);
                                      }}
                                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
                                  >
                                      <KeyRound className="size-3.5 text-primary" />
                                      <span>{t("menuChangePin")}</span>
                                  </button>
                              )}
                              {isWaiter ? (
                                  <button
                                      type="button"
                                      onClick={() => {
                                          setMenuOpenMemberId(null);
                                          setMenuPos(null);
                                          onAssign(member);
                                      }}
                                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
                                  >
                                      <UtensilsCrossed className="size-3.5 text-slate-gray" />
                                      <span>{t("menuAssignTables")}</span>
                                  </button>
                              ) : null}
                              <div className="my-1 border-t border-hairline" />
                              <button
                                  type="button"
                                  onClick={() => {
                                      setMenuOpenMemberId(null);
                                      setMenuPos(null);
                                      dispatch(
                                          openEditStaff(
                                              directoryEditStaff(member),
                                          ),
                                      );
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-foreground transition-colors hover:bg-secondary/70"
                              >
                                  <Edit3 className="size-3.5 text-slate-gray" />
                                  <span>{t("menuEditStaff")}</span>
                              </button>
                              <div className="my-1 border-t border-hairline" />
                              <button
                                  type="button"
                                  onClick={() => {
                                      setMenuOpenMemberId(null);
                                      setMenuPos(null);
                                      onDelete(member);
                                  }}
                                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium text-red-600 transition-colors hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30"
                              >
                                  <Trash2 className="size-3.5 text-red-500" />
                                  <span>{t("menuDeleteStaff")}</span>
                              </button>
                          </div>
                      </>,
                      document.body,
                  )
                : null}
        </>
    );
}
