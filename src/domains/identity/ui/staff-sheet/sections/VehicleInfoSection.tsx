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
                                Driver Fleet & Transit Registration
                            </h4>
                            <p className="text-[12px] text-slate-gray">
                                Drivers operate company-wide across all branches
                                for inter-branch stock transfers and warehouse
                                pickups.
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
                                        Licence Plate{" "}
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
                                    <FormLabel>Vehicle Model & Type</FormLabel>
                                    <FormControl>
                                        <Input
                                            placeholder="e.g. Toyota Hilux Van (White)"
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
                            Assigned runs are delivered via the mobile Driver
                            Portal at{" "}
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
