import { ImagePlus, Upload } from "lucide-react";
import { formatEtb } from "@/lib/money";
import { type MenuItemEditorState } from "./useMenuItemEditor";

export default function MenuItemImage({
    editor,
}: {
    editor: MenuItemEditorState;
}) {
    const {
        t,
        uploading,
        name,
        price,
        stationLabel,
        effectiveImage,
        onPickUpload,
        clearImage,
    } = editor;
    return (
        <div className="space-y-2.5">
            <label className="text-[13px] font-medium text-foreground">
                {t("dishPhoto")}
            </label>
            <p className="text-[12px] text-slate-gray">{t("dishPhotoHint")}</p>

            <div className="overflow-hidden rounded-[14px] border border-hairline bg-surface-ivory">
                <div className="relative aspect-[16/10] bg-secondary/40">
                    {effectiveImage ? (
                        <>
                            <img
                                src={effectiveImage}
                                alt={name || t("dishPreview")}
                                className="size-full object-cover"
                            />
                            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-black/55 to-transparent p-3 pt-10">
                                <div className="min-w-0">
                                    <p className="truncate text-[13px] font-semibold text-white">
                                        {name || t("itemName")}
                                    </p>
                                    <p className="text-[12px] text-white/85">
                                        {formatEtb(Number(price) || 0)} ·{" "}
                                        {stationLabel}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={clearImage}
                                    className="shrink-0 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-foreground"
                                >
                                    {t("remove")}
                                </button>
                            </div>
                        </>
                    ) : (
                        <label className="flex size-full cursor-pointer flex-col items-center justify-center gap-2 px-4 text-center transition-colors hover:bg-secondary/60">
                            <span className="flex size-12 items-center justify-center rounded-full border border-dashed border-brand-border bg-brand-soft text-brand">
                                {uploading ? (
                                    <Upload className="size-5 animate-pulse" />
                                ) : (
                                    <ImagePlus className="size-5" />
                                )}
                            </span>
                            <span className="text-[13px] font-medium text-foreground">
                                {uploading
                                    ? t("uploading")
                                    : t("clickToUpload")}
                            </span>
                            <span className="text-[11px] text-slate-gray">
                                {t("uploadHint")}
                            </span>
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/gif"
                                className="sr-only"
                                disabled={uploading}
                                onChange={event => {
                                    const file =
                                        event.target.files?.[0] ?? null;
                                    void onPickUpload(file);
                                }}
                            />
                        </label>
                    )}
                </div>
                {effectiveImage ? (
                    <div className="border-t border-hairline bg-card px-3 py-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 text-[12px] font-medium text-brand">
                            <Upload className="size-3.5" />
                            {t("replacePhoto")}
                            <input
                                type="file"
                                accept="image/jpeg,image/png,image/gif"
                                className="sr-only"
                                disabled={uploading}
                                onChange={event => {
                                    const file =
                                        event.target.files?.[0] ?? null;
                                    void onPickUpload(file);
                                }}
                            />
                        </label>
                    </div>
                ) : null}
            </div>
        </div>
    );
}
