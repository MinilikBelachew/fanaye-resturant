import { Camera, Check, Trash2, Upload, User } from "lucide-react";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import type { StaffPersonalSectionProps } from "../types/staffSheet.types";

export default function StaffPhotoUpload({
    t,
    isAmharic,
    photoPreviewUrl,
    nameValue,
    uploadingPhoto,
    handlePhotoFileChange,
    form,
    setPhotoPreviewUrl,
}: Pick<
    StaffPersonalSectionProps,
    | "t"
    | "isAmharic"
    | "photoPreviewUrl"
    | "nameValue"
    | "uploadingPhoto"
    | "handlePhotoFileChange"
    | "form"
    | "setPhotoPreviewUrl"
>) {
    return (
        <>
            <div className="rounded-2xl border border-hairline bg-gradient-to-br from-card to-secondary/30 p-4 shadow-2xs transition-all">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
                    <div className="relative group shrink-0">
                        <div className="relative size-20 sm:size-24 overflow-hidden rounded-2xl border-2 border-hairline/80 bg-secondary/50 shadow-xs transition-all duration-200 group-hover:border-primary/50 group-hover:shadow-md">
                            {photoPreviewUrl ? (
                                <img
                                    src={photoPreviewUrl}
                                    alt={nameValue || "Staff"}
                                    className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                            ) : (
                                <div className="flex size-full flex-col items-center justify-center gap-1 text-slate-gray">
                                    <User className="size-8 stroke-[1.5] text-slate-400 dark:text-slate-500" />
                                    <span className="text-[10px] font-medium text-muted-foreground">
                                        {isAmharic ? "ፎቶ የለም" : "No photo"}
                                    </span>
                                </div>
                            )}

                            {uploadingPhoto && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 backdrop-blur-xs text-white">
                                    <RestorchSpinner className="size-6 text-primary" />
                                    <span className="text-[10px] font-medium tracking-tight">
                                        {t("uploadingPhoto")}
                                    </span>
                                </div>
                            )}

                            {!uploadingPhoto && (
                                <label className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-1 bg-black/45 backdrop-blur-[2px] opacity-0 transition-opacity duration-200 group-hover:opacity-100 text-white">
                                    <Camera className="size-5" />
                                    <span className="text-[10px] font-semibold">
                                        {photoPreviewUrl
                                            ? t("replacePhoto")
                                            : t("uploadPhoto")}
                                    </span>
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp,image/gif"
                                        className="sr-only"
                                        disabled={uploadingPhoto}
                                        onChange={handlePhotoFileChange}
                                    />
                                </label>
                            )}
                        </div>

                        {photoPreviewUrl && !uploadingPhoto && (
                            <div className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xs ring-2 ring-card">
                                <Check className="size-3 stroke-[2.5]" />
                            </div>
                        )}
                    </div>

                    <div className="min-w-0 flex-1 text-center sm:text-left space-y-2">
                        <div>
                            <div className="flex items-center justify-center sm:justify-start gap-2">
                                <p className="text-[13px] font-semibold text-foreground">
                                    {t("staffPhoto")}
                                </p>
                                {photoPreviewUrl ? (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                                        <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                        {isAmharic
                                            ? "ፎቶ ተጭኗል"
                                            : "Photo uploaded"}
                                    </span>
                                ) : (
                                    <span className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                                        {isAmharic ? "አማራጭ" : "Optional"}
                                    </span>
                                )}
                            </div>
                            <p className="text-[12px] text-muted-foreground mt-0.5">
                                {t("staffPhotoHint")} · JPG, PNG, WEBP (Max 5MB)
                            </p>
                        </div>

                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-hairline bg-card px-3 text-[12px] font-medium text-foreground shadow-xs transition-colors hover:bg-secondary/70 hover:border-border">
                                <Upload className="size-3.5 text-primary" />
                                <span>
                                    {uploadingPhoto
                                        ? t("uploadingPhoto")
                                        : photoPreviewUrl
                                          ? t("replacePhoto")
                                          : t("uploadPhoto")}
                                </span>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp,image/gif"
                                    className="sr-only"
                                    disabled={uploadingPhoto}
                                    onChange={handlePhotoFileChange}
                                />
                            </label>

                            {photoPreviewUrl ? (
                                <button
                                    type="button"
                                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-hairline bg-card px-3 text-[12px] font-medium text-rose-600 dark:text-rose-400 transition-colors hover:bg-rose-500/10 hover:border-rose-200 dark:hover:border-rose-900/50"
                                    onClick={() => {
                                        form.setValue("photoId", "", {
                                            shouldDirty: true,
                                        });
                                        setPhotoPreviewUrl(null);
                                    }}
                                >
                                    <Trash2 className="size-3.5" />
                                    <span>{t("removePhoto")}</span>
                                </button>
                            ) : null}
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
