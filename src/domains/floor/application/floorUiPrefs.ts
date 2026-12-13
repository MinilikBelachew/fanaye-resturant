"use client";

import { useCallback, useEffect, useState } from "react";

const SHOW_TABLE_IMAGES_KEY = "restorch.floor.showTableImages";

export function readShowFloorTableImages(): boolean {
    if (typeof window === "undefined") return true;
    const raw = window.localStorage.getItem(SHOW_TABLE_IMAGES_KEY);
    if (raw == null) return true;
    return raw !== "0" && raw !== "false";
}

export function writeShowFloorTableImages(show: boolean): void {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(SHOW_TABLE_IMAGES_KEY, show ? "1" : "0");
    window.dispatchEvent(
        new CustomEvent("restorch:floor-ui-prefs", {
            detail: { showTableImages: show },
        }),
    );
}

/** Device preference: show dining photos on floor table cards. Default on. */
export function useShowFloorTableImages(): [boolean, (next: boolean) => void] {
    const [show, setShow] = useState(true);

    useEffect(() => {
        setShow(readShowFloorTableImages());
        const onStorage = (e: StorageEvent) => {
            if (e.key === SHOW_TABLE_IMAGES_KEY) {
                setShow(readShowFloorTableImages());
            }
        };
        const onLocal = (e: Event) => {
            const detail = (e as CustomEvent<{ showTableImages?: boolean }>)
                .detail;
            if (typeof detail?.showTableImages === "boolean") {
                setShow(detail.showTableImages);
            } else {
                setShow(readShowFloorTableImages());
            }
        };
        window.addEventListener("storage", onStorage);
        window.addEventListener("restorch:floor-ui-prefs", onLocal);
        return () => {
            window.removeEventListener("storage", onStorage);
            window.removeEventListener("restorch:floor-ui-prefs", onLocal);
        };
    }, []);

    const setShowImages = useCallback((next: boolean) => {
        writeShowFloorTableImages(next);
        setShow(next);
    }, []);

    return [show, setShowImages];
}
