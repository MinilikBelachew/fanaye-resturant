import type { useTranslations } from "next-intl";
import type { ButcheryMenuItem } from "@/context/services/butcheryApi";
import {
    filePublicUrl,
    IMAGE_KEY_TO_URL,
    imageForDish,
} from "@/domains/catalog/application/menuImages";

export type TButchery = ReturnType<typeof useTranslations<"butchery">>;

export type ButcheryTab = "tables" | "takeaway" | "kitchen" | "cash";
export type ButcheryChannel = "kitchen" | "takeaway";

export interface ButcheryCartLine {
    item: ButcheryMenuItem;
    quantity: number;
    note: string;
}

export interface TransferCaptureValue {
    bankProvider: string;
    referenceNumber: string;
    receiptImageUrl: string;
}

export function resolveButcheryItemImage(
    item: ButcheryMenuItem,
): string | undefined {
    return (
        filePublicUrl(item.imagePath) ||
        (item.imageKey ? IMAGE_KEY_TO_URL[item.imageKey] : undefined) ||
        imageForDish(item.name)
    );
}
