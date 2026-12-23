import { User, X } from "lucide-react";
import { useTranslations } from "next-intl";

export default function StaffSheetHeader({
    isEditMode,
    name,
    onClose,
}: {
    isEditMode: boolean;
    name: string;
    onClose: () => void;
}) {
    const t = useTranslations("managerStaff");
    return (
        <div className="flex shrink-0 items-center justify-between border-b border-hairline px-6 py-4">
            <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-full bg-muted text-foreground">
                    <User className="size-5" />
                </div>
                <div>
                    <h2 className="text-[17px] font-semibold text-foreground">
                        {isEditMode ? t("editTitle") : t("addTitle")}
                    </h2>
                    <p className="text-[13px] text-slate-gray">
                        {isEditMode
                            ? t("editSubtitle", {
                                  name: name,
                              })
                            : t("addSubtitle")}
                    </p>
                </div>
            </div>
            <button
                type="button"
                onClick={onClose}
                className="flex size-8 items-center justify-center rounded-full text-slate-gray hover:bg-secondary"
            >
                <X className="size-4" />
            </button>
        </div>
    );
}
