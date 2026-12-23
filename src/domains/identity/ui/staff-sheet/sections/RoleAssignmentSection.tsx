import {
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import { cn } from "@/lib/utils";
import type { StaffPersonalSectionProps } from "../types/staffSheet.types";

export default function RoleAssignmentSection({
    t,
    form,
    allRoles,
}: Pick<StaffPersonalSectionProps, "t" | "form" | "allRoles">) {
    return (
        <>
            <FormField
                control={form.control}
                name="role"
                render={({ field }) => (
                    <FormItem>
                        <FormLabel>
                            {t("restaurantRole")}{" "}
                            <span className="text-primary">*</span>
                        </FormLabel>
                        <div
                            id="staff-role"
                            data-field="role"
                            tabIndex={-1}
                            className="grid grid-cols-1 gap-2 sm:grid-cols-2 outline-none"
                        >
                            {allRoles.map(entry => {
                                const selected = field.value === entry.id;
                                return (
                                    <button
                                        key={entry.id}
                                        type="button"
                                        onClick={() => field.onChange(entry.id)}
                                        className={cn(
                                            "flex flex-col items-start rounded-xl border p-3 text-left transition-all cursor-pointer",
                                            selected
                                                ? "border-zinc-300 bg-zinc-900 text-white dark:border-zinc-500 dark:bg-zinc-100 dark:text-zinc-950 font-medium shadow-xs"
                                                : "border-hairline bg-card/60 text-slate-gray hover:bg-muted",
                                        )}
                                    >
                                        <div className="flex w-full items-center justify-between">
                                            <span
                                                className={cn(
                                                    "text-[13px] font-semibold",
                                                    selected
                                                        ? "text-white dark:text-zinc-950"
                                                        : "text-foreground",
                                                )}
                                            >
                                                {entry.label}
                                            </span>
                                            {selected ? (
                                                <span className="size-2 rounded-full bg-white dark:bg-zinc-950" />
                                            ) : null}
                                        </div>
                                        <span
                                            className={cn(
                                                "mt-1 text-[11px] leading-tight",
                                                selected
                                                    ? "text-white/80 dark:text-zinc-950/80"
                                                    : "text-slate-gray",
                                            )}
                                        >
                                            {entry.description}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                        <FormMessage />
                    </FormItem>
                )}
            />
        </>
    );
}
