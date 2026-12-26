import { QrCodeSvg } from "@/components/common/QrCodeSvg";
import { formatEtb } from "@/lib/money";
import { Coffee, Heart, Leaf, Star } from "lucide-react";
import { useTranslations } from "next-intl";
import LogoMark from "./LogoMark";
import {
    type PrintMenuCategory,
    type PrintMenuTemplateProps,
    itemImage,
} from "./printMenu";

function AuroraCategoryBlock({
    category,
    ink,
    gold,
    useStars,
    maxItems = 6,
}: {
    category: PrintMenuCategory;
    ink: string;
    gold: string;
    useStars?: boolean;
    maxItems?: number;
}) {
    const items = category.items.slice(0, maxItems);
    return (
        <section style={{ minWidth: 0, breakInside: "avoid" }}>
            <div
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    borderRadius: 999,
                    padding: "5px 16px",
                    backgroundColor: ink,
                    color: "#fff",
                    fontSize: 10,
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    textTransform: "uppercase",
                    marginBottom: 6,
                }}
            >
                {useStars ? (
                    <Star className="size-3" style={{ color: gold }} />
                ) : (
                    <Coffee className="size-3" style={{ color: gold }} />
                )}
                {category.name}
            </div>
            <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
                {items.map(item => (
                    <li key={item.id} style={{ marginBottom: 3 }}>
                        <div
                            style={{
                                display: "flex",
                                alignItems: "baseline",
                                gap: 6,
                                fontSize: 11,
                                color: "#3D2914",
                            }}
                        >
                            {useStars || item.badge ? (
                                <Star
                                    className="size-3"
                                    style={{ color: gold, flexShrink: 0 }}
                                />
                            ) : (
                                <Coffee
                                    className="size-3"
                                    style={{
                                        color: `${ink}66`,
                                        flexShrink: 0,
                                    }}
                                />
                            )}
                            <span
                                style={{
                                    fontWeight: 600,
                                    maxWidth: "55%",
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
                                    borderBottom: `1px dotted ${ink}55`,
                                    margin: "0 4px 2px",
                                    minWidth: 12,
                                }}
                            />
                            <span
                                style={{
                                    fontWeight: 700,
                                    fontVariantNumeric: "tabular-nums",
                                    fontSize: 10,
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

/** Café-style layout matching Aurora reference — stable A4 two-column sheet. */
export function AuroraMenuSheet({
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
    const ink = "#1B4332";
    const gold = "#C4A35A";
    const cream = "#F4EFE4";

    // Keep content short so one A4 page never overflows.
    const capped = categories.slice(0, 4).map(cat => ({
        ...cat,
        items: cat.items.slice(0, 4),
    }));

    const leftCategories =
        capped.length <= 1
            ? capped
            : capped.slice(0, Math.ceil(capped.length / 2));
    const rightCategories =
        capped.length <= 1 ? [] : capped.slice(Math.ceil(capped.length / 2));

    const photos = capped
        .flatMap(c => c.items)
        .map(itemImage)
        .filter((url): url is string => Boolean(url));
    const heroPhoto = showImages ? (photos[0] ?? null) : null;
    const sidePhoto = showImages ? (photos[1] ?? null) : null;

    const brandLine =
        title.trim().split(/\s+/).slice(0, 2).join(" ") ||
        t("restaurantFallback");

    return (
        <div
            style={{
                position: "relative",
                display: "flex",
                flexDirection: "column",
                minHeight: "100%",
                backgroundColor: cream,
                color: "#3D2914",
                fontFamily: "ui-sans-serif, system-ui, sans-serif",
            }}
        >
            {/* Header */}
            <header
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                    gap: 12,
                    marginBottom: 8,
                }}
            >
                <div style={{ flex: 1, minWidth: 0 }}>
                    <p
                        style={{
                            margin: 0,
                            fontSize: 8,
                            fontWeight: 600,
                            letterSpacing: "0.28em",
                            textTransform: "uppercase",
                            color: `${ink}99`,
                        }}
                    >
                        {t("auroraEyebrow")}
                    </p>
                    <div style={{ position: "relative", marginTop: 2 }}>
                        <h1
                            style={{
                                margin: 0,
                                fontFamily: "ui-serif, Georgia, serif",
                                fontSize: 42,
                                lineHeight: 0.88,
                                fontWeight: 900,
                                color: ink,
                            }}
                        >
                            {t("menuHeading")}
                        </h1>
                        <span
                            style={{
                                position: "absolute",
                                left: 36,
                                bottom: -6,
                                fontFamily: "ui-serif, Georgia, serif",
                                fontSize: 24,
                                fontStyle: "italic",
                                color: gold,
                                lineHeight: 1,
                            }}
                        >
                            {t("listHeading")}
                        </span>
                    </div>
                    <p
                        style={{
                            margin: "16px 0 0",
                            fontSize: 10,
                            fontWeight: 500,
                            color: "#3D2914cc",
                        }}
                    >
                        {subtitle || t("auroraSubtitle")}
                    </p>
                </div>

                <div
                    style={{
                        width: 96,
                        flexShrink: 0,
                        textAlign: "center",
                    }}
                >
                    <div
                        style={{
                            width: 64,
                            height: 64,
                            margin: "0 auto",
                            borderRadius: "999px",
                            border: `3px solid ${ink}`,
                            background: "#fff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            overflow: "hidden",
                        }}
                    >
                        <LogoMark
                            showLogo={showLogo}
                            logoUrl={logoUrl}
                            size={42}
                        />
                    </div>
                    <p
                        style={{
                            margin: "4px 0 0",
                            fontSize: 10,
                            fontWeight: 900,
                            letterSpacing: "0.1em",
                            textTransform: "uppercase",
                            color: ink,
                        }}
                    >
                        {brandLine}
                    </p>
                    <p
                        style={{
                            margin: 0,
                            fontSize: 8,
                            fontWeight: 600,
                            letterSpacing: "0.18em",
                            textTransform: "uppercase",
                            color: `${ink}99`,
                        }}
                    >
                        {t("houseDivider")}
                    </p>
                </div>
            </header>

            {/* Stable 2-column body — inline grid avoids preview scale bugs */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr",
                    columnGap: 18,
                    rowGap: 0,
                    alignItems: "start",
                    flex: 1,
                }}
            >
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                        minWidth: 0,
                    }}
                >
                    {leftCategories.map(cat => (
                        <AuroraCategoryBlock
                            key={cat.name}
                            category={cat}
                            ink={ink}
                            gold={gold}
                            maxItems={4}
                        />
                    ))}
                    {sidePhoto ? (
                        <div
                            style={{
                                width: "100%",
                                height: 96,
                                borderRadius: 16,
                                overflow: "hidden",
                                background: "#e7e0d4",
                                marginTop: 2,
                            }}
                        >
                            <img
                                src={sidePhoto}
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
                </div>

                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: 12,
                        minWidth: 0,
                    }}
                >
                    {heroPhoto ? (
                        <div style={{ position: "relative", width: "100%" }}>
                            <div
                                style={{
                                    width: "100%",
                                    height: 132,
                                    borderRadius: 22,
                                    overflow: "hidden",
                                    background: "#e7e0d4",
                                }}
                            >
                                <img
                                    src={heroPhoto}
                                    alt=""
                                    style={{
                                        width: "100%",
                                        height: "100%",
                                        objectFit: "cover",
                                        display: "block",
                                    }}
                                />
                            </div>
                            <div
                                style={{
                                    position: "absolute",
                                    left: -4,
                                    top: 28,
                                    width: 68,
                                    height: 68,
                                    borderRadius: 999,
                                    backgroundColor: ink,
                                    color: "#fff",
                                    display: "flex",
                                    flexDirection: "column",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    textAlign: "center",
                                    fontFamily: "ui-serif, Georgia, serif",
                                    fontSize: 9,
                                    fontStyle: "italic",
                                    lineHeight: 1.15,
                                    boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                                }}
                            >
                                {t("madeWith")}
                                <br />
                                {t("qualityWord")}
                                <Heart
                                    className="size-3"
                                    style={{ color: gold, marginTop: 2 }}
                                />
                            </div>
                        </div>
                    ) : null}

                    {rightCategories.map(cat => (
                        <AuroraCategoryBlock
                            key={cat.name}
                            category={cat}
                            ink={ink}
                            gold={gold}
                            useStars
                            maxItems={4}
                        />
                    ))}
                </div>
            </div>

            {/* Footer */}
            <div
                style={{
                    marginTop: 10,
                    borderRadius: "16px 16px 0 0",
                    backgroundColor: ink,
                    color: "#fff",
                    padding: "8px 12px",
                }}
            >
                <div
                    style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 10,
                            minWidth: 0,
                        }}
                    >
                        <div
                            style={{
                                width: 34,
                                height: 34,
                                borderRadius: 999,
                                border: `1px solid ${gold}88`,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                            }}
                        >
                            <Coffee
                                className="size-4"
                                style={{ color: gold }}
                            />
                        </div>
                        <div style={{ minWidth: 0 }}>
                            <p
                                style={{
                                    margin: 0,
                                    fontSize: 11,
                                    fontWeight: 900,
                                    letterSpacing: "0.04em",
                                    textTransform: "uppercase",
                                }}
                            >
                                {t("auroraCta")}
                            </p>
                            <p
                                style={{
                                    margin: "2px 0 0",
                                    fontSize: 9,
                                    opacity: 0.8,
                                }}
                            >
                                {tableLabel
                                    ? t("seatedAt", { table: tableLabel })
                                    : subtitle || t("scanFromTable")}
                            </p>
                        </div>
                    </div>
                    {showQrCode ? (
                        <div
                            style={{
                                flexShrink: 0,
                                background: "#fff",
                                borderRadius: 12,
                                padding: 6,
                                boxShadow: `0 0 0 2px ${gold}`,
                                textAlign: "center",
                            }}
                        >
                            <QrCodeSvg
                                value={qrUrl}
                                size={54}
                                fgColor="#1B4332"
                            />
                            <div
                                style={{
                                    marginTop: 2,
                                    fontSize: 7,
                                    fontWeight: 900,
                                    letterSpacing: "0.08em",
                                    textTransform: "uppercase",
                                    color: ink,
                                }}
                            >
                                {t("scanToOrder")}
                            </div>
                        </div>
                    ) : null}
                </div>
            </div>

            <div
                style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 8,
                    padding: "6px 0",
                    borderRadius: "0 0 16px 16px",
                    backgroundColor: cream,
                    color: ink,
                    fontSize: 8,
                    fontWeight: 600,
                    letterSpacing: "0.14em",
                    textTransform: "uppercase",
                }}
            >
                <Leaf className="size-2.5" />
                {t("auroraTag1")}
                <Leaf className="size-2.5" />
                {t("auroraTag2")}
                <Leaf className="size-2.5" />
                {t("auroraTag3")}
            </div>
        </div>
    );
}
