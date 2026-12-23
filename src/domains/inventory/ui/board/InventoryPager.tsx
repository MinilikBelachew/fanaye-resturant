import { useTranslations } from "next-intl";

export function InventoryPager({
    page,
    pages,
    setPage,
}: {
    page: number;
    pages: number;
    setPage: (page: number) => void;
}) {
    const t = useTranslations("inventory");
    if (pages <= 1 && page === 1) return null;
    return (
        <nav className="flex items-center justify-end gap-3 py-2 text-sm">
            <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage(page - 1)}
            >
                {t("prev")}
            </button>
            <span>
                {page} / {Math.max(1, pages)}
            </span>
            <button
                type="button"
                disabled={page >= pages}
                onClick={() => setPage(page + 1)}
            >
                {t("next")}
            </button>
        </nav>
    );
}
