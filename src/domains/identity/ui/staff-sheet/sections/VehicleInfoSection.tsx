import { useTranslations } from "next-intl";
import { Truck } from "lucide-react";
import { Input } from "@/components/ui/input";
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import type { StaffPersonalSectionProps } from "../types/staffSheet.types";

export default function VehicleInfoSection({
    form,
    role,
}: Pick<StaffPersonalSectionProps, "form" | "role">) {
    const t = useTranslations("managerStaff");
    return (
        <>
            {role === "driver" ? (
                <div className="space-y-4 rounded-2xl border border-primary-border bg-primary/[0.04] p-4.5 dark:border-primary-border dark:bg-primary/[0.07]">
                    <div className="flex items-center gap-3">
                        <div className="flex size-9 items-center justify-center rounded-xl border border-primary-border bg-primary-soft text-primary">
                            <Truck className="size-5" />
                        </div>
                        <div>
                            <h4 className="text-[14px] font-semibold text-foreground">
                                {t("driverFleetTitle")}
                            </h4>
                            <p className="text-[12px] text-slate-gray">
                                {t("driverFleetDesc")}
                            </p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 pt-1">
                        <FormField
                            control={form.control}
                            name="licencePlate"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>
                                        {t("licencePlateLabel")}{" "}
                                        <span className="text-primary">*</span>
                                    </FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="e.g. AA-3-B12345"
                                            className="h-10 rounded-[10px] font-mono uppercase tracking-wider"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                        <FormField
                            control={form.control}
                            name="vehicleDesc"
                            render={({ field }) => (
                                <FormItem>
                                    <FormLabel>
                                        {t("vehicleModelLabel")}
                                    </FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder={t(
                                                "vehicleModelPlaceholder",
                                            )}
                                            className="h-10 rounded-[10px]"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                            )}
                        />
                    </div>

                    <div className="rounded-xl border border-hairline bg-card/70 px-3.5 py-2.5 text-[12px] text-slate-gray flex items-center justify-between">
                        <span>
                            {t("driverPortalNotice")}
                            <span className="font-semibold text-foreground">
                                /driver
                            </span>
                            .
                        </span>
                    </div>
                </div>
            ) : null}
        </>
    );
}
