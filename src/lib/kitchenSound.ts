export type KitchenSoundPreset =
    | "chime"
    | "loud_bell"
    | "double_ding"
    | "urgent_pulse";

export const KITCHEN_SOUND_PRESETS: Array<{
    id: KitchenSoundPreset;
    label: string;
    description: string;
    badge?: string;
}> = [
    {
        id: "chime",
        label: "Classic Chime",
        description: "Crisp 3-note ascending triangle chime (default).",
    },
    {
        id: "loud_bell",
        label: "Loud Kitchen Bell",
        description:
            "High-volume double-strike metallic bell that cuts through noisy kitchens.",
        badge: "Loud",
    },
    {
        id: "double_ding",
        label: "Double Service Ding",
        description: "Clear, punchy two-tone counter pass bell.",
    },
    {
        id: "urgent_pulse",
        label: "Urgent Triple Alert",
        description: "Sharp 3-burst attention tone for busy rush hours.",
    },
];

function playTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
}

export function playKitchenNewOrderChime(preset: KitchenSoundPreset = "chime") {
    if (typeof window === "undefined") return;
    try {
        const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext })
                .webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;

        if (preset === "loud_bell") {
            // Two loud metallic bell strikes with overtones
            [0, 0.28].forEach(offset => {
                playTone(ctx, 1046.5, now + offset, 0.55, "square", 0.45);
                playTone(ctx, 1567.98, now + offset, 0.5, "sawtooth", 0.3);
                playTone(ctx, 2093.0, now + offset, 0.45, "triangle", 0.35);
            });
            return;
        }

        if (preset === "double_ding") {
            playTone(ctx, 880, now, 0.35, "sine", 0.38);
            playTone(ctx, 1318.51, now + 0.16, 0.45, "sine", 0.4);
            return;
        }

        if (preset === "urgent_pulse") {
            [740, 987.77, 1318.51].forEach((freq, i) => {
                playTone(ctx, freq, now + i * 0.14, 0.22, "sawtooth", 0.32);
                playTone(
                    ctx,
                    freq * 1.5,
                    now + i * 0.14,
                    0.18,
                    "triangle",
                    0.25,
                );
            });
            return;
        }

        // Default: Classic 3-note ascending chime
        [523.25, 659.25, 783.99].forEach((freq, i) => {
            playTone(ctx, freq, now + i * 0.12, 0.35, "triangle", 0.18);
        });
    } catch {
        // Ignore browser autoplay restrictions
    }
}
