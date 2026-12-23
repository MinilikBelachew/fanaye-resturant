import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function DeleteStaffDialog({
    name,
    saving,
    onCancel,
    handleDelete,
}: {
    name: string;
    saving: boolean;
    onCancel: () => void;
    handleDelete: () => Promise<void>;
}) {
    const t = useTranslations("managerStaff");
    const tCommon = useTranslations("common");
    return (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-[2px] p-4 animate-in fade-in">
            <div
                className="fixed inset-0"
                onClick={() => !saving && onCancel()}
            />
            <div className="relative z-10 w-full max-w-sm rounded-[20px] border border-hairline bg-white dark:bg-card p-6 shadow-2xl animate-in zoom-in-95">
                <div className="flex items-start gap-3 mb-4">
                    <div className="size-10 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                        <Trash2 className="size-5" />
                    </div>
                    <div className="flex-1">
                        <h3 className="font-bold text-[16px] text-foreground">
                            {t("deleteStaffTitle")}
                        </h3>
                        <p className="text-[12px] text-slate-gray mt-0.5">
                            {name}
                        </p>
                    </div>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={() => onCancel()}
                        className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                <p className="text-[13px] text-slate-gray leading-relaxed mb-6">
                    {t("deleteStaffConfirmMsg", {
                        name: name,
                    })}
                </p>

                <div className="flex items-center justify-end gap-2.5">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={saving}
                        onClick={() => onCancel()}
                        className="h-9 rounded-xl text-[13px]"
                    >
                        {tCommon("cancel")}
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        disabled={saving}
                        onClick={() => void handleDelete()}
                        className="h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold gap-1.5 shadow-sm"
                    >
                        {saving ? (
                            <>
                                <RestorchSpinner className="size-3.5 " />
                                <span>{t("deleting")}</span>
                            </>
                        ) : (
                            <>
                                <Trash2 className="size-3.5" />
                                <span>{t("deleteStaffButton")}</span>
                            </>
                        )}
                    </Button>
                </div>
            </div>
        </div>
    );
}
