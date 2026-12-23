import { Edit3 } from "lucide-react";
import { formatEthiopianLocalTime } from "@/lib/ethiopian-calendar";
import { openEditStaff } from "@/context/slices/identitySlice";
import { cn } from "@/lib/utils";
import {
    dayShiftFor,
    getShiftTheme,
    getAvatarColor,
    countWorkingDays,
} from "./scheduleDisplay";
import type { ScheduleMatrix } from "./useScheduleMatrix";
import { toLegacyStaff } from "@/domains/identity/ui/staff/staffMember";

export default function ScheduleTable({
    schedule,
}: {
    schedule: ScheduleMatrix;
}) {
    const { isAmharic, t, dispatch, calendarMode, weekDays, filteredStaff } =
        schedule;
    return (
        <>
            <div className="hidden overflow-x-auto md:block">
                <table className="w-full min-w-[950px] border-collapse text-left">
                    <thead>
                        <tr className="border-b border-hairline bg-secondary/40 text-[11px] font-semibold text-muted-foreground">
                            <th className="px-4 py-3 min-w-[200px]">
                                {t("colTeamMember")}
                            </th>
                            {weekDays.map(day => (
                                <th
                                    key={day.key}
                                    className={cn(
                                        "px-3 py-3 text-center min-w-[105px]",
                                        day.isToday &&
                                            "bg-brand-soft text-brand font-bold border-x border-brand-border",
                                    )}
                                >
                                    <div className="flex flex-col items-center">
                                        <span className="text-xs font-semibold">
                                            {day.dayTitle}
                                        </span>
                                        <span
                                            className={cn(
                                                "text-[10px] font-normal",
                                                day.isToday &&
                                                    "font-bold text-brand",
                                            )}
                                        >
                                            {day.dateLabel}
                                        </span>
                                        {day.isToday && (
                                            <span className="mt-0.5 rounded-full bg-brand px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-brand-foreground">
                                                {isAmharic
                                                    ? t("todayBadgeAm")
                                                    : t("todayBadge")}
                                            </span>
                                        )}
                                    </div>
                                </th>
                            ))}
                            <th className="min-w-[90px] px-4 py-3 text-right">
                                {t("colDaysPerWeek")}
                            </th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline text-xs">
                        {filteredStaff.map(member => {
                            const initials = member.name
                                .split(" ")
                                .map(p => p[0])
                                .join("")
                                .toUpperCase()
                                .slice(0, 2);
                            const avatarBg = getAvatarColor(member.name);
                            const workingDaysCount = countWorkingDays(
                                member,
                                weekDays,
                            );

                            return (
                                <tr
                                    key={member.id}
                                    className="group transition-colors hover:bg-secondary/20"
                                >
                                    {/* Member Details */}
                                    <td className="px-4 py-3.5">
                                        <div className="flex items-center gap-3">
                                            <div
                                                className={cn(
                                                    "flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold",
                                                    avatarBg,
                                                )}
                                            >
                                                {initials}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            dispatch(
                                                                openEditStaff(
                                                                    toLegacyStaff(
                                                                        member,
                                                                    ),
                                                                ),
                                                            )
                                                        }
                                                        className="font-bold text-foreground hover:text-brand transition-colors truncate text-left cursor-pointer"
                                                        title={t("clickToEdit")}
                                                    >
                                                        {member.name}
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            dispatch(
                                                                openEditStaff(
                                                                    toLegacyStaff(
                                                                        member,
                                                                    ),
                                                                ),
                                                            )
                                                        }
                                                        className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-foreground transition-opacity"
                                                    >
                                                        <Edit3 className="size-3" />
                                                    </button>
                                                </div>
                                                <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                                    <span
                                                        className={cn(
                                                            "rounded-md px-1.5 py-0.2 text-[10px] font-semibold tracking-wide uppercase",
                                                            member.roleCode ===
                                                                "CASHIER"
                                                                ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                                                : member.roleCode ===
                                                                    "WAITER"
                                                                  ? "bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300"
                                                                  : member.roleCode ===
                                                                      "STATION_OPERATOR"
                                                                    ? "bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300"
                                                                    : member.roleCode ===
                                                                        "STORE_MANAGER"
                                                                      ? "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300"
                                                                      : "bg-secondary text-foreground",
                                                        )}
                                                    >
                                                        {member.roleCode ===
                                                        "CASHIER"
                                                            ? t("roleCashier")
                                                            : member.roleCode ===
                                                                "WAITER"
                                                              ? t("roleWaiter")
                                                              : member.roleCode ===
                                                                  "STATION_OPERATOR"
                                                                ? t(
                                                                      "roleKitchen",
                                                                  )
                                                                : member.roleCode ===
                                                                    "MANAGER"
                                                                  ? t(
                                                                        "roleManager",
                                                                    )
                                                                  : member.roleCode ===
                                                                      "STORE_MANAGER"
                                                                    ? t(
                                                                          "roleStoreManager",
                                                                      )
                                                                    : member.roleCode}
                                                    </span>
                                                    {member.branchName && (
                                                        <span className="text-[10px] text-muted-foreground">
                                                            ·{" "}
                                                            {member.branchName}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </td>

                                    {/* 7 Days of the Week */}
                                    {weekDays.map(day => {
                                        const dayPlan = dayShiftFor(
                                            member,
                                            day.key,
                                        );
                                        const isWorking = Boolean(dayPlan);
                                        const shiftCoverage = dayPlan
                                            ? (member.shiftCoverages.find(
                                                  c =>
                                                      c.shiftDefinitionId ===
                                                          dayPlan.shiftDefinitionId &&
                                                      (c.dayCode === day.key ||
                                                          !c.dayCode),
                                              ) ?? {
                                                  shiftDefinitionId:
                                                      dayPlan.shiftDefinitionId,
                                                  shiftName: dayPlan.shiftName,
                                                  startLocalTime:
                                                      dayPlan.startLocalTime,
                                                  endLocalTime:
                                                      dayPlan.endLocalTime,
                                                  tables: [],
                                              })
                                            : null;
                                        const shiftTheme = shiftCoverage
                                            ? getShiftTheme(
                                                  shiftCoverage.shiftName,
                                              )
                                            : null;

                                        return (
                                            <td
                                                key={day.key}
                                                className={cn(
                                                    "px-2 py-3 text-center align-middle",
                                                    day.isToday &&
                                                        "bg-brand/[0.04] border-x border-brand-border",
                                                )}
                                            >
                                                {isWorking ? (
                                                    shiftCoverage &&
                                                    shiftTheme ? (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                dispatch(
                                                                    openEditStaff(
                                                                        toLegacyStaff(
                                                                            member,
                                                                        ),
                                                                    ),
                                                                )
                                                            }
                                                            className={cn(
                                                                "w-full rounded-xl border p-1.5 text-center transition-all duration-150 hover:shadow-xs hover:scale-[1.02] cursor-pointer",
                                                                shiftTheme.border,
                                                                shiftTheme.bg,
                                                            )}
                                                            title={
                                                                calendarMode ===
                                                                "ETHIOPIAN"
                                                                    ? `${member.name} - ${shiftCoverage.shiftName} (${formatEthiopianLocalTime(shiftCoverage.startLocalTime)[isAmharic ? "formattedAm" : "formattedEn"]} – ${formatEthiopianLocalTime(shiftCoverage.endLocalTime)[isAmharic ? "formattedAm" : "formattedEn"]} / ${shiftCoverage.startLocalTime}–${shiftCoverage.endLocalTime})`
                                                                    : `${member.name} - ${shiftCoverage.shiftName} (${shiftCoverage.startLocalTime}–${shiftCoverage.endLocalTime})`
                                                            }
                                                        >
                                                            <div className="flex items-center justify-center gap-1">
                                                                <shiftTheme.icon
                                                                    className={cn(
                                                                        "size-3 shrink-0",
                                                                        shiftTheme.iconColor,
                                                                    )}
                                                                />
                                                                <span className="text-[10px] font-bold leading-tight truncate">
                                                                    {shiftCoverage.shiftName
                                                                        .replace(
                                                                            "Shift",
                                                                            "",
                                                                        )
                                                                        .trim()}
                                                                </span>
                                                            </div>
                                                            <div className="text-[9px] font-mono opacity-80 mt-0.5">
                                                                {calendarMode ===
                                                                "ETHIOPIAN" ? (
                                                                    <span>
                                                                        {
                                                                            formatEthiopianLocalTime(
                                                                                shiftCoverage.startLocalTime,
                                                                            )[
                                                                                isAmharic
                                                                                    ? "formattedAm"
                                                                                    : "formattedEn"
                                                                            ]
                                                                        }{" "}
                                                                        –{" "}
                                                                        {
                                                                            formatEthiopianLocalTime(
                                                                                shiftCoverage.endLocalTime,
                                                                            )[
                                                                                isAmharic
                                                                                    ? "formattedAm"
                                                                                    : "formattedEn"
                                                                            ]
                                                                        }
                                                                    </span>
                                                                ) : (
                                                                    <span>
                                                                        {
                                                                            shiftCoverage.startLocalTime
                                                                        }{" "}
                                                                        –{" "}
                                                                        {
                                                                            shiftCoverage.endLocalTime
                                                                        }
                                                                    </span>
                                                                )}
                                                            </div>
                                                            {member.roleCode ===
                                                                "CASHIER" && (
                                                                <span className="mt-1 inline-block rounded-md bg-muted text-muted-foreground px-1 py-0.2 text-[8px] font-bold">
                                                                    {t(
                                                                        "deskBadge",
                                                                    )}
                                                                </span>
                                                            )}
                                                            {member.roleCode ===
                                                                "WAITER" &&
                                                                shiftCoverage
                                                                    .tables
                                                                    ?.length >
                                                                    0 && (
                                                                    <span className="mt-1 inline-block rounded-md bg-blue-500/20 text-blue-900 dark:text-blue-200 px-1 py-0.2 text-[8px] font-bold">
                                                                        {t(
                                                                            "tablesBadge",
                                                                            {
                                                                                count: shiftCoverage
                                                                                    .tables
                                                                                    .length,
                                                                            },
                                                                        )}
                                                                    </span>
                                                                )}
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                dispatch(
                                                                    openEditStaff(
                                                                        toLegacyStaff(
                                                                            member,
                                                                        ),
                                                                    ),
                                                                )
                                                            }
                                                            className="w-full rounded-xl border border-dashed border-hairline bg-secondary/30 p-1.5 text-center hover:bg-secondary cursor-pointer"
                                                        >
                                                            <span className="text-[10px] font-semibold text-foreground">
                                                                {t("onDuty")}
                                                            </span>
                                                            <span className="block text-[8px] text-muted-foreground mt-0.5">
                                                                {t("setShift")}
                                                            </span>
                                                        </button>
                                                    )
                                                ) : (
                                                    <div className="py-2 text-center">
                                                        <span className="rounded-full bg-secondary/50 px-2 py-0.5 text-[10px] font-medium text-muted-foreground/60">
                                                            {t("offDuty")}
                                                        </span>
                                                    </div>
                                                )}
                                            </td>
                                        );
                                    })}

                                    {/* Total Working Days Column */}
                                    <td className="px-4 py-3 text-right">
                                        <span className="font-mono font-bold text-foreground">
                                            {t("daysCount", {
                                                count: workingDaysCount,
                                            })}
                                        </span>
                                        <span className="text-[10px] text-muted-foreground block">
                                            {t("hoursEstimated", {
                                                hours: workingDaysCount * 8,
                                            })}
                                        </span>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </>
    );
}
