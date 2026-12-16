import { encodeMeatTicketToEscPos } from "@/domains/payments/utils/escposEncoder";
import {
    formatMeatTicketTime,
    type ButcherPaperWidth,
} from "@/domains/butchery/ui/printButcherTicket";
import {
    navSerialBle,
    type BleCharacteristicLike,
    type BleDeviceLike,
    type SerialPortLike,
} from "@/lib/webSerialBluetooth";

// Session-scoped printer caches (same idea as cashier DirectBluetoothPrintButton)
let cachedBleDevice: BleDeviceLike | null = null;
let cachedCharacteristic: BleCharacteristicLike | null = null;
let cachedSerialPort: SerialPortLike | null = null;

async function writeChunks(char: BleCharacteristicLike, bytes: Uint8Array) {
    const CHUNK_SIZE = 64;
    for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
        const chunk = bytes.slice(i, i + CHUNK_SIZE);
        if (char.writeValueWithoutResponse) {
            await char.writeValueWithoutResponse(chunk);
        } else {
            await char.writeValue(chunk);
        }
        await new Promise(r => setTimeout(r, 15));
    }
}

async function printViaBluetooth(bytes: Uint8Array): Promise<void> {
    if (typeof navigator === "undefined" || !("bluetooth" in navigator)) {
        throw new Error("Web Bluetooth is not supported on this browser.");
    }

    let device = cachedBleDevice;
    let char = cachedCharacteristic;

    if (!device || !char) {
        device = await navSerialBle().bluetooth!.requestDevice({
            acceptAllDevices: true,
            optionalServices: [
                "000018f0-0000-1000-8000-00805f9b34fb",
                "0000ff00-0000-1000-8000-00805f9b34fb",
                "0000ffe0-0000-1000-8000-00805f9b34fb",
            ],
        });
        const server = await device.gatt!.connect();
        const services = (await server.getPrimaryServices?.()) ?? [];
        let found: BleCharacteristicLike | null = null;
        for (const svc of services) {
            const chars = await svc.getCharacteristics();
            for (const c of chars) {
                if (c.properties.write || c.properties.writeWithoutResponse) {
                    found = c;
                    break;
                }
            }
            if (found) break;
        }
        if (!found) {
            throw new Error(
                "No write characteristic found on Bluetooth printer.",
            );
        }
        cachedBleDevice = device;
        cachedCharacteristic = found;
        char = found;
    }

    await writeChunks(char, bytes);
}

async function printViaWebSerial(bytes: Uint8Array): Promise<void> {
    if (typeof navigator === "undefined" || !("serial" in navigator)) {
        throw new Error(
            "Web Serial is not supported. Use Chrome/Edge on PC, or pair in Cashier Settings.",
        );
    }

    const nav = navSerialBle();
    let portObj = cachedSerialPort;

    if (!portObj) {
        const granted = await nav.serial!.getPorts();
        portObj =
            granted && granted.length > 0
                ? granted[0]
                : await nav.serial!.requestPort();
        cachedSerialPort = portObj;
    }

    if (!portObj.writable) {
        await portObj.open({
            baudRate: 9600,
            dataBits: 8,
            stopBits: 1,
            parity: "none",
        });
    }

    const writer = portObj.writable!.getWriter();
    try {
        await writer.write(bytes);
    } finally {
        writer.releaseLock();
    }
}

function bytesToBase64(bytes: Uint8Array): string {
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

async function printViaStationApi(
    bytes: Uint8Array,
    port: string,
): Promise<void> {
    const res = await fetch("/api/print", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            rawEscPosBase64: bytesToBase64(bytes),
            port,
        }),
    });
    const data = await res.json();
    if (!res.ok || data.error) {
        throw new Error(data.error || "Failed to print via station port");
    }
}

export async function printMeatTicketToPos(args: {
    ticketNumber: number;
    issuedAt: string | Date;
    paperWidth?: ButcherPaperWidth;
}): Promise<"bluetooth" | "serial" | "station"> {
    const paperWidth = args.paperWidth ?? "58mm";
    const bytes = encodeMeatTicketToEscPos({
        ticketNumber: args.ticketNumber,
        issuedAt: formatMeatTicketTime(args.issuedAt),
        paperWidth,
    });

    const savedMode =
        typeof window !== "undefined"
            ? (localStorage.getItem("pos_printer_mode") as
                  | "bluetooth"
                  | "station"
                  | null)
            : null;
    const port =
        (typeof window !== "undefined" &&
            localStorage.getItem("pos_station_printer_port")) ||
        "COM9";

    const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    const mode =
        savedMode ||
        (isMobile && "bluetooth" in navigator ? "bluetooth" : "station");

    if (mode === "bluetooth") {
        await printViaBluetooth(bytes);
        return "bluetooth";
    }

    if (typeof navigator !== "undefined" && "serial" in navigator) {
        await printViaWebSerial(bytes);
        return "serial";
    }

    await printViaStationApi(bytes, port);
    return "station";
}
