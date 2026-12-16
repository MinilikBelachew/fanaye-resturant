/** Minimal typings for Web Bluetooth / Web Serial used by POS print helpers. */

export type BleCharacteristicLike = {
    writeValue: (data: BufferSource) => Promise<void>;
    writeValueWithoutResponse?: (data: BufferSource) => Promise<void>;
    properties: { write?: boolean; writeWithoutResponse?: boolean };
};

export type BleServiceLike = {
    getCharacteristics: () => Promise<BleCharacteristicLike[]>;
};

export type BleServerLike = {
    getPrimaryService: (service: number | string) => Promise<BleServiceLike>;
    getPrimaryServices?: () => Promise<BleServiceLike[]>;
};

export type BleDeviceLike = {
    name?: string;
    gatt?: {
        connected?: boolean;
        connect: () => Promise<BleServerLike>;
    };
};

export type SerialPortLike = {
    readable?: ReadableStream | null;
    writable?:
        | (WritableStream & { getWriter: () => WritableStreamDefaultWriter })
        | null;
    open: (options: {
        baudRate: number;
        dataBits?: number;
        stopBits?: number;
        parity?: string;
    }) => Promise<void>;
    close: () => Promise<void>;
};

export type NavigatorWithSerialBle = Navigator & {
    bluetooth?: {
        requestDevice: (options: object) => Promise<BleDeviceLike>;
    };
    serial?: {
        requestPort: () => Promise<SerialPortLike>;
        getPorts: () => Promise<SerialPortLike[]>;
    };
};

export function navSerialBle(): NavigatorWithSerialBle {
    return navigator as NavigatorWithSerialBle;
}
