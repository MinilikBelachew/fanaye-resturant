/**
 * Split monolith locale JSON into role bundles (same keys, smaller per-route loads).
 * Does not change translation key paths — only file layout + loader.
 */
import fs from "fs";
import path from "path";

const ROOT = path.resolve("src/locales");
const LOCALES = ["en", "am", "ru", "uz"];

/** @type {Record<string, string[]>} */
export const BUNDLE_NAMESPACES = {
    shared: [
        "common",
        "appNav",
        "roleLabels",
        "topbar",
        "auth",
        "notifications",
        "pwa",
        "pageHeaders",
        "customizeItem",
        "tenancy",
        "dashboardCharts",
        "settings",
        "menuSheets",
    ],
    marketing: [
        "nav",
        "hero",
        "marquee",
        "howItWorks",
        "stations",
        "bento",
        "comparison",
        "hardware",
        "roles",
        "roi",
        "architecture",
        "pricing",
        "faq",
        "footer",
        "marketing",
        "talent",
    ],
    waiter: [
        "waiter",
        "liveOps",
        "liveTable",
        "outsideOrders",
        "materialsModal",
        "returnMaterialsModal",
        "receipt",
        "floorKioskSettings",
        "dispatcher",
        "stationCounter",
    ],
    cashier: ["cashier", "receipt", "financeSummary"],
    stations: [
        "stationCounter",
        "stationInventory",
        "stationInventorySettings",
        "liveOps",
        "menuSheets",
    ],
    ops: [
        "manager",
        "managerApprovals",
        "managerAudit",
        "managerDailyClose",
        "managerFloorConfig",
        "managerForceClockOut",
        "managerReports",
        "managerStaff",
        "managerStaffDetail",
        "managerStations",
        "managerTableDetail",
        "managerTables",
        "managerVipPricing",
        "managerWaiterDetail",
        "managerWaiters",
        "owner",
        "inventory",
        "freshPrep",
        "financeSummary",
        "rooms",
        "websiteStudio",
        "staffHr",
        "staffSchedule",
        "marketPrices",
        "purchaser",
        "dispatcher",
        "outsideOrders",
        "qrMenuStudio",
        "printMenuStudio",
        "superAdmin",
        "tenantActivity",
        "floorKioskSettings",
        "materialsModal",
        "returnMaterialsModal",
        "receipt",
        "liveOps",
        "liveTable",
        "waiter",
        "cashier",
        "stationCounter",
        "stationInventory",
        "stationInventorySettings",
        "menuSheets",
    ],
};

for (const locale of LOCALES) {
    const monolithPath = path.join(ROOT, `${locale}.json`);
    if (!fs.existsSync(monolithPath)) {
        console.warn("skip missing", monolithPath);
        continue;
    }
    const data = JSON.parse(fs.readFileSync(monolithPath, "utf8"));
    const outDir = path.join(ROOT, locale);
    fs.mkdirSync(outDir, { recursive: true });

    const assigned = new Set();
    for (const [bundle, keys] of Object.entries(BUNDLE_NAMESPACES)) {
        const slice = {};
        for (const key of keys) {
            if (data[key] !== undefined) {
                slice[key] = data[key];
                assigned.add(key);
            }
        }
        fs.writeFileSync(
            path.join(outDir, `${bundle}.json`),
            JSON.stringify(slice, null, 4) + "\n",
            "utf8",
        );
        console.log(
            locale,
            bundle,
            Object.keys(slice).length,
            "keys",
            `${Math.round(JSON.stringify(slice).length / 1024)}KB`,
        );
    }

    const leftovers = Object.keys(data).filter((k) => !assigned.has(k));
    if (leftovers.length) {
        const extra = {};
        for (const k of leftovers) extra[k] = data[k];
        fs.writeFileSync(
            path.join(outDir, "extra.json"),
            JSON.stringify(extra, null, 4) + "\n",
            "utf8",
        );
        console.log(locale, "extra leftovers", leftovers.join(", "));
    } else if (fs.existsSync(path.join(outDir, "extra.json"))) {
        fs.unlinkSync(path.join(outDir, "extra.json"));
    }
}

console.log("done");
