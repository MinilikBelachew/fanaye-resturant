import { Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";

export default function StaffSheetFooter({
    isEditMode,
    saving,
    submitting,
    onClose,
    onDelete,
}: {
    isEditMode: boolean;
    saving: boolean;
    submitting: boolean;
    onClose: () => void;
    onDelete: () => void;
}) {
    const t = useTranslations("managerStaff");
    const tCommon = useTranslations("common");
    return (
        <div className="flex shrink-0 items-center justify-between border-t border-hairline bg-white p-4 dark:bg-card">
            {isEditMode ? (
                <button
                    type="button"
                    onClick={onDelete}
                    className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                >
                    <Trash2 className="size-4" />
                    {t("remove")}
                </button>
            ) : (
                <div />
            )}
            <div className="flex items-center gap-2">
                <Button
                    type="button"
                    variant="outline"
                    onClick={onClose}
                    className="rounded-full text-[13px]"
                >
                    {tCommon("cancel")}
                </Button>
                <Button
                    type="submit"
                    form="staff-form"
                    disabled={saving || submitting}
                    className="rounded-full px-5 text-[13px] font-semibold"
                >
                    {saving
                        ? t("saving")
                        : isEditMode
                          ? t("saveChanges")
                          : t("registerStaff")}
                </Button>
            </div>
        </div>
    );
}
