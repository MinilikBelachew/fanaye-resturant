import { Boxes, Coffee, Layers, Package, Utensils, Wine } from "lucide-react";

export const MATERIAL_CATEGORIES = [
    { id: "", label: "All Items" },
    { id: "CUTLERY", label: "Cutlery", icon: Utensils },
    { id: "CROCKERY", label: "Crockery & Plates", icon: Layers },
    { id: "GLASSWARE", label: "Glassware", icon: Wine },
    { id: "TRAYS", label: "Trays", icon: Boxes },
    { id: "WARMERS_CARRIERS", label: "Warmers & Carriers", icon: Coffee },
    { id: "CONTAINERS", label: "Containers & Crates", icon: Package },
] as const;

export const PRESET_MATERIAL_IMAGES = [
    { label: "Dinner Plate", url: "/images/materials/dinner-plate.jpg" },
    { label: "Side Plate", url: "/images/materials/side-plate.jpg" },
    { label: "Pasta Bowl", url: "/images/materials/pasta-bowl.jpg" },
    { label: "Soup Bowl", url: "/images/materials/soup-bowl.jpg" },
    { label: "Salad Bowl", url: "/images/materials/salad-bowl.jpg" },
    { label: "Oval Platter", url: "/images/materials/oval-platter.jpg" },
    { label: "Square Plate", url: "/images/materials/square-plate.jpg" },
    { label: "Ramekin / Dip", url: "/images/materials/ramekin.jpg" },
    { label: "Coffee Cup", url: "/images/materials/coffee-cup.jpg" },
    { label: "Mug", url: "/images/materials/mug.jpg" },
    { label: "Espresso Cup", url: "/images/materials/espresso-cup.jpg" },
    { label: "Teapot", url: "/images/materials/teapot.jpg" },
    { label: "Clay Desta Pot", url: "/images/materials/clay-desta.jpg" },
    { label: "Water Goblet", url: "/images/materials/water-goblet.jpg" },
    { label: "Wine Glass", url: "/images/materials/red-wine-glass.jpg" },
    { label: "White Wine", url: "/images/materials/white-wine-glass.jpg" },
    { label: "Champagne Flute", url: "/images/materials/champagne-flute.jpg" },
    { label: "Highball Glass", url: "/images/materials/highball-glass.jpg" },
    { label: "Whiskey Tumbler", url: "/images/materials/whiskey-glass.jpg" },
    { label: "Beer Mug", url: "/images/materials/beer-mug.jpg" },
    { label: "Cocktail Glass", url: "/images/materials/cocktail-glass.jpg" },
    { label: "Shot Glass", url: "/images/materials/shot-glass.jpg" },
    { label: "Glass Carafe", url: "/images/materials/glass-carafe.jpg" },
    { label: "Ice Bucket", url: "/images/materials/ice-bucket.jpg" },
    { label: "Cocktail Shaker", url: "/images/materials/cocktail-shaker.jpg" },
    { label: "Waiter Tray", url: "/images/materials/waiter-tray.jpg" },
    { label: "Oval Tray", url: "/images/materials/oval-tray.jpg" },
    {
        label: "Room Service Tray",
        url: "/images/materials/room-service-tray.jpg",
    },
    {
        label: "Stainless Platter",
        url: "/images/materials/stainless-platter.jpg",
    },
    { label: "Pizza Board", url: "/images/materials/wooden-pizza-board.jpg" },
    { label: "Cheese Board", url: "/images/materials/cheese-board.jpg" },
    { label: "Bread Basket", url: "/images/materials/bread-basket.jpg" },
    { label: "Bill Folder", url: "/images/materials/bill-folder.jpg" },
    { label: "Fork", url: "/images/materials/fork.jpg" },
    { label: "Knife", url: "/images/materials/knife.jpg" },
    { label: "Spoon", url: "/images/materials/spoon.jpg" },
    { label: "Teaspoon", url: "/images/materials/teaspoon.jpg" },
    { label: "Cutlery Set", url: "/images/materials/cutlery-set.jpg" },
    { label: "Chopsticks", url: "/images/materials/chopsticks.jpg" },
    {
        label: "Delivery Backpack",
        url: "/images/materials/thermal-backpack.jpg",
    },
    { label: "Insulated Box", url: "/images/materials/insulated-box.jpg" },
    { label: "Pizza Bag", url: "/images/materials/pizza-delivery-bag.jpg" },
    { label: "Chafing Dish", url: "/images/materials/chafing-dish.jpg" },
    { label: "Soup Kettle", url: "/images/materials/soup-kettle.jpg" },
    {
        label: "Beverage Dispenser",
        url: "/images/materials/beverage-dispenser.jpg",
    },
    { label: "Thermal Carafe", url: "/images/materials/thermal-carafe.jpg" },
    { label: "GN Food Pan", url: "/images/materials/gn-food-pan.jpg" },
    {
        label: "Glass Rack Crate",
        url: "/images/materials/glass-rack-crate.jpg",
    },
    { label: "Bussing Tub", url: "/images/materials/bussing-tub.jpg" },
    { label: "Squeeze Bottle", url: "/images/materials/squeeze-bottle.jpg" },
    { label: "Salt & Pepper", url: "/images/materials/salt-pepper.jpg" },
    { label: "Copper Mug", url: "/images/materials/copper-mug.jpg" },
    { label: "Hurricane Glass", url: "/images/materials/hurricane-glass.jpg" },
    { label: "Brandy Snifter", url: "/images/materials/brandy-snifter.jpg" },
    { label: "Beer Pitcher", url: "/images/materials/beer-pitcher.jpg" },
    { label: "Water Pitcher", url: "/images/materials/water-pitcher.jpg" },
    { label: "Glass Rimmer", url: "/images/materials/glass-rimmer.jpg" },
    {
        label: "Wine Bucket Stand",
        url: "/images/materials/wine-bucket-stand.jpg",
    },
    {
        label: "Wine Opener / Corkscrew",
        url: "/images/materials/wine-opener.jpg",
    },
    {
        label: "Cocktail Strainer",
        url: "/images/materials/cocktail-strainer.jpg",
    },
    { label: "Bar Muddler", url: "/images/materials/bar-muddler.jpg" },
    { label: "Bar Spoon", url: "/images/materials/bar-spoon.jpg" },
    { label: "Ice Scoop", url: "/images/materials/ice-scoop.jpg" },
    { label: "Bar Spill Mat", url: "/images/materials/bar-mat.jpg" },
    {
        label: "Bar Garnish Center",
        url: "/images/materials/bar-garnish-center.jpg",
    },
    { label: "Speed Pourer Spout", url: "/images/materials/speed-pourer.jpg" },
    {
        label: "Cast Iron Sizzler Platter",
        url: "/images/materials/cast-iron-sizzler.jpg",
    },
    {
        label: "Table Number Stand",
        url: "/images/materials/table-number-stand.jpg",
    },
    { label: "Napkin Dispenser", url: "/images/materials/napkin-holder.jpg" },
    { label: "Taco Shell Holder", url: "/images/materials/taco-holder.jpg" },
    {
        label: "Fry Cone Wire Stand",
        url: "/images/materials/fry-cone-holder.jpg",
    },
    { label: "Sauce / Gravy Boat", url: "/images/materials/sauce-boat.jpg" },
    {
        label: "Oil & Vinegar Cruet Set",
        url: "/images/materials/oil-vinegar-cruet.jpg",
    },
    { label: "Menu Tent Stand", url: "/images/materials/menu-stand.jpg" },
    { label: "Table Crumber", url: "/images/materials/table-crumber.jpg" },
];

const PRESET_URL_SET = new Set(PRESET_MATERIAL_IMAGES.map(p => p.url));

export const MATERIAL_COUNT_UNITS = [
    "pcs",
    "set",
    "dozen",
    "pair",
    "tray",
] as const;

export function isCustomMaterialImage(url: string | undefined) {
    return Boolean(url?.trim() && !PRESET_URL_SET.has(url));
}
