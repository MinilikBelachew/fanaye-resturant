import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Eye, EyeOff, KeyRound, Lock, Trash2, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { useStaffActions } from "./useStaffActions";

export default function StaffActionDialogs({
    actions,
}: {
    actions: ReturnType<typeof useStaffActions>;
}) {
    const t = useTranslations("managerStaff");
    const tCommon = useTranslations("common");
    const {
        pinTarget,
        setPinTarget,
        pinValue,
        setPinValue,
        showPinValue,
        setShowPinValue,
        resettingPin,
        passwordTarget,
        setPasswordTarget,
        passwordValue,
        setPasswordValue,
        showPasswordValue,
        setShowPasswordValue,
        resettingPassword,
        deleteTarget,
        setDeleteTarget,
        isDeletingStaff,
        handleSavePin,
        handleSavePassword,
        handleDeleteStaff,
    } = actions;
    return (
        <>
            {/* RESET PIN MODAL DIALOG */}
            {pinTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
                    <div
                        className="fixed inset-0"
                        onClick={() => setPinTarget(null)}
                    />
                    <div className="relative z-10 w-full max-w-sm rounded-[20px] border border-hairline bg-white dark:bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-hairline pb-3 mb-4">
                            <div className="flex items-center gap-2">
                                <div className="size-8 rounded-lg bg-primary-soft text-primary flex items-center justify-center">
                                    <KeyRound className="size-4" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-[15px] text-foreground">
                                        {t("changeStaffPinTitle")}
                                    </h3>
                                    <p className="text-[12px] text-slate-gray">
                                        {pinTarget.name} ({pinTarget.roleLabel})
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPinTarget(null)}
                                className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="space-y-4 text-[13px]">
                            <div className="space-y-1">
                                <label className="font-medium text-foreground">
                                    {t("newNumericPin")}
                                </label>
                                <p className="text-[11.5px] text-slate-gray">
                                    {t("pinModalHint")}
                                </p>
                                <div className="relative mt-1">
                                    <Input
                                        type={
                                            showPinValue ? "text" : "password"
                                        }
                                        maxLength={4}
                                        autoComplete="new-password"
                                        value={pinValue}
                                        onChange={e =>
                                            setPinValue(
                                                e.target.value.replace(
                                                    /\D/g,
                                                    "",
                                                ),
                                            )
                                        }
                                        placeholder={t("pinModalPlaceholder")}
                                        className="h-10 rounded-[10px] pr-10 font-mono tracking-wider text-[15px]"
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPinValue(v => !v)}
                                        className="absolute right-3 top-2.5 z-10 flex size-5 cursor-pointer items-center justify-center text-slate-gray hover:text-foreground transition-colors"
                                        title={
                                            showPinValue
                                                ? t("hidePin")
                                                : t("showPin")
                                        }
                                    >
                                        {showPinValue ? (
                                            <EyeOff className="size-4" />
                                        ) : (
                                            <Eye className="size-4" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setPinTarget(null)}
                                    className="h-9 rounded-xl text-[13px]"
                                >
                                    {tCommon("cancel")}
                                </Button>
                                <Button
                                    type="button"
                                    disabled={
                                        resettingPin || pinValue.length < 4
                                    }
                                    onClick={() => void handleSavePin()}
                                    className="h-9 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-[13px] font-semibold"
                                >
                                    {resettingPin
                                        ? t("saving")
                                        : t("updatePin")}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* RESET PASSWORD MODAL DIALOG */}
            {passwordTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4">
                    <div
                        className="fixed inset-0"
                        onClick={() => setPasswordTarget(null)}
                    />
                    <div className="relative z-10 w-full max-w-sm rounded-[20px] border border-hairline bg-white dark:bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95">
                        <div className="flex items-center justify-between border-b border-hairline pb-3 mb-4">
                            <div className="flex items-center gap-2">
                                <div className="size-8 rounded-lg bg-secondary text-foreground flex items-center justify-center border border-border/60">
                                    <Lock className="size-4" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-[15px] text-foreground">
                                        {t("resetWebPasswordTitle")}
                                    </h3>
                                    <p className="text-[12px] text-slate-gray">
                                        {passwordTarget.name} (
                                        {passwordTarget.roleLabel})
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setPasswordTarget(null)}
                                className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <div className="space-y-4 text-[13px]">
                            <div className="space-y-1">
                                <label className="font-medium text-foreground">
                                    {t("newPasswordLabel")}
                                </label>
                                <p className="text-[11.5px] text-slate-gray">
                                    {t("passwordModalHint")} — Must be at least
                                    8 characters with uppercase, lowercase, and
                                    numbers.
                                </p>
                                <div className="relative mt-1">
                                    <Input
                                        type={
                                            showPasswordValue
                                                ? "text"
                                                : "password"
                                        }
                                        value={passwordValue}
                                        onChange={e =>
                                            setPasswordValue(e.target.value)
                                        }
                                        placeholder={t(
                                            "passwordModalPlaceholder",
                                        )}
                                        className="h-10 rounded-[10px] pr-10"
                                        autoFocus
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setShowPasswordValue(v => !v)
                                        }
                                        className="absolute right-3 top-2.5 z-10 flex size-5 cursor-pointer items-center justify-center text-slate-gray hover:text-foreground transition-colors"
                                        title={
                                            showPasswordValue
                                                ? t("hidePassword")
                                                : t("showPassword")
                                        }
                                    >
                                        {showPasswordValue ? (
                                            <EyeOff className="size-4" />
                                        ) : (
                                            <Eye className="size-4" />
                                        )}
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-2 pt-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setPasswordTarget(null)}
                                    className="h-9 rounded-xl text-[13px]"
                                >
                                    {tCommon("cancel")}
                                </Button>
                                <Button
                                    type="button"
                                    disabled={
                                        resettingPassword ||
                                        passwordValue.length < 8
                                    }
                                    onClick={() => void handleSavePassword()}
                                    className="h-9 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-[13px] font-semibold"
                                >
                                    {resettingPassword
                                        ? t("saving")
                                        : t("updatePassword")}
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* DELETE STAFF CONFIRMATION MODAL */}
            {deleteTarget && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4 animate-in fade-in">
                    <div
                        className="fixed inset-0"
                        onClick={() =>
                            !isDeletingStaff && setDeleteTarget(null)
                        }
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
                                    {deleteTarget.name} (
                                    {deleteTarget.roleLabel})
                                </p>
                            </div>
                            <button
                                type="button"
                                disabled={isDeletingStaff}
                                onClick={() => setDeleteTarget(null)}
                                className="size-7 rounded-full flex items-center justify-center text-slate-gray hover:bg-secondary"
                            >
                                <X className="size-4" />
                            </button>
                        </div>

                        <p className="text-[13px] text-slate-gray leading-relaxed mb-6">
                            {t("deleteStaffConfirmMsg", {
                                name: deleteTarget.name,
                            })}
                        </p>

                        <div className="flex items-center justify-end gap-2.5">
                            <Button
                                type="button"
                                variant="outline"
                                disabled={isDeletingStaff}
                                onClick={() => setDeleteTarget(null)}
                                className="h-9 rounded-xl text-[13px]"
                            >
                                {tCommon("cancel")}
                            </Button>
                            <Button
                                type="button"
                                variant="destructive"
                                disabled={isDeletingStaff}
                                onClick={() => void handleDeleteStaff()}
                                className="h-9 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[13px] font-semibold gap-1.5 shadow-sm"
                            >
                                {isDeletingStaff ? (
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
            )}
        </>
    );
}
