import { formatEthiopianLocalTime } from "@/lib/ethiopian-calendar";
import { openEditStaff } from "@/context/slices/identitySlice";
import { cn } from "@/lib/utils";
import {
    getShiftTheme,
    getAvatarColor,
    countWorkingDays,
    shiftCoverageForDay,
} from "./scheduleDisplay";
import type { ScheduleMatrix } from "./useScheduleMatrix";
import { toLegacyStaff } from "@/domains/identity/ui/staff/staffMember";

export default function ScheduleCards({
    schedule,
}: {
    schedule: ScheduleMatrix;
}) {
    const { isAmharic, t, dispatch, calendarMode, weekDays, filteredStaff } =
        schedule;
    return (
        <>
            <div className="space-y-3 p-3 md:hidden">
                {filteredStaff.map(member => {
                    const initials = member.name
                        .split(" ")
                        .map(p => p[0])
                        .join("")
                        .toUpperCase()
                        .slice(0, 2);
                    const avatarBg = getAvatarColor(member.name);
                    const workingDaysCount = countWorkingDays(member, weekDays);
                    const roleLabel =
                        member.roleCode === "CASHIER"
                            ? t("roleCashier")
                            : member.roleCode === "WAITER"
                              ? t("roleWaiter")
                              : member.roleCode === "STATION_OPERATOR"
                                ? t("roleKitchen")
                                : member.roleCode === "MANAGER"
                                  ? t("roleManager")
                                  : member.roleCode === "STORE_MANAGER"
                                    ? t("roleStoreManager")
                                    : member.roleCode;

                    return (
                        <article
                            key={member.id}
                            className="overflow-hidden rounded-2xl border border-hairline bg-background"
                        >
                            <button
                                type="button"
                                onClick={() =>
                                    dispatch(
                                        openEditStaff(toLegacyStaff(member)),
                                    )
                                }
                                className="flex w-full items-center gap-3 border-b border-hairline px-3 py-2.5 text-left"
                            >
                                <div
                                    className={cn(
                                        "flex size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-bold",
                                        avatarBg,
                                    )}
                                >
                                    {initials}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="truncate text-[13px] font-semibold text-foreground">
                                        {member.name}
                                    </p>
                                    <p className="truncate text-[11px] text-muted-foreground">
                                        {roleLabel}
                                        {member.branchName
                                            ? ` · ${member.branchName}`
                                            : ""}
                                    </p>
                                </div>
                                <div className="shrink-0 text-right">
                                    <p className="text-[12px] font-bold tabular-nums text-foreground">
                                        {t("daysCount", {
                                            count: workingDaysCount,
                                        })}
                                    </p>
                                    <p className="text-[10px] text-muted-foreground">
                                        {t("hoursEstimated", {
                                            hours: workingDaysCount * 8,
                                        })}
                                    </p>
                                </div>
                            </button>

                            <ul className="divide-y divide-hairline">
                                {weekDays.map(day => {
                                    const shiftCoverage = shiftCoverageForDay(
                                        member,
                                        day.key,
                                    );
                                    const shiftTheme = shiftCoverage
                                        ? getShiftTheme(shiftCoverage.shiftName)
                                        : null;
                                    const ShiftIcon = shiftTheme?.icon;
                                    const timeLabel = shiftCoverage
                                        ? calendarMode === "ETHIOPIAN"
                                            ? `${formatEthiopianLocalTime(shiftCoverage.startLocalTime)[isAmharic ? "formattedAm" : "formattedEn"]} – ${formatEthiopianLocalTime(shiftCoverage.endLocalTime)[isAmharic ? "formattedAm" : "formattedEn"]}`
                                            : `${shiftCoverage.startLocalTime} – ${shiftCoverage.endLocalTime}`
                                        : null;

                                    return (
                                        <li key={day.key}>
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
                                                    "flex w-full items-center gap-2.5 px-3 py-2 text-left",
                                                    day.isToday &&
                                                        "bg-brand/[0.06]",
                                                )}
                                            >
                                                <div className="w-11 shrink-0">
                                                    <p
                                                        className={cn(
                                                            "text-[11px] font-bold uppercase",
                                                            day.isToday
                                                                ? "text-brand"
                                                                : "text-foreground",
                                                        )}
                                                    >
                                                        {day.short}
                                                    </p>
                                                    <p className="text-[10px] text-muted-foreground">
                                                        {day.dateLabel}
                                                    </p>
                                                </div>

                                                {shiftCoverage &&
                                                shiftTheme &&
                                                ShiftIcon ? (
                                                    <div
                                                        className={cn(
                                                            "flex min-w-0 flex-1 items-center gap-2 rounded-xl border px-2.5 py-1.5",
                                                            shiftTheme.border,
                                                            shiftTheme.bg,
                                                        )}
                                                    >
                                                        <ShiftIcon
                                                            className={cn(
                                                                "size-3.5 shrink-0",
                                                                shiftTheme.iconColor,
                                                            )}
                                                        />
                                                        <div className="min-w-0 flex-1">
                                                            <p className="truncate text-[12px] font-semibold">
                                                                {shiftCoverage.shiftName
                                                                    .replace(
                                                                        /Shift/i,
                                                                        "",
                                                                    )
                                                                    .trim() ||
                                                                    shiftCoverage.shiftName}
                                                            </p>
                                                            <p className="truncate text-[10px] opacity-80">
                                                                {timeLabel}
                                                            </p>
                                                        </div>
                                                        {member.roleCode ===
                                                            "WAITER" &&
                                                        shiftCoverage.tables
                                                            ?.length > 0 ? (
                                                            <span className="shrink-0 rounded-md bg-blue-500/15 px-1.5 py-0.5 text-[10px] font-bold text-blue-900 dark:text-blue-200">
                                                                {t(
                                                                    "tablesBadge",
                                                                    {
                                                                        count: shiftCoverage
                                                                            .tables
                                                                            .length,
                                                                    },
                                                                )}
                                                            </span>
                                                        ) : member.roleCode ===
                                                          "CASHIER" ? (
                                                            <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                                                                {t("deskBadge")}
                                                            </span>
                                                        ) : null}
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-hairline bg-secondary/25 px-2.5 py-2">
                                                        <span className="text-[11px] font-medium text-muted-foreground">
                                                            {t("offDuty")}
                                                        </span>
                                                    </div>
                                                )}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        </article>
                    );
                })}
            </div>
        </>
    );
}
