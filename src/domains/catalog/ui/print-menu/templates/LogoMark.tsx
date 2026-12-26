import { useTranslations } from "next-intl";
import { GoldenClocheLogo } from "@/components/common/GoldenClocheLogo";

export default function LogoMark({
    showLogo,
    logoUrl,
    size = 56,
    className = "",
}: {
    showLogo: boolean;
    logoUrl: string | null;
    size?: number;
    className?: string;
}) {
    const t = useTranslations("printMenuStudio");
    if (!showLogo) return null;
    return (
        <div
            className={`flex shrink-0 items-center justify-center overflow-hidden ${className}`}
            style={{ width: size, height: size }}
        >
            {logoUrl ? (
                <img
                    src={logoUrl}
                    alt={t("logoAlt")}
                    className="size-full object-contain"
                    crossOrigin="anonymous"
                />
            ) : (
                <GoldenClocheLogo className="size-full" size={size} />
            )}
        </div>
    );
}
