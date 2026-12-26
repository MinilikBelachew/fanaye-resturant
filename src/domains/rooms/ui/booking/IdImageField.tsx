"use client";

import { useRef } from "react";
import { Upload, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { RestorchSpinner } from "@/components/common/RestorchSpinner";
import { Label } from "@/components/ui/label";
import { toast } from "@/lib/toast";

/** Optional guest ID/passport uploader for check-in and reservation forms. */
export default function IdImageField({
    value,
    onChange,
}: {
    value: string;
    onChange: (url: string) => void;
}) {
    const t = useTranslations("rooms");
    const [upload, { isLoading }] = useUploadMenuImageMutation();
    const fileRef = useRef<HTMLInputElement>(null);

    async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const res = await upload(file).unwrap();
            onChange(res.file.path);
            toast.success(t("idUploaded"));
        } catch (err) {
            toast.fromUnknown(err, t("uploadFailed"));
        }
        e.target.value = "";
    }

    const preview = value ? filePublicUrl(value) || value : "";

    return (
        <div className="space-y-1.5">
            <Label className="text-[12px]">
                {t("booking.guestIdLabel")}{" "}
                <span className="text-[11px] text-slate-gray">
                    ({t("optional")})
                </span>
            </Label>
            {preview ? (
                <div className="relative overflow-hidden rounded-xl border border-hairline">
                    <img
                        src={preview}
                        alt={t("booking.guestIdAlt")}
                        className="h-24 w-full object-cover"
                    />
                    <button
                        type="button"
                        onClick={() => onChange("")}
                        className="absolute right-2 top-2 flex size-6 items-center justify-center rounded-full bg-black/50 text-white"
                    >
                        <X className="size-3.5" />
                    </button>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={isLoading}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-dashed border-hairline bg-secondary/40 text-[12px] text-slate-gray hover:border-foreground/30 hover:text-foreground disabled:opacity-50"
                >
                    {isLoading ? (
                        <RestorchSpinner className="size-4" />
                    ) : (
                        <Upload className="size-4" />
                    )}
                    {t("booking.uploadGuestId")}
                </button>
            )}
            <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={onFile}
            />
        </div>
    );
}
