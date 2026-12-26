import { QrCodeSvg } from "@/components/common/QrCodeSvg";
import { formatEtb } from "@/lib/money";
import { Heart, Leaf, UtensilsCrossed } from "lucide-react";
import { useTranslations } from "next-intl";
import LogoMark from "./LogoMark";
import {
    type PrintMenuCategory,
    type PrintMenuTemplateProps,
    itemImage,
} from "./printMenu";

function PlateCategoryBlock({
    category,
    ink,
    maxItems = 5,
}: {
    category: PrintMenuCategory;
    ink: string;
    maxItems?: number;
}) {
    const items = category.items.slice(0, maxItems);
    return (
        <section style={{ minWidth: 0, marginBottom: 14 }}>
            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 8,
                }}
            >
                <div
                    style={{
                        width: 22,
                        height: 22,
                        borderRadius: 999,
                        border: `1px solid ${ink}66`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                    }}
                >
                    <UtensilsCrossed
                        style={{ width: 11, height: 11, color: ink }}
                    />
                </div>
                <h3
                    style={{
                        margin: 0,
                        fontFamily: "ui-serif, Georgia, serif",
                        fontSize: 12,
                        fontWeight: 700,
                        letterSpacing: "0.18em",
                        textTransform: "uppercase",
                        color: ink,
                    }}
                >
                    {category.name}
                </h3>
            </div>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {items.map(item => (
                    <li key={item.id} style={{ marginBottom: 5 }}>
                        <div
                            style={{
                                display: "flex",
                                alignItems: "baseline",
                                gap: 6,
                                fontSize: 11,
                                color: ink,
                            }}
                        >
                            <span
                                style={{
                                    fontWeight: 600,
                                    maxWidth: "58%",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {item.name}
                            </span>
                            <span
                                style={{
                                    flex: 1,
                                    borderBottom: `1px dotted ${ink}44`,
                                    marginBottom: 2,
                                    minWidth: 10,
                                }}
                            />
                            <span
                                style={{
                                    fontWeight: 700,
                                    fontVariantNumeric: "tabular-nums",
                                    fontSize: 11,
                                    flexShrink: 0,
                                }}
                            >
                                {formatEtb(Number(item.price)).replace(
                                    /^ETB\s?/,
                                    "",
                                )}
                            </span>
                        </div>
                    </li>
                ))}
            </ul>
        </section>
    );
}

/** Elegant single-page “Tell & Plate” style bakery / dining menu. */
export function BreakfastMenuSheet({
    title,
    subtitle,
    showLogo,
    logoUrl,
    categories,
    showImages,
    showQrCode,
    qrUrl,
    tableLabel,
}: PrintMenuTemplateProps) {
    const t = useTranslations("printMenuStudio");
    const cream = "#F2EFE9";
    const ink = "#2C241B";
    const muted = "#8A8178";

    const capped = categories.slice(0, 5).map(cat => ({
        ...cat,
        items: cat.items.slice(0, 5),
    }));
    const leftCats =
        capped.length <= 1
            ? capped
            : capped.slice(0, Math.ceil((capped.length * 3) / 5));
    const rightCats =
        capped.length <= 1
            ? []
            : capped.slice(Math.ceil((capped.length * 3) / 5));

    const photos = capped
        .flatMap(c => c.items)
        .map(itemImage)
        .filter((u): u is string => Boolean(u));
    const topPhoto = showImages ? (photos[0] ?? null) : null;
    const bottomPhoto = showImages ? (photos[1] ?? photos[0] ?? null) : null;

    const brand = title.trim() || t("restaurantFallback");
    const year = new Date().getFullYear();

    return (
        <div
            style={{
                position: "relative",
                height: "100%",
                minHeight: "100%",
                boxSizing: "border-box",
                backgroundColor: cream,
                color: ink,
                fontFamily: "ui-sans-serif, system-ui, sans-serif",
                border: `1px solid ${ink}`,
                outline: `1px solid ${ink}`,
                outlineOffset: 3,
                padding: 14,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
            }}
        >
            {/* Header */}
            <header style={{ textAlign: "center", marginBottom: 10 }}>
                <div
                    style={{
                        width: 40,
                        height: 40,
                        margin: "0 auto 6px",
                        borderRadius: 999,
                        border: `1px solid ${ink}55`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        overflow: "hidden",
                        background: "#fff",
                    }}
                >
                    <LogoMark showLogo={showLogo} logoUrl={logoUrl} size={28} />
                </div>
                <p
                    style={{
                        margin: 0,
                        fontFamily: "ui-serif, Georgia, serif",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: "0.28em",
                        textTransform: "uppercase",
                    }}
                >
                    {brand}
                </p>
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: 8,
                        marginTop: 4,
                    }}
                >
                    <span style={{ width: 28, height: 1, background: muted }} />
                    <span
                        style={{
                            fontSize: 8,
                            letterSpacing: "0.2em",
                            color: muted,
                        }}
                    >
                        {t("establishedPrefix")} {year}
                    </span>
                    <span style={{ width: 28, height: 1, background: muted }} />
                </div>
                <h1
                    style={{
                        margin: "10px 0 0",
                        fontFamily: "ui-serif, Georgia, serif",
                        fontSize: 36,
                        fontWeight: 900,
                        letterSpacing: "0.08em",
                        lineHeight: 1,
                    }}
                >
                    {t("menuHeading")}
                </h1>
                <Leaf
                    style={{
                        width: 14,
                        height: 14,
                        margin: "6px auto 0",
                        color: muted,
                        display: "block",
                    }}
                />
                <p
                    style={{
                        margin: "4px 0 0",
                        fontSize: 9,
                        letterSpacing: "0.22em",
                        textTransform: "uppercase",
                        color: muted,
                    }}
                >
                    {subtitle || t("breakfastSubtitle")}
                </p>
            </header>

            {/* Body: lists + floating photos */}
            <div
                style={{
                    position: "relative",
                    flex: 1,
                    minHeight: 0,
                    display: "grid",
                    gridTemplateColumns: "1.15fr 0.85fr",
                    columnGap: 18,
                }}
            >
                <div style={{ minWidth: 0, zIndex: 1 }}>
                    {leftCats.map(cat => (
                        <PlateCategoryBlock
                            key={cat.name}
                            category={cat}
                            ink={ink}
                            maxItems={5}
                        />
                    ))}
                </div>

                <div
                    style={{
                        position: "relative",
                        minWidth: 0,
                        zIndex: 1,
                    }}
                >
                    {topPhoto ? (
                        <div
                            style={{
                                width: "100%",
                                height: 150,
                                marginBottom: 10,
                                borderRadius:
                                    "50% 42% 48% 52% / 48% 52% 46% 54%",
                                overflow: "hidden",
                                background: "#e8e2d8",
                            }}
                        >
                            <img
                                src={topPhoto}
                                alt=""
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    objectFit: "cover",
                                    display: "block",
                                }}
                            />
                        </div>
                    ) : null}

                    {rightCats.map(cat => (
                        <PlateCategoryBlock
                            key={cat.name}
                            category={cat}
                            ink={ink}
                            maxItems={5}
                        />
                    ))}

                    {bottomPhoto ? (
                        <div style={{ marginTop: 8, position: "relative" }}>
                            <p
                                style={{
                                    margin: "0 0 4px",
                                    fontFamily: "ui-serif, Georgia, serif",
                                    fontStyle: "italic",
                                    fontSize: 13,
                                    color: ink,
                                    textAlign: "center",
                                }}
                            >
                                {t("madeWithLove")}
                                <Heart
                                    style={{
                                        width: 10,
                                        height: 10,
                                        display: "inline",
                                        marginLeft: 4,
                                        color: ink,
                                    }}
                                />
                            </p>
                            <div
                                style={{
                                    width: "92%",
                                    height: 120,
                                    margin: "0 auto",
                                    borderRadius:
                                        "46% 54% 48% 52% / 52% 46% 54% 48%",
                                    overflow: "hidden",
                                    background: "#e8e2d8",
                                }}
                            >
                                <img
                                    src={bottomPhoto}
                                    alt=""
                                    style={{
                                        width: "100%",
                                        height: "100%",
                                        objectFit: "cover",
                                        display: "block",
                                    }}
                                />
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>

            <footer
                style={{
                    marginTop: 8,
                    paddingTop: 8,
                    borderTop: `1px solid ${ink}22`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                }}
            >
                <p
                    style={{
                        margin: 0,
                        fontSize: 9,
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: muted,
                    }}
                >
                    <Heart
                        style={{
                            width: 10,
                            height: 10,
                            display: "inline",
                            marginRight: 4,
                        }}
                    />
                    {tableLabel
                        ? t("thankYouTable", { table: tableLabel })
                        : t("thankYouDefault")}
                </p>
                {showQrCode ? (
                    <div
                        style={{
                            background: "#fff",
                            borderRadius: 8,
                            padding: 3,
                            border: `1px solid ${ink}22`,
                        }}
                    >
                        <QrCodeSvg value={qrUrl} size={42} fgColor="#2C241B" />
                    </div>
                ) : null}
            </footer>
        </div>
    );
}
