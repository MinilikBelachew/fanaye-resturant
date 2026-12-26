/** Normalized lowercase backend message -> shared.apiErrors.exact key (auto-generated). */
export const API_ERROR_CATALOG_CORE: Record<string, string> = {
    "a bill already exists for this order. add a new item instead of reverting":
        "billAlreadyExistsRevert",
    "a bill has already been generated for this order": "billAlreadyGenerated",
    "a category with that name already exists": "categoryNameExists",
    "a category with this name or code already exists":
        "categoryNameOrCodeExists",
    "a draft count already exists for this store. finish or use that session":
        "draftCountExists",
    "a driver is required for dispatch by restaurant policy":
        "driverRequiredPolicy",
    "a full platform backup is already running": "fullBackupRunning",
    "a leave type with this name already exists": "leaveTypeNameExists",
    "a main warehouse already exists for this restaurant group":
        "mainWarehouseExists",
    "a material with that name already exists": "materialNameExists",
    "a material with this name or code already exists":
        "materialNameOrCodeExists",
    "a second butcher or manager must reject this sale": "secondButcherReject",
    "a station with this code already exists": "stationCodeExists",
    "a user with this email address already exists": "userEmailAddressExists",
    "a user with this email already exists": "userEmailExists",
    "a user with this manager email already exists": "managerEmailExistsDup",
    "a user with this manager phone already exists": "managerPhoneExistsDup",
    "a user with this phone already exists": "userPhoneExists",
    "a user with this phone number already exists": "userPhoneNumberExists",
    "access token does not belong to this app": "fbTokenWrongApp",
    "active branch not found": "activeBranchNotFound",
    "active driver not found": "activeDriverNotFound",
    "active folio charge not found": "activeFolioChargeNotFound",
    "active payment not found": "activePaymentNotFound",
    "active reservation not found": "activeReservationNotFound",
    "active restaurant branch not found": "activeRestaurantBranchNotFound",
    "active shift session not found": "activeShiftNotFound",
    "active staff membership required": "activeStaffMembershipRequired",
    "active stay or reservation not found": "activeStayOrReservationNotFound",
    "active tenant required for customer intelligence":
        "activeTenantCustomerIntel",
    "add at least one meat item": "addAtLeastOneMeat",
    "all items are already in kitchen queue or served":
        "allItemsAlreadyKitchenOrServed",
    "amount due is required when marking a campaign as done":
        "amountDueRequiredCampaignDone",
    "an active branch is required to onboard staff": "activeBranchOnboardStaff",
    "an ingredient with that name already exists": "ingredientNameExists",
    "anti-spoofing liveness check failed": "livenessCheckFailed",
    "approval request not found": "approvalRequestNotFound",
    "at least one item must be received": "atLeastOneItemReceived",
    "at least one price entry is required": "atLeastOnePriceEntry",
    "at least one purchased item is required": "atLeastOnePurchasedItem",
    "authentication required to download this file": "authRequiredDownload",
    "authentication required": "authRequired",
    "backup archive is missing a valid tenant id header":
        "backupMissingTenantHeader",
    "bank key is required": "bankKeyRequired",
    "bank provider is required": "bankProviderRequired",
    "bank transfer timestamp is in the future. please check bank receipt details":
        "bankTimestampFuture",
    "bank transfer verification api key is missing or not set up":
        "bankApiKeyMissing",
    "bank transfer verification is not configured on this server":
        "bankVerificationNotConfigured",
    "bank verification services are temporarily unreachable. you can submit with the receipt photo for manual review":
        "bankVerifierUnreachable",
    "bank verification timed out. try again with the same reference":
        "bankVerificationTimeout",
    "bank verified the transfer but did not return an amount. type a clearer reference or try again":
        "bankVerifiedNoAmount",
    "bill not found": "billNotFound",
    "bill request not found": "billRequestNotFound",
    "bill request seating missing": "billRequestSeatingMissing",
    "both cloudurl and tenantid are required": "cloudUrlAndTenantRequired",
    "both from and to dates are required": "fromAndToDatesRequired",
    "branch access required": "branchAccessRequired",
    "branch code already exists for this restaurant": "branchCodeExists",
    "branch context required": "branchContextRequired",
    "branch does not belong to your restaurant": "branchNotYourRestaurant",
    "branch is not active": "branchNotActive",
    "branch is required for leave": "branchRequiredForLeave",
    "branch is required": "branchRequired",
    "branch list is for owners and managers": "branchListOwnersManagers",
    "branch not found": "branchNotFound",
    "branch not found for inventory location": "branchNotFoundLocation",
    "branch not found for this restaurant": "branchNotFoundRestaurant",
    "branch not in your tenant": "branchNotInTenant",
    "branch staff membership required": "branchStaffMembershipRequired",
    "breakfast entitlements are disabled": "breakfastDisabled",
    "butchery cash handover already confirmed": "butcheryHandoverConfirmed",
    "butchery cash handover not found": "butcheryHandoverNotFound",
    "butchery feature is disabled for this branch. enable it in owner settings":
        "butcheryDisabled",
    "call pickup board is for dispatchers": "callPickupDispatchersOnly",
    "call pickup now uses outside orders. open a call from the dispatcher board":
        "callPickupUsesOutside",
    "cancellation request not found": "cancellationRequestNotFound",
    "cannot change opening float on a closed cashier session":
        "cannotChangeOpeningFloatClosed",
    "cannot close outside order: returnable materials are still out or awaiting chef verification":
        "cannotCloseOutsideMaterialsOut",
    "cannot deactivate the default annual type": "cannotDeactivateAnnualLeave",
    "cannot delete the default annual type": "cannotDeleteAnnualLeave",
    "cannot edit a paid or cancelled run": "cannotEditPaidCancelledRun",
    "cannot hand over shift to yourself": "cannotHandoverSelf",
    "cannot impersonate a suspended or inactive staff account":
        "cannotImpersonateInactive",
    "cannot list branches for another tenant": "cannotListOtherTenantBranches",
    "cannot manage another tenant": "cannotManageOtherTenant",
    "cannot mark occupied room available while guest is in house":
        "cannotMarkOccupiedRoomAvail",
    "cannot modify closed outside orders": "cannotModifyClosedOutside",
    "cannot move a dine-in session to call pickup":
        "cannotMoveDineInToCallPickup",
    "cannot revert an item on a closed or paid session":
        "cannotRevertClosedPaid",
    "cash drop not found": "cashDropNotFound",
    "cash handover already confirmed": "cashHandoverAlreadyConfirmed",
    "cash handover not found": "cashHandoverNotFound",
    "cash pouch is not enabled for this station": "cashPouchDisabledStation",
    "cashier approvals are disabled in branch settings":
        "cashierApprovalsDisabled",
    "cashier reconciliation is flagged": "cashierReconciliationFlagged",
    "cashier session not found": "cashierSessionNotFound",
    "cashier shift not found": "cashierShiftNotFound",
    "cashiers cannot collect cash on bills. waiters collect cash and drop it to the cashier":
        "cashiersCannotCollectCash",
    "category not found": "categoryNotFound",
    "central warehouse feature is disabled for this restaurant":
        "centralWarehouseDisabled",
    "change request not found": "changeRequestNotFound",
    "charges can only be added to active reservations or in-house stays":
        "chargesOnlyActiveStays",
    "check-out date must be after check-in date": "checkOutAfterCheckInDate",
    "check-out must be after check-in": "checkOutAfterCheckIn",
    "checkout must be after check-in": "checkoutAfterCheckInNoHyphen",
    "checkout must be after current time. update checkout date first":
        "checkoutAfterCurrentTime",
    "choose a restaurant with a branch": "chooseRestaurantWithBranch",
    "close all open table sessions in this place before deleting it":
        "closePlaceSessionsFirst",
    "close changed. reload": "closeChangedReload",
    "close or post the open room service session before checkout":
        "closeOrPostRoomBeforeCheckout",
    "close the open table session before deleting this table":
        "closeTableSessionBeforeDelete",
    "cloud url, manager email, and password are required":
        "cloudUrlEmailPassRequired",
    "cloud server did not return a signed desktop license. ensure desktop_license_private_key is configured on cloud":
        "cloudNoSignedLicense",
    "collect payment or post the bill to the room folio before closing this room session":
        "collectOrPostRoomBeforeClose",
    "could not parse menu scan response": "couldNotParseMenuScan",
    "count already posted": "countAlreadyPosted",
    "count session not found": "countSessionNotFound",
    "counter order not found": "counterOrderNotFound",
    "counter sale is only for bakery branches": "counterSaleBakeryOnly",
    "coverage not found": "coverageNotFound",
    "custom unit not found. built-in units cannot be deleted":
        "customUnitDeleteBuiltIn",
    "custom unit not found. built-in units cannot be edited":
        "customUnitEditBuiltIn",
    "customer not found": "customerNotFound",
    "customer profile not found": "customerProfileNotFound",
    "database_url is not configured": "dbUrlNotConfigured",
    "daily close not found": "dailyCloseNotFound",
    "desktop device license is not bound or was reset. re-activate this pc":
        "desktopLicenseNotBound",
    "destination location not found": "destLocationNotFound",
    "direct counter ordering is not enabled for this station":
        "directCounterDisabled",
    "dispatcher bill generation is not enabled for this branch":
        "dispatcherBillDisabled",
    "dispatchers can only generate bills for their call pickup orders":
        "dispatcherBillOwnPickupOnly",
    "dispatchers generate bills from the call pickup board":
        "dispatchersGenerateFromBoard",
    "dispatchers open call pickup from the dispatcher board":
        "dispatchersOpenPickupFromBoard",
    "dispatchers open call pickup orders from the dispatcher board":
        "dispatchersOpenPickupOrdersBoard",
    "dispute not found": "disputeNotFound",
    "driver not found": "driverNotFound",
    "each transfer line needs quantity > 0": "transferLineQtyGtZero",
    "either orderid or outsideorderid is required": "orderIdOrOutsideRequired",
    "empty backup archive uploaded": "emptyBackupUploaded",
    "enable a main warehouse before creating push drops":
        "enableWarehousePushDrops",
    "enable a main warehouse before requesting supply": "enableWarehouseSupply",
    "enable a main warehouse before sending transfers":
        "enableWarehouseTransfers",
    "enable a main warehouse before viewing central analytics":
        "enableWarehouseAnalytics",
    "end date must be on or after start date": "endDateAfterStart",
    "enter a valid receipt amount": "enterValidReceiptAmount",
    "enter at least one counted quantity before posting. blank lines stay unchanged":
        "enterCountedQty",
    "enter your admin telegram chat id first, then click test telegram":
        "enterTelegramChatId",
    "expected month in yyyy-mm format": "expectedMonthFormat",
    "facebook api request timeout": "fbTimeout",
    "facebook app credentials not configured": "fbNotConfigured",
    "failed to exchange token": "fbExchangeFailed",
    "failed to get facebook profile": "fbProfileFailed",
    "feedback not found": "feedbackNotFound",
    "file must be an image": "fileMustBeImage",
    "file not found": "fileNotFound",
    "file too large": "fileTooLarge",
    "finance category not found": "financeCategoryNotFound",
    "finance entry not found": "financeEntryNotFound",
    "floor kiosk token required": "floorKioskTokenRequired",
    "global floor pin is not set yet. a manager or owner pin is required to unlock the shared tablet":
        "globalPinNotSet",
    "global floor pin must be 4 digits": "globalPinFourDigits",
    "google drive oauth is not configured on this server (missing gdrive_backup_client_id / gdrive_backup_client_secret)":
        "gdriveOauthNotConfigured",
    'google drive is not connected yet. click "connect google drive" first':
        "gdriveNotConnected",
    "google drive refresh token missing": "gdriveRefreshMissing",
    "google drive upload finished without a file id": "gdriveNoFileId",
    "google did not return a refresh token. revoke app access in your google account and reconnect":
        "gdriveNoRefreshToken",
    "guest ordering is currently disabled for this location. please call a waiter to order":
        "guestOrderDisabled",
    "guest stay is not currently in house": "guestStayNotInHouse",
    "handover amount must be greater than 0": "handoverAmountPositive",
    "handover was already processed": "handoverAlreadyProcessed",
    "image file is required": "imageFileRequired",
    "in-house stay not found": "inHouseStayNotFound",
    "incoming cashier has no pin or password configured":
        "incomingCashierNoPin",
    "incoming cashier is already clocked in on another active shift":
        "incomingCashierClockedInElsewhere",
    "incoming cashier not found in this branch": "incomingCashierNotFound",
    "incoming staff member must have the cashier role":
        "incomingStaffMustBeCashier",
    "incoming staff member must have the waiter role":
        "incomingStaffMustBeWaiter",
    "incoming waiter has no pin or password configured": "incomingWaiterNoPin",
    "incoming waiter not found in this branch": "incomingWaiterNotFound",
    "incorrect password for this cloud manager account":
        "incorrectCloudPassword",
    "ingredient not found for this restaurant": "ingredientNotFoundRestaurant",
    "ingredient not found": "ingredientNotFound",
    "insufficient role for tenant sync": "insufficientRoleSync",
    "invalid 4-digit pin": "invalidFourDigitPin",
    "invalid cloud manager email or password": "invalidCloudCreds",
    "invalid facebook access token": "fbInvalidToken",
    "invalid facebook profile data": "fbInvalidProfile",
    "invalid global floor pin": "invalidGlobalPin",
    "invalid global floor pin. set a floor kiosk pin in manager/owner settings or enter a manager pin":
        "invalidGlobalPinHint",
    "invalid oauth state signature": "invalidOauthStateSig",
    "invalid oauth state": "invalidOauthState",
    "invalid pin for incoming cashier": "invalidPinIncomingCashier",
    "invalid pin for incoming waiter": "invalidPinIncomingWaiter",
    "invalid pin for receiving waiter": "invalidPinReceivingWaiter",
    "invalid telegram webhook secret": "invalidTelegramWebhook",
    "invalid afterseq cursor": "invalidAfterSeq",
    "invalid audit date": "invalidAuditDate",
    "invalid backup file. the uploaded file is not a verified restorch tenant archive":
        "invalidBackupArchive",
    "invalid branch for this restaurant": "invalidBranchRestaurant",
    "invalid check-in date": "invalidCheckInDate",
    "invalid checkout date": "invalidCheckOutDate",
    "invalid file path": "invalidFilePath",
    "invalid floor kiosk token": "invalidKioskToken",
    "invalid or expired floor kiosk token": "invalidOrExpiredKioskToken",
    "invalid or expired sync token": "invalidOrExpiredSyncToken",
    "invalid order line": "invalidOrderLine",
    "invalid pagination": "invalidPagination",
    "invalid payment statistics range": "invalidPaymentStatsRange",
    "invalid periodend": "invalidPeriodEnd",
    "invalid periodstart": "invalidPeriodStart",
    "invalid role id": "invalidRoleId",
    "invalid session": "invalidSession",
    "invalid staff pin. please check your pin and try again": "invalidStaffPin",
    "invalid sync token payload": "invalidSyncPayload",
    "invalid tenant id format": "invalidTenantIdFormat",
    "invalid user session": "invalidUserSession",
    "inventory category not found": "inventoryCategoryNotFound",
    "inventory location not found": "inventoryLocationNotFound",
    "leave is for another branch": "leaveOtherBranch",
    "leave must be for your branch": "leaveOwnBranch",
    "leave request not found": "leaveRequestNotFound",
    "leave type name is required": "leaveTypeNameRequired",
    "leave type not found or inactive": "leaveTypeInactiveOrMissing",
    "leave type not found": "leaveTypeNotFound",
    "ledger entry not found": "ledgerEntryNotFound",
    "line already marked paid": "lineAlreadyPaid",
    "manager role is not seeded": "managerRoleNotSeeded",
    "main warehouse is already off": "mainWarehouseAlreadyOff",
    "maker-checker rule: a second butcher or manager must approve this sale":
        "makerCheckerApproveSale",
    "malformed desktop license from cloud": "malformedCloudLicense",
    "manager email and phone belong to two different existing accounts":
        "managerEmailPhoneDifferent",
    "manager or owner access required for cash custody overview":
        "cashCustodyAccess",
    "manager or owner access required": "managerOrOwnerRequired",
    "managers cannot create or promote staff to owner. owners are created by platform super-admin only":
        "managersCannotCreateOwner",
    "managers cannot create other managers. branch managers are created when a branch is set up":
        "managersCannotCreateManager",
    "market item not found": "marketItemNotFound",
    "marketplace not found": "marketplaceNotFound",
    "material issue not found": "materialIssueNotFound",
    "material issue record not found": "materialIssueRecordNotFound",
    "material not found": "materialNotFound",
    "materials access requires kitchen or inventory permissions":
        "materialsAccessRequired",
    "meat is still with the butcher. wait until they mark it ready":
        "meatStillWithButcher",
    "meat job not found": "meatJobNotFound",
    "menu image is required": "menuImageRequired",
    "menu item not found for this restaurant": "menuItemNotFoundRestaurant",
    "menu item not found on this station": "menuItemNotOnStation",
    "menu item not found": "menuItemNotFound",
    "menu item unavailable": "menuItemUnavailable",
    "menu not found": "menuNotFound",
    "minimum target age cannot exceed maximum target age": "minAgeGtMaxAge",
    "missing authorization code from google": "missingGoogleAuthCode",
    "missing sync authentication token": "missingSyncToken",
    "mixed currencies are not supported": "mixedCurrenciesUnsupported",
    "modifier group not found": "modifierGroupNotFound",
    "more than one restaurant uses that name. ask your administrator to make the restaurant name unique":
        "duplicateRestaurantName",
    "multiple staff match this pin. please select your profile":
        "multipleStaffMatchPin",
    "no active branch found for tenant": "noActiveBranchTenant",
    "no active branch found for this restaurant": "noActiveBranchRestaurant",
    "no active inventory store found": "noActiveInventoryStore",
    "no active kitchen station found": "noActiveKitchenStation",
    "no active menu found for this tenant": "noActiveMenuTenant",
    "no active order found for this outside order container":
        "noActiveOrderOutside",
    "no active station found in this branch": "noActiveStationBranch",
    "no branch assigned to this account": "noBranchAssigned",
    "no branch on this account": "noBranchAccount",
    "no branch on this account. pass locationid or assign a branch":
        "noBranchPassLocation",
    "no branch selected": "noBranchSelected",
    "no breakfast entitlement for today": "noBreakfastToday",
    "no chargeable items on this room session": "noChargeableItemsRoom",
    "no face detected in uploaded photo": "noFaceDetected",
    "no menu items found in the image": "noMenuItemsFoundImage",
    "no restaurant account on this user": "noRestaurantOnUser",
    "no restaurant branch on this account": "noBranchOnAccount",
    "no restaurant membership for floor work": "noMembershipFloor",
    "no restaurant membership for station spot orders":
        "noMembershipStationSpot",
    "no restaurant membership for this account": "noMembershipAccount",
    "no restaurant on this account": "noRestaurantAccount",
    "no restaurant tenant on this account. dashboard is tenant-scoped":
        "noTenantDashboard",
    "no restaurant tenant on this account. revenue is tenant-scoped":
        "noTenantRevenue",
    "no staff membership": "noStaffMembership",
    "no staff membership on this account": "noStaffMembershipAccount",
    "no station assigned to your account": "noStationAssigned",
    "no tenant membership. cannot access catalog": "noTenantCatalog",
    "no unpaid lines to mark": "noUnpaidLines",
    "no waiter assigned to this seating": "noWaiterAssignedSeating",
    "no waiter is currently on shift. please call staff to place your order":
        "noWaiterOnShiftGuest",
    "not a station transfer": "notStationTransfer",
    "not allowed to list active waiters": "notAllowedWaitersList",
    "not allowed to read market prices": "notAllowedMarketPrices",
    "not allowed to view butcher tickets": "notAllowedButcherTickets",
    "not an internal station supply request": "notInternalSupplyReq",
    "not enough breakfast remaining": "notEnoughBreakfast",
    "not permitted to charge this room session to the guest folio":
        "notPermittedChargeRoomFolio",
    "not permitted to post this room bill to the guest folio":
        "notPermittedPostRoomBill",
    "notification not found": "notificationNotFound",
    "oauth state expired. please try again": "oauthStateExpired",
    "openai_api_key is not configured on the server": "openAiKeyNotConfigured",
    "one or more leave types are invalid": "invalidLeaveTypes",
    "one or more materials are invalid": "invalidMaterials",
    "one or more permission ids are invalid": "invalidPermissionIds",
    "one or more shift windows are invalid for this branch":
        "invalidShiftWindows",
    "only butcher, manager, or owner can perform this action":
        "onlyButcherManagerOwner",
    "only cashier, manager, or owner can confirm butchery cash handovers":
        "onlyCashierManagerOwnerButchery",
    "only owner or branch manager can confirm reception cash handovers":
        "onlyOwnerManagerReceptionHandover",
    "only owner or branch manager can void a posted room service food charge":
        "onlyOwnerManagerVoidRoomCharge",
    "only owner, manager, or f&b manager can update butchery settings":
        "onlyOwnerManagerFnbButcherySettings",
    "only a waiter can take a table": "onlyWaiterTakeTable",
    "only a waiter or manager can do this": "onlyWaiterOrManager",
    "only collectors can view their own payments": "onlyCollectorsOwnPayments",
    "only direct counter orders owned by your station can be collected here":
        "onlyDirectStationCollect",
    "only direct counter orders owned by your station can request a bill here":
        "onlyDirectStationRequestBill",
    "only draft counts can be edited": "onlyDraftCountsEditable",
    "only managers and owners can access customer feedback":
        "onlyManagersOwnersFeedback",
    "only managers and owners can access menu engineering":
        "onlyManagersOwnersMenuEng",
    "only managers can scan menus": "onlyManagersScanMenu",
    "only managers can update branch payment banks":
        "onlyManagersUpdateBranchBanks",
    "only managers can update payment banks": "onlyManagersUpdateBanks",
    "only owners (or platform super-admin) can create or update branches":
        "onlyOwnersUpdateBranches",
    "only pending leave can be cancelled": "onlyPendingLeaveCancelled",
    "only pending leave can be decided": "onlyPendingLeaveDecided",
    "only pending or confirmed requests can be cancelled":
        "onlyPendingConfirmedCancelled",
    "only posted entries can be edited": "onlyPostedEntriesEdited",
    "only refunds can be recorded on cancelled or no-show stays":
        "onlyRefundsOnCancelledStays",
};
