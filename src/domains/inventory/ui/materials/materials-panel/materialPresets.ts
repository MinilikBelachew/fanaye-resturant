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
    {
        key: "dinnerPlate",
        label: "Dinner Plate",
        url: "/images/materials/dinner-plate.jpg",
    },
    {
        key: "sidePlate",
        label: "Side Plate",
        url: "/images/materials/side-plate.jpg",
    },
    {
        key: "pastaBowl",
        label: "Pasta Bowl",
        url: "/images/materials/pasta-bowl.jpg",
    },
    {
        key: "soupBowl",
        label: "Soup Bowl",
        url: "/images/materials/soup-bowl.jpg",
    },
    {
        key: "saladBowl",
        label: "Salad Bowl",
        url: "/images/materials/salad-bowl.jpg",
    },
    {
        key: "ovalPlatter",
        label: "Oval Platter",
        url: "/images/materials/oval-platter.jpg",
    },
    {
        key: "squarePlate",
        label: "Square Plate",
        url: "/images/materials/square-plate.jpg",
    },
    {
        key: "ramekinDip",
        label: "Ramekin / Dip",
        url: "/images/materials/ramekin.jpg",
    },
    {
        key: "coffeeCup",
        label: "Coffee Cup",
        url: "/images/materials/coffee-cup.jpg",
    },
    { key: "mug", label: "Mug", url: "/images/materials/mug.jpg" },
    {
        key: "espressoCup",
        label: "Espresso Cup",
        url: "/images/materials/espresso-cup.jpg",
    },
    { key: "teapot", label: "Teapot", url: "/images/materials/teapot.jpg" },
    {
        key: "clayDestaPot",
        label: "Clay Desta Pot",
        url: "/images/materials/clay-desta.jpg",
    },
    {
        key: "waterGoblet",
        label: "Water Goblet",
        url: "/images/materials/water-goblet.jpg",
    },
    {
        key: "wineGlass",
        label: "Wine Glass",
        url: "/images/materials/red-wine-glass.jpg",
    },
    {
        key: "whiteWine",
        label: "White Wine",
        url: "/images/materials/white-wine-glass.jpg",
    },
    {
        key: "champagneFlute",
        label: "Champagne Flute",
        url: "/images/materials/champagne-flute.jpg",
    },
    {
        key: "highballGlass",
        label: "Highball Glass",
        url: "/images/materials/highball-glass.jpg",
    },
    {
        key: "whiskeyTumbler",
        label: "Whiskey Tumbler",
        url: "/images/materials/whiskey-glass.jpg",
    },
    {
        key: "beerMug",
        label: "Beer Mug",
        url: "/images/materials/beer-mug.jpg",
    },
    {
        key: "cocktailGlass",
        label: "Cocktail Glass",
        url: "/images/materials/cocktail-glass.jpg",
    },
    {
        key: "shotGlass",
        label: "Shot Glass",
        url: "/images/materials/shot-glass.jpg",
    },
    {
        key: "glassCarafe",
        label: "Glass Carafe",
        url: "/images/materials/glass-carafe.jpg",
    },
    {
        key: "iceBucket",
        label: "Ice Bucket",
        url: "/images/materials/ice-bucket.jpg",
    },
    {
        key: "cocktailShaker",
        label: "Cocktail Shaker",
        url: "/images/materials/cocktail-shaker.jpg",
    },
    {
        key: "waiterTray",
        label: "Waiter Tray",
        url: "/images/materials/waiter-tray.jpg",
    },
    {
        key: "ovalTray",
        label: "Oval Tray",
        url: "/images/materials/oval-tray.jpg",
    },
    {
        key: "roomServiceTray",
        label: "Room Service Tray",
        url: "/images/materials/room-service-tray.jpg",
    },
    {
        key: "stainlessPlatter",
        label: "Stainless Platter",
        url: "/images/materials/stainless-platter.jpg",
    },
    {
        key: "pizzaBoard",
        label: "Pizza Board",
        url: "/images/materials/wooden-pizza-board.jpg",
    },
    {
        key: "cheeseBoard",
        label: "Cheese Board",
        url: "/images/materials/cheese-board.jpg",
    },
    {
        key: "breadBasket",
        label: "Bread Basket",
        url: "/images/materials/bread-basket.jpg",
    },
    {
        key: "billFolder",
        label: "Bill Folder",
        url: "/images/materials/bill-folder.jpg",
    },
    { key: "fork", label: "Fork", url: "/images/materials/fork.jpg" },
    { key: "knife", label: "Knife", url: "/images/materials/knife.jpg" },
    { key: "spoon", label: "Spoon", url: "/images/materials/spoon.jpg" },
    {
        key: "teaspoon",
        label: "Teaspoon",
        url: "/images/materials/teaspoon.jpg",
    },
    {
        key: "cutlerySet",
        label: "Cutlery Set",
        url: "/images/materials/cutlery-set.jpg",
    },
    {
        key: "chopsticks",
        label: "Chopsticks",
        url: "/images/materials/chopsticks.jpg",
    },
    {
        key: "deliveryBackpack",
        label: "Delivery Backpack",
        url: "/images/materials/thermal-backpack.jpg",
    },
    {
        key: "insulatedBox",
        label: "Insulated Box",
        url: "/images/materials/insulated-box.jpg",
    },
    {
        key: "pizzaBag",
        label: "Pizza Bag",
        url: "/images/materials/pizza-delivery-bag.jpg",
    },
    {
        key: "chafingDish",
        label: "Chafing Dish",
        url: "/images/materials/chafing-dish.jpg",
    },
    {
        key: "soupKettle",
        label: "Soup Kettle",
        url: "/images/materials/soup-kettle.jpg",
    },
    {
        key: "beverageDispenser",
        label: "Beverage Dispenser",
        url: "/images/materials/beverage-dispenser.jpg",
    },
    {
        key: "thermalCarafe",
        label: "Thermal Carafe",
        url: "/images/materials/thermal-carafe.jpg",
    },
    {
        key: "gnFoodPan",
        label: "GN Food Pan",
        url: "/images/materials/gn-food-pan.jpg",
    },
    {
        key: "glassRackCrate",
        label: "Glass Rack Crate",
        url: "/images/materials/glass-rack-crate.jpg",
    },
    {
        key: "bussingTub",
        label: "Bussing Tub",
        url: "/images/materials/bussing-tub.jpg",
    },
    {
        key: "squeezeBottle",
        label: "Squeeze Bottle",
        url: "/images/materials/squeeze-bottle.jpg",
    },
    {
        key: "saltPepper",
        label: "Salt & Pepper",
        url: "/images/materials/salt-pepper.jpg",
    },
    {
        key: "copperMug",
        label: "Copper Mug",
        url: "/images/materials/copper-mug.jpg",
    },
    {
        key: "hurricaneGlass",
        label: "Hurricane Glass",
        url: "/images/materials/hurricane-glass.jpg",
    },
    {
        key: "brandySnifter",
        label: "Brandy Snifter",
        url: "/images/materials/brandy-snifter.jpg",
    },
    {
        key: "beerPitcher",
        label: "Beer Pitcher",
        url: "/images/materials/beer-pitcher.jpg",
    },
    {
        key: "waterPitcher",
        label: "Water Pitcher",
        url: "/images/materials/water-pitcher.jpg",
    },
    {
        key: "glassRimmer",
        label: "Glass Rimmer",
        url: "/images/materials/glass-rimmer.jpg",
    },
    {
        key: "wineBucketStand",
        label: "Wine Bucket Stand",
        url: "/images/materials/wine-bucket-stand.jpg",
    },
    {
        key: "wineOpener",
        label: "Wine Opener / Corkscrew",
        url: "/images/materials/wine-opener.jpg",
    },
    {
        key: "cocktailStrainer",
        label: "Cocktail Strainer",
        url: "/images/materials/cocktail-strainer.jpg",
    },
    {
        key: "barMuddler",
        label: "Bar Muddler",
        url: "/images/materials/bar-muddler.jpg",
    },
    {
        key: "barSpoon",
        label: "Bar Spoon",
        url: "/images/materials/bar-spoon.jpg",
    },
    {
        key: "iceScoop",
        label: "Ice Scoop",
        url: "/images/materials/ice-scoop.jpg",
    },
    {
        key: "barSpillMat",
        label: "Bar Spill Mat",
        url: "/images/materials/bar-mat.jpg",
    },
    {
        key: "barGarnishCenter",
        label: "Bar Garnish Center",
        url: "/images/materials/bar-garnish-center.jpg",
    },
    {
        key: "speedPourerSpout",
        label: "Speed Pourer Spout",
        url: "/images/materials/speed-pourer.jpg",
    },
    {
        key: "castIronSizzlerPlatter",
        label: "Cast Iron Sizzler Platter",
        url: "/images/materials/cast-iron-sizzler.jpg",
    },
    {
        key: "tableNumberStand",
        label: "Table Number Stand",
        url: "/images/materials/table-number-stand.jpg",
    },
    {
        key: "napkinDispenser",
        label: "Napkin Dispenser",
        url: "/images/materials/napkin-holder.jpg",
    },
    {
        key: "tacoShellHolder",
        label: "Taco Shell Holder",
        url: "/images/materials/taco-holder.jpg",
    },
    {
        key: "fryConeWireStand",
        label: "Fry Cone Wire Stand",
        url: "/images/materials/fry-cone-holder.jpg",
    },
    {
        key: "sauceGravyBoat",
        label: "Sauce / Gravy Boat",
        url: "/images/materials/sauce-boat.jpg",
    },
    {
        key: "oilVinegarCruetSet",
        label: "Oil & Vinegar Cruet Set",
        url: "/images/materials/oil-vinegar-cruet.jpg",
    },
    {
        key: "menuTentStand",
        label: "Menu Tent Stand",
        url: "/images/materials/menu-stand.jpg",
    },
    {
        key: "tableCrumber",
        label: "Table Crumber",
        url: "/images/materials/table-crumber.jpg",
    },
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
