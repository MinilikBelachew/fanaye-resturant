import { tRuntime } from "@/lib/i18nRuntime";

type NotificationInput = {
    type?: string | null;
    title?: string | null;
    body?: string | null;
    payload?: Record<string, unknown> | null;
};

type TextRule = {
    re: RegExp;
    key: string;
    vars?: (m: RegExpExecArray) => Record<string, string | number>;
};

const TITLE_RULES: TextRule[] = [
    { re: /^Payment settled$/i, key: "paymentSettled" },
    {
        re: /^Bill Ready · (.+)$/i,
        key: "billReadySeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Bill request · Outside \((.+)\)$/i,
        key: "billRequestOutside",
        vars: m => ({ dest: m[1] }),
    },
    {
        re: /^Bill request · (.+)$/i,
        key: "billRequestSeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^🌟 Frequent Guest Arrived: (.+)$/i,
        key: "frequentGuest",
        vars: m => ({ guest: m[1] }),
    },
    {
        re: /^👋 Returning Guest: (.+)$/i,
        key: "returningGuest",
        vars: m => ({ guest: m[1] }),
    },
    {
        re: /^👤 New Guest Detected \(#([^)]+)\)$/i,
        key: "newGuestDetected",
        vars: m => ({ code: m[1] }),
    },
    { re: /^Rush Mode Activated$/i, key: "rushModeActivated" },
    { re: /^Rush Mode Deactivated$/i, key: "rushModeDeactivated" },
    { re: /^Butchery Cash Handover Pending$/i, key: "butcheryCashPending" },
    { re: /^Butchery Cash Handover Confirmed$/i, key: "butcheryCashConfirmed" },
    {
        re: /^Butchery Takeaway · (.+)$/i,
        key: "butcheryTakeaway",
        vars: m => ({ sale: m[1] }),
    },
    { re: /^Butchery -> Kitchen$/i, key: "butcheryToKitchen" },
    {
        re: /^Meat ready · (.+)$/i,
        key: "meatReadySeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Meat unavailable · (.+)$/i,
        key: "meatUnavailableSeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Meat Order Claimed -> (.+)$/i,
        key: "meatClaimedSeat",
        vars: m => ({ seat: m[1] }),
    },
    { re: /^Cash drop pending$/i, key: "cashDropPending" },
    { re: /^Cash drop disputed$/i, key: "cashDropDisputed" },
    { re: /^Cash drop received$/i, key: "cashDropReceived" },
    {
        re: /^Idle table · (.+)$/i,
        key: "idleTableSeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Idle room · (.+)$/i,
        key: "idleRoomSeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Leave request · (.+)$/i,
        key: "leaveRequestStaff",
        vars: m => ({ staff: m[1] }),
    },
    {
        re: /^Leave approved · (.+)$/i,
        key: "leaveApprovedType",
        vars: m => ({ type: m[1] }),
    },
    {
        re: /^Leave rejected · (.+)$/i,
        key: "leaveRejectedType",
        vars: m => ({ type: m[1] }),
    },
    {
        re: /^Material added: (.+)$/i,
        key: "materialAdded",
        vars: m => ({ name: m[1] }),
    },
    {
        re: /^Station request from (.+)$/i,
        key: "stationRequestFrom",
        vars: m => ({ station: m[1] }),
    },
    {
        re: /^Stock sent to (.+)$/i,
        key: "stockSentTo",
        vars: m => ({ station: m[1] }),
    },
    {
        re: /^Request rejected for (.+)$/i,
        key: "requestRejectedFor",
        vars: m => ({ station: m[1] }),
    },
    {
        re: /^(.+) accepted delivery$/i,
        key: "stationAcceptedDelivery",
        vars: m => ({ station: m[1] }),
    },
    {
        re: /^(.+) rejected delivery$/i,
        key: "stationRejectedDelivery",
        vars: m => ({ station: m[1] }),
    },
    {
        re: /^New purchase handover for (.+)$/i,
        key: "newPurchaseHandover",
        vars: m => ({ loc: m[1] }),
    },
    {
        re: /^Purchase handover accepted at (.+)$/i,
        key: "purchaseHandoverAccepted",
        vars: m => ({ loc: m[1] }),
    },
    { re: /^Purchase handover rejected$/i, key: "purchaseHandoverRejected" },
    { re: /^Purchase cancelled$/i, key: "purchaseCancelled" },
    {
        re: /^Supply request #([^\s]+) ready for preparation$/i,
        key: "supplyReadyPrep",
        vars: m => ({ id: m[1] }),
    },
    {
        re: /^New supply request submitted from (.+)$/i,
        key: "newSupplySubmitted",
        vars: m => ({ loc: m[1] }),
    },
    { re: /^Supply request approved$/i, key: "supplyApproved" },
    { re: /^Supply request rejected$/i, key: "supplyRejected" },
    { re: /^Supply request is preparing$/i, key: "supplyPreparing" },
    { re: /^Supply request dispatched$/i, key: "supplyDispatched" },
    { re: /^Inventory transfer sent$/i, key: "transferSent" },
    { re: /^Transfer accepted$/i, key: "transferAccepted" },
    { re: /^Transfer rejected$/i, key: "transferRejected" },
    { re: /^Driver assigned$/i, key: "driverAssigned" },
    { re: /^Transfer in transit$/i, key: "transferInTransit" },
    { re: /^Transfer arrived$/i, key: "transferArrived" },
    { re: /^Market prices updated$/i, key: "marketPricesUpdated" },
    { re: /^Landing testimonials updated$/i, key: "testimonialsUpdated" },
    {
        re: /^New Promotion Request: (.+)$/i,
        key: "newPromoRequest",
        vars: m => ({ item: m[1] }),
    },
    {
        re: /^Sold out · (.+)$/i,
        key: "soldOutItem",
        vars: m => ({ item: m[1] }),
    },
    {
        re: /^Available again · (.+)$/i,
        key: "availableAgainItem",
        vars: m => ({ item: m[1] }),
    },
    {
        re: /^Limited · (.+)$/i,
        key: "limitedItem",
        vars: m => ({ item: m[1] }),
    },
    {
        re: /^New tickets · (.+)$/i,
        key: "newTicketsSeat",
        vars: m => ({ seat: m[1] }),
    },
    { re: /^Order item cancelled$/i, key: "orderItemCancelled" },
    {
        re: /^Cancel approval · (.+)$/i,
        key: "cancelApprovalItem",
        vars: m => ({ item: m[1] }),
    },
    {
        re: /^Change approval · (.+)$/i,
        key: "changeApprovalItem",
        vars: m => ({ item: m[1] }),
    },
    {
        re: /^Cancel approved · (.+)$/i,
        key: "cancelApprovedItem",
        vars: m => ({ item: m[1] }),
    },
    {
        re: /^Cancel rejected · (.+)$/i,
        key: "cancelRejectedItem",
        vars: m => ({ item: m[1] }),
    },
    {
        re: /^Change approved · (.+)$/i,
        key: "changeApprovedItem",
        vars: m => ({ item: m[1] }),
    },
    {
        re: /^Change rejected · (.+)$/i,
        key: "changeRejectedItem",
        vars: m => ({ item: m[1] }),
    },
    {
        re: /^Unacknowledged Ticket · (.+)$/i,
        key: "unackTicketSeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Preparation Delay · (.+)$/i,
        key: "prepDelaySeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Stale ticket · (.+)$/i,
        key: "staleTicketSeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^QR Order at (.+)$/i,
        key: "qrOrderAuto",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Guest QR Order · (.+)$/i,
        key: "qrOrderGuest",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^QR tickets · (.+)$/i,
        key: "qrTicketsSeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^🔔 Call Waiter · (.+)$/i,
        key: "guestCallWaiter",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^💧 Water \/ Napkins · (.+)$/i,
        key: "guestWater",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^🧾 Bill Request · (.+)$/i,
        key: "guestBillReq",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^🧻 Extra Napkins · (.+)$/i,
        key: "guestNapkins",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^🙋 Service Needed · (.+)$/i,
        key: "guestAssistance",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Service Alert · (.+)$/i,
        key: "guestAlert",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^(.+) is online$/i,
        key: "stationOnline",
        vars: m => ({ station: m[1] }),
    },
    {
        re: /^(.+) is offline$/i,
        key: "stationOffline",
        vars: m => ({ station: m[1] }),
    },
    {
        re: /^Station renamed to (.+)$/i,
        key: "stationRenamed",
        vars: m => ({ station: m[1] }),
    },
    {
        re: /^New counter ticket · (.+)$/i,
        key: "newCounterTicket",
        vars: m => ({ dest: m[1] }),
    },
    {
        re: /^(.+?) order assigned · (.+)$/i,
        key: "stationOrderAssigned",
        vars: m => ({ station: m[1], dest: m[2] }),
    },
    { re: /^Chef assigned$/i, key: "chefAssigned" },
    {
        re: /^Cannot prepare · (.+)$/i,
        key: "cannotPrepareSeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Back in preparation · (.+)$/i,
        key: "backInPrepSeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Ready · (.+)$/i,
        key: "readySeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Outside order opened: (.+)$/i,
        key: "outsideOpened",
        vars: m => ({ dest: m[1] }),
    },
    {
        re: /^Materials issued for order ([^\s]+)$/i,
        key: "materialsIssuedOrder",
        vars: m => ({ id: m[1] }),
    },
    {
        re: /^Materials returned · (.+)$/i,
        key: "materialsReturnedDest",
        vars: m => ({ dest: m[1] }),
    },
    {
        re: /^Tableware Shortfall Disputed · (.+)$/i,
        key: "tablewareShortfallDest",
        vars: m => ({ dest: m[1] }),
    },
    {
        re: /^Material return approved for order ([^\s]+)$/i,
        key: "materialReturnApproved",
        vars: m => ({ id: m[1] }),
    },
    {
        re: /^Talent Contact Logged: (.+)$/i,
        key: "talentContactLogged",
        vars: m => ({ name: m[1] }),
    },
    {
        re: /^Candidate Hired: (.+)$/i,
        key: "candidateHired",
        vars: m => ({ name: m[1] }),
    },
    {
        re: /^Talent Request ([^:]+): (.+)$/i,
        key: "talentReqStatus",
        vars: m => ({ status: m[1].trim(), name: m[2] }),
    },
    {
        re: /^Talent Update: (.+)$/i,
        key: "talentUpdateName",
        vars: m => ({ name: m[1] }),
    },
];

const BODY_RULES: TextRule[] = [
    {
        re: /^Cash payment of ETB ([^\s]+) settled\.?$/i,
        key: "cashPaymentSettled",
        vars: m => ({ amount: m[1] }),
    },
    {
        re: /^Transfer payment of ETB ([^\s]+) settled\.?$/i,
        key: "transferPaymentSettled",
        vars: m => ({ amount: m[1] }),
    },
    {
        re: /^Bill #(\S+) for (\S+) ETB is ready at the cashier\. Please deliver to guest\.?$/i,
        key: "billReadyDeliver",
        vars: m => ({ bill: m[1], total: m[2] }),
    },
    {
        re: /^Bill #(\S+) for (\S+) ETB is ready at the cashier\.?$/i,
        key: "billReadyAtCashier",
        vars: m => ({ bill: m[1], total: m[2] }),
    },
    {
        re: /^Waiter requested a bill at cashier\.?$/i,
        key: "waiterReqBill",
    },
    {
        re: /^Waiter requested a room-service bill at cashier\.?$/i,
        key: "waiterReqRoomBill",
    },
    {
        re: /^Waiter requested an outside-order bill at cashier\.?$/i,
        key: "waiterReqOutsideBill",
    },
    {
        re: /^(.+?) is on Visit #(\d+)!(.*)$/i,
        key: "guestVisitCount",
        vars: m => ({ guest: m[1], count: m[2], extra: m[3] || "" }),
    },
    {
        re: /^First-time visitor detected at (.+?)\. Assign name and phone/,
        key: "newGuestCamera",
        vars: m => ({ loc: m[1] }),
    },
    {
        re: /^Rush buffer \(\+(\d+)m\) is now active at (.+)\.?$/i,
        key: "rushBufferActive",
        vars: m => ({ mins: m[1], branch: m[2] }),
    },
    {
        re: /^Rush buffer \(\+(\d+)m\) is now inactive at (.+)\.?$/i,
        key: "rushBufferInactive",
        vars: m => ({ mins: m[1], branch: m[2] }),
    },
    {
        re: /^(.+?) handed over ETB (\S+) for cashier confirmation\.?$/i,
        key: "butcheryHandedOver",
        vars: m => ({ who: m[1], amount: m[2] }),
    },
    {
        re: /^Confirmed receipt of ETB (\S+)\.?$/i,
        key: "confirmedReceiptAmount",
        vars: m => ({ amount: m[1] }),
    },
    {
        re: /^(.+?) recorded (.+?) \(([^)]+) ETB\) — awaiting 2nd approval\.?$/i,
        key: "butcherySaleAwait",
        vars: m => ({ who: m[1], summary: m[2], total: m[3] }),
    },
    {
        re: /^(.+?) sent (.+?) to kitchen\.?$/i,
        key: "butcherySentKitchen",
        vars: m => ({ who: m[1], summary: m[2] }),
    },
    {
        re: /^(.+?) released to kitchen by (.+)\.?$/i,
        key: "meatReleasedKitchen",
        vars: m => ({ item: m[1], who: m[2] }),
    },
    {
        re: /^Unclaimed meat order linked to (.+)\.?$/i,
        key: "unclaimedMeatLinked",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^(\S+) ETB from waiter awaiting count\.?$/i,
        key: "cashDropAwaitingCount",
        vars: m => ({ amount: m[1] }),
    },
    {
        re: /^Variance (\S+) ETB on your drop\.?$/i,
        key: "cashDropVariance",
        vars: m => ({ amount: m[1] }),
    },
    {
        re: /^Cashier accepted (\S+) ETB\.?$/i,
        key: "cashierAcceptedAmount",
        vars: m => ({ amount: m[1] }),
    },
    {
        re: /^No activity for (\d+)m\. Close or settle before daily close\.?$/i,
        key: "idleNoActivity",
        vars: m => ({ mins: m[1] }),
    },
    {
        re: /^(\d+) item\(s\) requested from Back Store$/i,
        key: "stationItemsRequested",
        vars: m => ({ count: m[1] }),
    },
    {
        re: /^(\d+) item\(s\) waiting for station acceptance$/i,
        key: "itemsWaitingStationAccept",
        vars: m => ({ count: m[1] }),
    },
    { re: /^Rejected by Storekeeper$/i, key: "rejectedByStorekeeper" },
    {
        re: /^(\d+) item\(s\) added to station shelf$/i,
        key: "itemsAddedStationShelf",
        vars: m => ({ count: m[1] }),
    },
    { re: /^Stock returned to Back Store$/i, key: "stockReturnedBackStore" },
    {
        re: /^From (.+?) \((\d+) items\)$/i,
        key: "fromVendorCount",
        vars: m => ({ vendor: m[1], count: m[2] }),
    },
    {
        re: /^(\d+) items$/i,
        key: "itemsCountOnly",
        vars: m => ({ count: m[1] }),
    },
    {
        re: /^(\d+) items added to stock$/i,
        key: "itemsAddedStock",
        vars: m => ({ count: m[1] }),
    },
    {
        re: /^Rejected by (.+)$/i,
        key: "rejectedByWho",
        vars: m => ({ who: m[1] }),
    },
    {
        re: /^(.+?) cancelled a pending purchase$/i,
        key: "cancelledPendingPurchase",
        vars: m => ({ who: m[1] }),
    },
    {
        re: /^Request for (\d+) items submitted by (.+)$/i,
        key: "requestItemsSubmittedBy",
        vars: m => ({ count: m[1], who: m[2] }),
    },
    {
        re: /^Supply request #(\S+) was approved by owner\./i,
        key: "supplyApprovedOwner",
        vars: m => ({ id: m[1] }),
    },
    {
        re: /^Supply request #(\S+) was rejected: (.+)$/i,
        key: "supplyRejectedReason",
        vars: m => ({ id: m[1], reason: m[2] }),
    },
    {
        re: /^Central warehouse has started preparing items for request #(\S+)\.?$/i,
        key: "supplyWarehousePreparing",
        vars: m => ({ id: m[1] }),
    },
    {
        re: /^Shipment for request #(\S+) dispatched to (.+)\.?$/i,
        key: "supplyShipmentDispatched",
        vars: m => ({ id: m[1], loc: m[2] }),
    },
    {
        re: /^Branch (.+?) accepted transfer (\S+)\.?$/i,
        key: "branchAcceptedTransfer",
        vars: m => ({ branch: m[1], id: m[2] }),
    },
    {
        re: /^Branch (.+?) rejected transfer (\S+)\./i,
        key: "branchRejectedTransfer",
        vars: m => ({ branch: m[1], id: m[2] }),
    },
    {
        re: /^(.+?): remaining limit reached — do not order (.+)$/i,
        key: "soldOutRemainingLimit",
        vars: m => ({ station: m[1], item: m[2] }),
    },
    {
        re: /^(.+?): do not take new orders for (.+)$/i,
        key: "soldOutDoNotOrder",
        vars: m => ({ station: m[1], item: m[2] }),
    },
    {
        re: /^(.+?): (.+?) can be ordered again$/i,
        key: "availableAgainOrder",
        vars: m => ({ station: m[1], item: m[2] }),
    },
    {
        re: /^(.+?): only (\d+) left — avoid over-ordering$/i,
        key: "limitedOnlyLeft",
        vars: m => ({ station: m[1], qty: m[2] }),
    },
    {
        re: /^(\d+) item\(s\) queued for your station\.?$/i,
        key: "itemsQueuedStation",
        vars: m => ({ count: m[1] }),
    },
    {
        re: /^Waiter requested an item change\.?$/i,
        key: "waiterRequestedChange",
    },
    {
        re: /^(\d+)[x×] (.+?) at (.+?) waiting for (\d+)m$/i,
        key: "ticketWaitingMins",
        vars: m => ({ qty: m[1], item: m[2], station: m[3], mins: m[4] }),
    },
    {
        re: /^(\d+)[x×] (.+?) is overdue \((\d+)m elapsed, target was (\d+)m\)$/i,
        key: "itemOverdueMins",
        vars: m => ({
            qty: m[1],
            item: m[2],
            elapsed: m[3],
            target: m[4],
        }),
    },
    {
        re: /^(\d+)[x×] (.+?) still New for (\d+)m — resolve before daily close\.?$/i,
        key: "ticketStaleNewMins",
        vars: m => ({ qty: m[1], item: m[2], mins: m[3] }),
    },
    {
        re: /^Guest ordered (\d+) item\(s\) from table QR code \(Sent to kitchen\)\.?$/i,
        key: "qrItemsSentKitchen",
        vars: m => ({ count: m[1] }),
    },
    {
        re: /^Guest ordered (\d+) item\(s\) from table QR code\. Please review and send to kitchen\.?$/i,
        key: "qrItemsNeedReview",
        vars: m => ({ count: m[1] }),
    },
    { re: /^New guest order items queued\.?$/i, key: "newGuestOrderQueued" },
    {
        re: /^Requested payment via (.+)$/i,
        key: "guestReqPaymentMethod",
        vars: m => ({ method: m[1] }),
    },
    {
        re: /^Guest requested assistance at (.+)$/i,
        key: "guestReqAssistanceSeat",
        vars: m => ({ seat: m[1] }),
    },
    {
        re: /^Station can accept tickets again\.?$/i,
        key: "stationOnlineBody",
    },
    {
        re: /^Station tickets and menu items are paused\.?$/i,
        key: "stationOfflineBody",
    },
    {
        re: /^(.+?) is now (.+)\.?$/i,
        key: "stationRenamedBody",
        vars: m => ({ oldName: m[1], newName: m[2] }),
    },
    {
        re: /^(\d+)[x×] (.+?) at (.+)$/i,
        key: "itemQtyAtStation",
        vars: m => ({ qty: m[1], item: m[2], station: m[3] }),
    },
    {
        re: /^(\d+)[x×] (.+?) from (.+)$/i,
        key: "itemQtyFromStation",
        vars: m => ({ qty: m[1], item: m[2], station: m[3] }),
    },
    {
        re: /^(.+?) returned tableware for (.+?)\. Ready for kitchen audit\.?$/i,
        key: "materialsReturnedAudit",
        vars: m => ({ who: m[1], dest: m[2] }),
    },
    {
        re: /^Chef flagged missing\/damaged tableware for (.+?) \(([^)]+)\): (.+)$/i,
        key: "tablewareShortfallBody",
        vars: m => ({ who: m[1], dest: m[2], reason: m[3] }),
    },
    {
        re: /^(.+?)\. Request bill & collect when ready\.?$/i,
        key: "stationOrderRequestCollect",
        vars: m => ({ summary: m[1] }),
    },
    {
        re: /^Status changed to (.+)$/i,
        key: "statusChangedTo",
        vars: m => ({ status: m[1] }),
    },
];

function applyRules(
    raw: string | null | undefined,
    section: "titles" | "bodies",
    rules: TextRule[],
): string | null {
    if (!raw) return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    for (const rule of rules) {
        const m = rule.re.exec(trimmed);
        if (!m) continue;
        const hit = tRuntime(
            "opsNotifications",
            `${section}.${rule.key}`,
            rule.vars ? rule.vars(m) : undefined,
        );
        if (hit) return hit;
    }
    return trimmed;
}

export function localizeOpsNotificationType(type: string): string {
    const normalized = type.trim().toLowerCase().replace(/[.-]/g, "_");
    return (
        tRuntime("opsNotifications", `types.${normalized}`) ??
        type.replace(/\./g, " · ")
    );
}

export function localizeOpsNotification(note: NotificationInput): {
    title: string;
    body: string | null;
    typeLabel: string;
} {
    const typeLabel = localizeOpsNotificationType(note.type ?? "");
    const title =
        applyRules(note.title, "titles", TITLE_RULES) ?? note.title ?? "";
    const body = applyRules(note.body, "bodies", BODY_RULES);
    return { title, body, typeLabel };
}
