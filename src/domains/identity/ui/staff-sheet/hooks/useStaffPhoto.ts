import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useUploadMenuImageMutation } from "@/context/services/menuApi";
import { filePublicUrl } from "@/domains/catalog/application/menuImages";
import { toast } from "@/lib/toast";
import { type StaffFormValues } from "@/lib/validators/staff";
import type { UseFormReturn } from "react-hook-form";
export function useStaffPhoto(form: UseFormReturn<StaffFormValues>) {
    const t = useTranslations("managerStaff");
    const [uploadPhoto, { isLoading: uploadingPhoto }] =
        useUploadMenuImageMutation();
    const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        return () => {
            if (photoPreviewUrl?.startsWith("blob:")) {
                URL.revokeObjectURL(photoPreviewUrl);
            }
        };
    }, [photoPreviewUrl]);

    const handlePhotoFileChange = (
        event: React.ChangeEvent<HTMLInputElement>,
    ) => {
        const file = event.target.files?.[0];
        if (!file) return;
        void (async () => {
            try {
                const uploaded = await uploadPhoto(file).unwrap();
                form.setValue("photoId", uploaded.file.id, {
                    shouldDirty: true,
                });
                setPhotoPreviewUrl(
                    filePublicUrl(uploaded.file.path) ||
                        URL.createObjectURL(file),
                );
                toast.success(t("staffPhoto") || "Photo uploaded successfully");
            } catch (err) {
                toast.fromUnknown(err, t("photoUploadError"));
            }
        })();
        event.target.value = "";
    };

    return {
        photoPreviewUrl,
        setPhotoPreviewUrl,
        uploadingPhoto,
        handlePhotoFileChange,
    };
}
