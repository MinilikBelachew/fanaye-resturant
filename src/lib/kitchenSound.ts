export type KitchenSoundPreset =
    | "chime"
    | "loud_bell"
    | "double_ding"
    | "urgent_pulse"
    | "mega_siren"
    | "triple_gong";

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
    {
        id: "mega_siren",
        label: "Mega Kitchen Siren",
        description:
            "Maximum-volume 3-pulse klaxon alarm built for loud, busy kitchens.",
        badge: "Very Loud",
    },
    {
        id: "triple_gong",
        label: "Heavy Service Gong",
        description:
            "Booming 3-strike metallic gong with piercing high overtones.",
        badge: "Very Loud",
    },
];

let sharedAudioCtx: AudioContext | null = null;

export function getSharedAudioContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (sharedAudioCtx && sharedAudioCtx.state !== "closed") {
        if (sharedAudioCtx.state === "suspended") {
            void sharedAudioCtx.resume().catch(() => {});
        }
        return sharedAudioCtx;
    }
    const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
    if (!AudioCtx) return null;
    sharedAudioCtx = new AudioCtx();
    return sharedAudioCtx;
}

function playTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    destination: AudioNode = ctx.destination,
) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(peakGain, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain);
    gain.connect(destination);
    osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
    };
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
}

/** Creates a brickwall compressor + master boost so loud presets maximize speaker output without clipping. */
function createLoudBus(ctx: AudioContext, cleanupAfterSec = 1.2): AudioNode {
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-10, ctx.currentTime);
    compressor.knee.setValueAtTime(6, ctx.currentTime);
    compressor.ratio.setValueAtTime(12, ctx.currentTime);
    compressor.attack.setValueAtTime(0.002, ctx.currentTime);
    compressor.release.setValueAtTime(0.12, ctx.currentTime);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(1.35, ctx.currentTime);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);
    setTimeout(() => {
        compressor.disconnect();
        masterGain.disconnect();
    }, cleanupAfterSec * 1000);
    return compressor;
}

export function playKitchenNewOrderChime(preset: KitchenSoundPreset = "chime") {
    if (typeof window === "undefined") return;
    try {
        const ctx = getSharedAudioContext();
        if (!ctx) return;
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

        if (preset === "mega_siren") {
            const bus = createLoudBus(ctx);
            [0, 0.26, 0.52].forEach(offset => {
                playTone(ctx, 987.77, now + offset, 0.22, "square", 0.65, bus);
                playTone(
                    ctx,
                    1480.0,
                    now + offset,
                    0.22,
                    "sawtooth",
                    0.55,
                    bus,
                );
                playTone(ctx, 2217.46, now + offset, 0.2, "square", 0.45, bus);
                playTone(
                    ctx,
                    2960.0,
                    now + offset + 0.06,
                    0.16,
                    "triangle",
                    0.4,
                    bus,
                );
            });
            return;
        }

        if (preset === "triple_gong") {
            const bus = createLoudBus(ctx);
            [0, 0.24, 0.48].forEach(offset => {
                playTone(ctx, 587.33, now + offset, 0.6, "sawtooth", 0.55, bus);
                playTone(ctx, 1174.66, now + offset, 0.55, "square", 0.55, bus);
                playTone(ctx, 1760.0, now + offset, 0.5, "square", 0.48, bus);
                playTone(
                    ctx,
                    2637.02,
                    now + offset,
                    0.45,
                    "triangle",
                    0.45,
                    bus,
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
