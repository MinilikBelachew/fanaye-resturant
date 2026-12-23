import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { StaffScheduleSectionProps } from "../types/staffSheet.types";

export default function CreateShiftForm({
    rosterMode,
    t,
    tCommon,
    showNewShift,
    setShowNewShift,
    shiftForm,
    onCreateShift,
    creatingShift,
}: Pick<
    StaffScheduleSectionProps,
    | "rosterMode"
    | "t"
    | "tCommon"
    | "showNewShift"
    | "setShowNewShift"
    | "shiftForm"
    | "onCreateShift"
    | "creatingShift"
>) {
    return (
        <>
            {!rosterMode && showNewShift ? (
                <div className="space-y-2.5 rounded-xl border border-dashed border-hairline bg-card/60 p-3.5">
                    <div className="flex items-center justify-between">
                        <p className="text-[12px] font-semibold text-foreground">
                            {t("createShiftTitle")}
                        </p>
                        <span className="text-[11px] text-slate-gray">
                            {t("createShiftHint")}
                        </span>
                    </div>
                    <div>
                        <label className="sr-only">{t("shiftNameSr")}</label>
                        <Input
                            placeholder={t("shiftNamePlaceholder")}
                            className="h-9 text-[13px] bg-white dark:bg-card"
                            value={shiftForm.watch("name")}
                            onChange={e =>
                                shiftForm.setValue("name", e.target.value, {
                                    shouldValidate: true,
                                })
                            }
                        />
                        {shiftForm.formState.errors.name ? (
                            <p className="mt-1 text-[11px] text-red-500">
                                {shiftForm.formState.errors.name.message}
                            </p>
                        ) : null}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                        <div>
                            <label className="text-[11px] font-medium text-slate-gray">
                                {t("startTime")}
                            </label>
                            <Input
                                type="time"
                                className="h-9 text-[13px] bg-white dark:bg-card"
                                value={shiftForm.watch("startLocalTime")}
                                onChange={e =>
                                    shiftForm.setValue(
                                        "startLocalTime",
                                        e.target.value,
                                        {
                                            shouldValidate: true,
                                        },
                                    )
                                }
                            />
                            {shiftForm.formState.errors.startLocalTime ? (
                                <p className="mt-1 text-[11px] text-red-500">
                                    {
                                        shiftForm.formState.errors
                                            .startLocalTime.message
                                    }
                                </p>
                            ) : null}
                        </div>
                        <div>
                            <label className="text-[11px] font-medium text-slate-gray">
                                {t("endTime")}
                            </label>
                            <Input
                                type="time"
                                className="h-9 text-[13px] bg-white dark:bg-card"
                                value={shiftForm.watch("endLocalTime")}
                                onChange={e =>
                                    shiftForm.setValue(
                                        "endLocalTime",
                                        e.target.value,
                                        {
                                            shouldValidate: true,
                                        },
                                    )
                                }
                            />
                            {shiftForm.formState.errors.endLocalTime ? (
                                <p className="mt-1 text-[11px] text-red-500">
                                    {
                                        shiftForm.formState.errors.endLocalTime
                                            .message
                                    }
                                </p>
                            ) : null}
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 text-[12px]"
                            onClick={() => setShowNewShift(false)}
                        >
                            {tCommon("cancel")}
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            className="h-8 text-[12px]"
                            disabled={creatingShift}
                            onClick={shiftForm.handleSubmit(
                                values => void onCreateShift(values),
                            )}
                        >
                            {creatingShift ? t("saving") : t("saveShift")}
                        </Button>
                    </div>
                </div>
            ) : null}
        </>
    );
}
