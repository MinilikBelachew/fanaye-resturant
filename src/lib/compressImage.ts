/**
 * Client-side image shrink for uploads (receipts, guest ID, photo-only).
 * Local compress is usually <200ms; upload savings dominate on slow Wi‑Fi.
 */

export function dataUrlToFile(dataUrl: string, name: string): File {
    const [meta, data] = dataUrl.split(",");
    const mime = /data:(.*?);/.exec(meta)?.[1] ?? "image/jpeg";
    const binary = atob(data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
        bytes[i] = binary.charCodeAt(i);
    }
    return new File([bytes], name, { type: mime });
}

export type CompressImageOptions = {
    maxDim?: number;
    quality?: number;
    fileName?: string;
};

export type CompressedImage = {
    file: File;
    previewUrl: string;
};

/**
 * Resize + JPEG-encode a photo. Same file is safe for OCR verifier and upload.
 * Falls back to the original file if decode/canvas fails.
 */
export async function compressImageFile(
    rawFile: File,
    options: CompressImageOptions = {},
): Promise<CompressedImage> {
    const maxDim = options.maxDim ?? 1600;
    const quality = options.quality ?? 0.85;
    const fileName = options.fileName ?? "photo.jpg";
    const objectUrl = URL.createObjectURL(rawFile);

    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const el = new Image();
            el.onload = () => resolve(el);
            el.onerror = () => reject(new Error("decode_failed"));
            el.src = objectUrl;
        });
        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;
        if (!width || !height) {
            return { file: rawFile, previewUrl: objectUrl };
        }

        const scale = Math.min(1, maxDim / Math.max(width, height));
        // Already small enough and already JPEG — skip re-encode cost.
        if (
            scale >= 1 &&
            (rawFile.type === "image/jpeg" || rawFile.type === "image/jpg") &&
            rawFile.size <= 400_000
        ) {
            return { file: rawFile, previewUrl: objectUrl };
        }

        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
            return { file: rawFile, previewUrl: objectUrl };
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        URL.revokeObjectURL(objectUrl);
        return {
            file: dataUrlToFile(dataUrl, fileName),
            previewUrl: dataUrl,
        };
    } catch {
        return { file: rawFile, previewUrl: objectUrl };
    }
}
