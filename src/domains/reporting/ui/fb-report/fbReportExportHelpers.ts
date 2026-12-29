import type {
    FbReportData,
    FbReportItemOrderInstance,
    FbReportSoldItem,
    FbReportStockVarianceRow,
} from "@/context/services/managerReportsApi";

export type FbPdfSectionKey =
    | "overview"
    | "variance"
    | "items"
    | "volumes"
    | "audit";

export const FB_ITEMS_PER_PAGE = 18;
export const FB_VARIANCE_PER_PAGE = 14;
export const FB_AUDIT_PER_PAGE = 18;

export type FbReportPageDescriptor =
    | { kind: "overview" }
    | {
          kind: "variance";
          chunkIndex: number;
          rows: FbReportStockVarianceRow[];
          startOffset: number;
          showDriversAndWaste: boolean;
      }
    | {
          kind: "items";
          chunkIndex: number;
          rows: FbReportSoldItem[];
          startOffset: number;
      }
    | { kind: "volumes" }
    | {
          kind: "audit";
          chunkIndex: number;
          rows: FbReportItemOrderInstance[];
          startOffset: number;
      };

function chunkArray<T>(rows: T[], size: number): T[][] {
    if (rows.length === 0) return [[]];
    const chunks: T[][] = [];
    for (let i = 0; i < rows.length; i += size) {
        chunks.push(rows.slice(i, i + size));
    }
    return chunks;
}

export function formatFbMoney(
    val: string | number | undefined,
    currency = "ETB",
): string {
    const num = Number(val ?? 0);
    const safe = Number.isFinite(num) ? num : 0;
    return `${currency} ${safe.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
}

export function formatFbNum(
    val: string | number | undefined,
    decimals = 2,
): string {
    const num = Number(val ?? 0);
    const safe = Number.isFinite(num) ? num : 0;
    return safe.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
    });
}

export function filterFbReportData(
    data: FbReportData,
    category: string,
    dateFilter: string,
): {
    soldItems: FbReportSoldItem[];
    orderInstances: FbReportItemOrderInstance[];
} {
    const soldItems = data.soldItems ?? [];
    const orders = data.orderInstances ?? [];
    const catActive = Boolean(category) && category.toLowerCase() !== "all";

    const filteredSold = catActive
        ? soldItems.filter(
              i => i.categoryName.toLowerCase() === category.toLowerCase(),
          )
        : soldItems;

    const filteredOrders = orders.filter(o => {
        if (
            catActive &&
            o.categoryName.toLowerCase() !== category.toLowerCase()
        ) {
            return false;
        }
        if (dateFilter && !o.confirmedAt.startsWith(dateFilter)) {
            return false;
        }
        return true;
    });

    return {
        soldItems: filteredSold,
        orderInstances: filteredOrders,
    };
}

export function buildFbReportPages(params: {
    data: FbReportData;
    sections: Record<FbPdfSectionKey, boolean>;
    filteredSoldItems: FbReportSoldItem[];
    filteredOrders: FbReportItemOrderInstance[];
}): FbReportPageDescriptor[] {
    const { data, sections, filteredSoldItems, filteredOrders } = params;
    const pages: FbReportPageDescriptor[] = [];

    if (sections.overview) {
        pages.push({ kind: "overview" });
    }

    if (sections.variance) {
        const varianceRows = data.stockVariance ?? [];
        const chunks = chunkArray(varianceRows, FB_VARIANCE_PER_PAGE);
        chunks.forEach((rows, idx) => {
            pages.push({
                kind: "variance",
                chunkIndex: idx,
                rows,
                startOffset: idx * FB_VARIANCE_PER_PAGE,
                showDriversAndWaste: idx === 0,
            });
        });
    }

    if (sections.items) {
        const chunks = chunkArray(filteredSoldItems, FB_ITEMS_PER_PAGE);
        chunks.forEach((rows, idx) => {
            pages.push({
                kind: "items",
                chunkIndex: idx,
                rows,
                startOffset: idx * FB_ITEMS_PER_PAGE,
            });
        });
    }

    if (sections.volumes) {
        pages.push({ kind: "volumes" });
    }

    if (sections.audit) {
        const chunks = chunkArray(filteredOrders, FB_AUDIT_PER_PAGE);
        chunks.forEach((rows, idx) => {
            pages.push({
                kind: "audit",
                chunkIndex: idx,
                rows,
                startOffset: idx * FB_AUDIT_PER_PAGE,
            });
        });
    }

    if (pages.length === 0) {
        pages.push({ kind: "overview" });
    }

    return pages;
}
