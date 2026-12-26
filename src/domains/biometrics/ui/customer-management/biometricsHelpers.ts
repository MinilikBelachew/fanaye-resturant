import type {
    CustomerBiometricProfile,
    CustomerVipTier,
} from "@/context/services/biometricsApi";
import { getSharedAudioContext } from "@/lib/kitchenSound";

export type BiometricScanResult = {
    error?: boolean;
    message?: string;
    status?: string;
    matched?: boolean;
    customer?: CustomerBiometricProfile;
    isNewDiningSession?: boolean;
    matchScore?: number;
};

// Synthesizes pleasant acoustic chime on face detection without external audio files
export function playRecognitionChime(isVip: boolean) {
    try {
        const ctx = getSharedAudioContext();
        if (!ctx) return;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.onended = () => {
            osc.disconnect();
            gain.disconnect();
        };
        osc.type = "sine";
        const now = ctx.currentTime;
        if (isVip) {
            osc.frequency.setValueAtTime(587.33, now); // D5
            osc.frequency.setValueAtTime(880, now + 0.12); // A5
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
            osc.start(now);
            osc.stop(now + 0.38);
        } else {
            osc.frequency.setValueAtTime(523.25, now); // C5
            osc.frequency.setValueAtTime(659.25, now + 0.1); // E5
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            osc.start(now);
            osc.stop(now + 0.3);
        }
    } catch {
        // Ignore audio context block if user has not interacted with page
    }
}

type BiometricsTranslate = (
    key: string,
    values?: Record<string, string | number>,
) => string;

// Computes VIP loyalty perks, discount rates, and progression towards next tier
export function getVipPerks(
    tier: CustomerVipTier,
    totalVisits: number,
    t?: BiometricsTranslate,
) {
    if (tier === "VVIP" || totalVisits >= 15) {
        return {
            tierLabel: t ? t("tierVvipTitle") : "tierVvipTitle",
            discountLabel: t ? t("tierVvipDiscount") : "tierVvipDiscount",
            discountPercent: 15,
            badgeColor: "bg-purple-500/20 text-purple-300 border-purple-500/40",
            nextTierText: t ? t("tierVvipMilestone") : "tierVvipMilestone",
            progressPercent: 100,
            highlightText: t ? t("tierVvipPerk") : "tierVvipPerk",
        };
    }
    if (tier === "VIP" || totalVisits >= 5) {
        const remaining = Math.max(0, 15 - totalVisits);
        return {
            tierLabel: t ? t("tierVipTitle") : "tierVipTitle",
            discountLabel: t ? t("tierVipDiscount") : "tierVipDiscount",
            discountPercent: 10,
            badgeColor: "bg-amber-500/20 text-amber-300 border-amber-500/40",
            nextTierText: t
                ? t("tierVipMilestone", { remaining })
                : "tierVipMilestone",
            progressPercent: Math.min(
                100,
                Math.round(((totalVisits - 5) / 10) * 100),
            ),
            highlightText: t ? t("tierVipPerk") : "tierVipPerk",
        };
    }
    const remaining = Math.max(0, 5 - totalVisits);
    return {
        tierLabel: t ? t("tierRegularTitle") : "tierRegularTitle",
        discountLabel: t ? t("tierRegularDiscount") : "tierRegularDiscount",
        discountPercent: 0,
        badgeColor: "bg-blue-500/20 text-blue-300 border-blue-500/40",
        nextTierText: t
            ? t("tierRegularMilestone", { remaining })
            : "tierRegularMilestone",
        progressPercent: Math.min(100, Math.round((totalVisits / 5) * 100)),
        highlightText: t ? t("tierRegularPerk") : "tierRegularPerk",
    };
}
