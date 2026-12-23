import {
    adminMenuItemToCatalog,
    filePublicUrl,
} from "@/domains/catalog/application/mapAdminMenu";
import type { AdminMenuItem } from "@/domains/catalog/domain/menuApi";

export type PrintMenuTemplateId = "classic" | "aurora" | "breakfast";

export type PrintMenuCategory = {
    name: string;
    items: AdminMenuItem[];
};

export type PrintMenuTemplateProps = {
    title: string;
    subtitle: string;
    showLogo: boolean;
    logoUrl: string | null;
    categories: PrintMenuCategory[];
    showImages: boolean;
    showDescriptions: boolean;
    showQrCode: boolean;
    qrUrl: string;
    qrHeadline: string;
    qrSubtext: string;
    tableLabel?: string | null;
    footerNote: string;
};
export function itemImage(item: AdminMenuItem) {
    const mapped = adminMenuItemToCatalog(item);
    return (
        mapped.image || filePublicUrl(item.imageUrl) || item.imageUrl || null
    );
}
