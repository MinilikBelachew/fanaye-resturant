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

export type KitchenOrderAnnounceLine = {
    quantity: number;
    itemName: string;
};

/** Phonetic hints so TTS reads Ethiopian / short dish names clearly. */
const KITCHEN_NAME_PRONUNCIATION: Array<{ match: RegExp; say: string }> = [
    { match: /\btibs\b/gi, say: "tibs" },
    { match: /\bkitfo\b/gi, say: "kit-fo" },
    { match: /\binjera\b/gi, say: "in-je-ra" },
    { match: /\bshiro\b/gi, say: "shee-ro" },
    { match: /\bfirfir\b/gi, say: "fir-fir" },
    { match: /\bdulet\b/gi, say: "doo-let" },
    { match: /\bkey\s*wot\b/gi, say: "kay wot" },
    { match: /\balicha\b/gi, say: "a-lee-cha" },
    { match: /\bgomen\b/gi, say: "go-men" },
    { match: /\bmisir\b/gi, say: "mi-sir" },
    { match: /\bdoro\b/gi, say: "doro" },
    { match: /\bsega\b/gi, say: "sega" },
    { match: /\bchechebsa\b/gi, say: "che-cheb-sa" },
    { match: /\bfoul\b/gi, say: "fool" },
    { match: /\bayib\b/gi, say: "ay-ib" },
    { match: /\bkurt\b/gi, say: "kurt" },
    { match: /\bsiga\b/gi, say: "siga" },
];

function pronounceKitchenItemName(raw: string): string {
    let name = String(raw || "item").trim() || "item";
    for (const rule of KITCHEN_NAME_PRONUNCIATION) {
        name = name.replace(rule.match, rule.say);
    }
    return name;
}

function pickKitchenVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
    const voices = synth.getVoices();
    if (!voices.length) return null;
    return (
        voices.find(
            v =>
                /^en(-|_)/i.test(v.lang) &&
                /US|GB|AU/i.test(v.lang) &&
                /female|zira|samantha|google/i.test(v.name),
        ) ||
        voices.find(
            v => /^en(-|_)/i.test(v.lang) && /US|GB|AU/i.test(v.lang),
        ) ||
        voices.find(v => /^en/i.test(v.lang)) ||
        null
    );
}

/** Short loud beep so voice cuts through a noisy kitchen. */
function playKitchenVoiceAttentionBeep() {
    try {
        const ctx = getSharedAudioContext();
        if (!ctx) return;
        const bus = createLoudBus(ctx, 0.6);
        const now = ctx.currentTime;
        playTone(ctx, 1480, now, 0.12, "square", 0.7, bus);
        playTone(ctx, 1976, now + 0.1, 0.14, "sawtooth", 0.65, bus);
    } catch {
        // ignore
    }
}

/** Speak item name + quantity for kitchen (browser Speech Synthesis). */
export function speakKitchenNewOrders(
    lines: KitchenOrderAnnounceLine[],
    options?: { maxLines?: number },
) {
    if (typeof window === "undefined") return;
    const synth = window.speechSynthesis;
    if (!synth || !lines.length) return;

    const run = () => {
        try {
            synth.cancel();
            playKitchenVoiceAttentionBeep();

            const maxLines = Math.max(1, options?.maxLines ?? 5);
            const slice = lines.slice(0, maxLines);
            const phrase = slice
                .map(line => {
                    const qty = Math.max(1, Number(line.quantity) || 1);
                    const name = pronounceKitchenItemName(line.itemName);
                    return qty === 1 ? name : `${qty} ${name}`;
                })
                .join(". ");

            const voice = pickKitchenVoice(synth);
            // Speak twice, slightly slower + higher pitch = clearer / “higher” in a loud kitchen.
            const makeUtterance = (text: string) => {
                const utter = new SpeechSynthesisUtterance(text);
                utter.rate = 0.92;
                utter.pitch = 1.25;
                utter.volume = 1;
                if (voice) utter.voice = voice;
                return utter;
            };

            const first = makeUtterance(phrase);
            first.onend = () => {
                // Brief gap then repeat once for volume / clarity.
                window.setTimeout(() => {
                    try {
                        synth.speak(makeUtterance(phrase));
                    } catch {
                        // ignore
                    }
                }, 180);
            };
            // Delay speech slightly so the attention beep is heard first.
            window.setTimeout(() => {
                try {
                    synth.speak(first);
                } catch {
                    // ignore
                }
            }, 220);
        } catch {
            // Ignore unsupported browsers / autoplay policy
        }
    };

    // Chrome often loads voices asynchronously.
    if (!synth.getVoices().length) {
        const onVoices = () => {
            synth.removeEventListener("voiceschanged", onVoices);
            run();
        };
        synth.addEventListener("voiceschanged", onVoices);
        window.setTimeout(run, 250);
        return;
    }
    run();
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
