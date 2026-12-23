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

export async function prepareReceiptPhotoDraft(
    rawFile: File,
): Promise<{ file: File; previewUrl: string }> {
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
        const maxDim = 1600;
        const scale = Math.min(1, maxDim / Math.max(width, height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
            return { file: rawFile, previewUrl: objectUrl };
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
        URL.revokeObjectURL(objectUrl);
        return {
            file: dataUrlToFile(dataUrl, "receipt-photo.jpg"),
            previewUrl: dataUrl,
        };
    } catch {
        return { file: rawFile, previewUrl: objectUrl };
    }
}

export function readTransferUnderDue(err: unknown): {
    verifiedAmount: number;
    remainingAmount: number;
} | null {
    if (!err || typeof err !== "object") return null;
    const data = (
        err as {
            data?: {
                code?: string;
                verifiedAmount?: string | number;
                remainingAmount?: string | number;
            };
        }
    ).data;
    if (data?.code !== "TRANSFER_UNDER_DUE") return null;
    const verifiedAmount = Number(data.verifiedAmount);
    const remainingAmount = Number(data.remainingAmount);
    if (!Number.isFinite(verifiedAmount) || !Number.isFinite(remainingAmount)) {
        return null;
    }
    return { verifiedAmount, remainingAmount };
}

export function isVerifierUnreachable(err: unknown): boolean {
    if (!err || typeof err !== "object") return false;
    const e = err as {
        status?: number;
        data?: { code?: string; status?: number };
    };
    return (
        e.status === 503 ||
        e.data?.status === 503 ||
        e.data?.code === "VERIFIER_UNREACHABLE"
    );
}
