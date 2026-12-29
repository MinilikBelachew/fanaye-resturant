/** Normalized lowercase backend message -> shared.apiErrors.exact key (auto-generated). */
export const API_ERROR_CATALOG_OPS: Record<string, string> = {
    "only restaurant owners can access backup settings":
        "onlyOwnersBackupSettings",
    "only restaurant owners or managers can manage cloud sync":
        "onlyOwnersManagersSync",
    "only room service bills can be charged to a hotel room folio":
        "onlyRoomServiceFolio",
    "only the assigned waiter, cashier, reception, or manager can close this room session":
        "onlyAssignedCloseRoomSession",
    "only the receiving station operator or f&b/manager can accept":
        "onlyReceivingStationAccept",
    "only the receiving station operator or f&b/manager can reject":
        "onlyReceivingStationReject",
    "only the restaurant owner can approve ratings for the public website":
        "onlyOwnerApproveRatings",
    "only the restaurant owner can approve supply requests when owner approval is required":
        "onlyOwnerApproveSupply",
    "only the restaurant owner can enable the main warehouse":
        "onlyOwnerEnableWarehouse",
    "only the restaurant owner can reject supply requests when owner approval is required":
        "onlyOwnerRejectSupply",
    "only the table owner or a manager can move or reassign this table":
        "onlyOwnerOrManagerMoveTable",
    "only the waiter can request the bill": "onlyWaiterRequestBill",
    "only upcoming reservations can be cancelled or marked no-show":
        "onlyUpcomingResCancelled",
    "only your station bill requests can be cancelled here":
        "onlyStationBillCancel",
    "open table session not found": "openTableSessionNotFound",
    "openai returned an empty menu scan": "openAiEmptyMenuScan",
    "openai returned an empty receipt scan": "openAiEmptyReceiptScan",
    "openai returned invalid json": "openAiInvalidJson",
    "opening float must be zero or a positive amount":
        "openingFloatNonNegative",
    "order item not found": "orderItemNotFound",
    "order not found": "orderNotFound",
    "orders with recorded payments cannot be reassigned":
        "paidOrdersCannotReassign",
    "output ingredient cannot also be an input in the same batch. use a separate peeled/produced item (e.g. raw onion → peeled onion)":
        "outputIngredientNotInput",
    "output ingredient not found": "outputIngredientNotFound",
    "outside breakfast redeem window": "outsideBreakfastWindow",
    "outside order not found": "outsideOrderNotFound",
    "owner email and phone belong to two different existing accounts":
        "ownerEmailPhoneDifferent",
    "owner role has full access and cannot be edited": "ownerRoleNotEditable",
    "paid or closed orders cannot be reassigned": "paidOrClosedCannotReassign",
    "pair this tablet to a restaurant before unlocking the shared floor":
        "pairTabletUnlockFloor",
    "pass fromlocationid or use a branch-scoped account":
        "passLocationIdOrBranch",
    "password must be at least 6 characters": "passwordMinSix",
    "payment amount must be greater than zero": "paymentAmountPositive",
    "payment bank not found": "paymentBankNotFound",
    "payment can only be submitted after promotion is marked done":
        "paymentAfterPromotionDone",
    "payment method must be cash or transfer": "paymentMethodCashOrTransfer",
    "payment not found": "paymentNotFound",
    "payment transaction logs are restricted": "paymentLogsRestricted",
    "payroll is for managers and owners": "payrollOwnersManagers",
    "payroll line not found": "payrollLineNotFound",
    "payroll run not found": "payrollRunNotFound",
    "this payroll run belongs to another branch": "payrollRunOtherBranch",
    "a payroll run already exists for this branch and period":
        "payrollRunDuplicate",
    "only draft payroll runs can be recalculated": "payrollRunRecalcDraftOnly",
    "cannot cancel a paid payroll run": "payrollRunCancelPaid",
    "cannot cancel a run that already has paid lines":
        "payrollRunCancelHasPaidLines",
    "only restaurant owners can update tenant payroll defaults":
        "payrollTenantSettingsOwnerOnly",
    "select a branch to set a branch-level override":
        "payrollSelectBranchOverride",
    "advance not found": "advanceNotFound",
    "cannot cancel an already settled advance": "advanceCancelSettled",
    "detach this advance from its draft payroll line before cancelling":
        "advanceDetachBeforeCancel",
    "advance is already cancelled": "advanceAlreadyCancelled",
    "advance can no longer be changed": "advanceCannotChange",
    "advance is already attached to another payroll line":
        "advanceAlreadyAttached",
    "shortage record not found": "shortageRecordNotFound",
    "this shortage is already settled": "shortageAlreadySettled",
    "shortage is already linked to another payroll line":
        "shortageAlreadyLinked",
    "no eligible unpaid lines to split tips": "tipPoolNoEligibleLines",
    "selected staff have zero recorded days or hours for weighted split. use equal split instead":
        "tipPoolZeroWeight",
    "cannot distribute tips on a paid or cancelled run": "tipPoolRunLocked",
    "phase 2 transfers must ship from the main warehouse":
        "phase2TransfersWarehouse",
    "pick a staff member for this leave": "pickStaffForLeave",
    "pick a store location, or enable a main warehouse": "pickStoreOrWarehouse",
    "pick at least one item when starting a selected-item count":
        "pickItemForSelectedCount",
    "place not found": "placeNotFound",
    "plan not found": "planNotFound",
    "platform super admin or market reporter access required":
        "superAdminOrMarketReporter",
    "platform super admin access required": "superAdminRequired",
    "platform super-admin access required": "superAdminRequiredHyphen",
    "please clock in to start a shift before sending meat to the kitchen":
        "clockInBeforeMeatKitchen",
    "please link your telegram account first by tapping the connect telegram button":
        "linkTelegramFirst",
    "please provide the restaurant name": "provideRestaurantName",
    "please upload a valid .sql.gz or .sql file": "uploadValidSqlFile",
    "price rule not found": "priceRuleNotFound",
    "production is only allowed at main warehouse or a restaurant store":
        "productionLocationRestricted",
    "production location not found": "productionLocationNotFound",
    "promotion request not found": "promotionRequestNotFound",
    "provide a name or code to update": "provideNameOrCodeUpdate",
    "provide either membershipid or tenantid to impersonate":
        "provideMembershipOrTenant",
    "published site not found": "publishedSiteNotFound",
    "purchase handover not found": "purchaseHandoverNotFound",
    "push drops must ship from the main warehouse": "pushDropsFromWarehouse",
    "quantity must be a positive whole number": "quantityWholeNumber",
    "receipt amount only applies to transfer payments":
        "receiptAmountTransferOnly",
    "receipt image is required": "receiptImageRequired",
    "receipt not found": "receiptNotFound",
    "receiving waiter has no pin configured": "receivingWaiterNoPin",
    "reconciliation not found": "reconciliationNotFound",
    "reconciliation review is for branch managers and owners":
        "reconciliationReviewManager",
    "resolve pending bank transfer verification before posting to room folio":
        "resolveTransferBeforeFolio",
    "resolve pending cancellation or change requests before posting to room folio":
        "resolveApprovalsBeforeFolio",
    "restaurant brand name is required": "restaurantBrandRequired",
    "restaurant not found": "restaurantNotFound",
    "restaurant not found. please check the exact restaurant name provided by your administrator":
        "restaurantNotFoundCheckExact",
    "restaurant pairing is required before pin login":
        "restaurantPairingRequired",
    "restaurant site not found": "restaurantSiteNotFound",
    "restaurant workspace not found": "restaurantWorkspaceNotFound",
    "restricted to platform super admins": "restrictedSuperAdmins",
    "role not found": "roleNotFound",
    "room already has an in-house guest": "roomAlreadyOccupied",
    "room archived": "roomArchived",
    "room is currently marked for cleaning. mark it clean before check-in":
        "roomNeedsCleaning",
    "room is out of order": "roomOutOfOrder",
    "room not found": "roomNotFound",
    "room service is disabled for this restaurant": "roomServiceDisabled",
    "room session already closed": "roomSessionAlreadyClosed",
    "room session is already closed": "roomSessionIsAlreadyClosed",
    "room session not found": "roomSessionNotFound",
    "run already paid": "runAlreadyPaid",
    "run has no lines": "runHasNoLines",
    "run is cancelled": "runCancelled",
    "sql query is empty or invalid": "sqlEmptyInvalid",
    "security rejection: dangerous postgresql function or system catalog access":
        "secDangerCatalog",
    "security rejection: multi-statement sql is strictly prohibited":
        "secMultiStatement",
    "security rejection: only read-only select queries are allowed":
        "secOnlySelect",
    "security rejection: only restaurant tables in the public schema are allowed":
        "secOnlyPublicTables",
    "security rejection: query could not be parsed as a safe select":
        "secUnparsedSelect",
    "security rejection: query does not contain required tenant isolation filter":
        "secMissingTenantFilter",
    "security rejection: query references a restricted column":
        "secRestrictedCol",
    "security rejection: query references a restricted table":
        "secRestrictedTable",
    "security rejection: select into is not permitted": "secSelectInto",
    "security rejection: sql comments and dollar quotes are not permitted":
        "secCommentsDollar",
    "security rejection: tenant isolation requires a valid restaurant id":
        "secTenantIdRequired",
    "security rejection: union and other set operations are not permitted":
        "secUnion",
    "select a branch to view materials": "selectBranchMaterials",
    "select a restaurant": "selectRestaurant",
    "select a subscription plan": "selectSubscriptionPlan",
    "select at least one material": "selectAtLeastOneMaterial",
    "select at least one payment bank": "selectAtLeastOneBank",
    "select up to 92 days and a valid page": "selectUpTo92Days",
    "selected chef was not found": "selectedChefNotFound",
    "selected driver not found or inactive": "selectedDriverNotFound",
    "selected waiter is not currently clocked in on an active shift":
        "selectedWaiterNotClockedIn",
    "shift assignment not found": "shiftAssignmentNotFound",
    "shift handover record not found": "shiftHandoverNotFound",
    "shift not found": "shiftNotFound",
    "shift session not found in this branch": "shiftSessionNotFoundBranch",
    "shift session not found": "shiftSessionNotFound",
    "slug must be at least 2 characters (letters, numbers, hyphens)":
        "slugMinTwo",
    "source and destination must differ": "sourceAndDestDiffer",
    "source branch to copy from was not found": "sourceBranchCopyNotFound",
    "source location not found": "sourceLocationNotFound",
    "staff hr is for managers and owners": "staffHrManagersOwners",
    "staff account required": "staffAccountRequired",
    "staff member does not belong to this branch": "staffNotInBranch",
    "staff member not found": "staffMemberNotFound",
    "staff member removed successfully": "staffMemberRemoved",
    "staff membership not found": "staffMembershipNotFound",
    "staff membership required to record finance entries":
        "staffMembershipFinance",
    "staff membership required": "staffMembershipRequired",
    "station direct order not found": "stationDirectOrderNotFound",
    "station inventory feature is disabled in branch settings":
        "stationInventoryDisabled",
    "station inventory requires station operator or f&b/manager access":
        "stationInventoryAccess",
    "station not found": "stationNotFound",
    "station recipe filter only works on a station store. pick a station store or another filter":
        "stationRecipeFilterOnly",
    "station request not found": "stationRequestNotFound",
    "station store could not be initialized": "stationStoreInitFailed",
    "station store not found": "stationStoreNotFound",
    "station transfer not found": "stationTransferNotFound",
    "stay not found": "stayNotFound",
    "super admin access required": "superAdminReqTitleCase",
    "supervisor floor manage is off. ask a manager to enable it":
        "supervisorFloorOff",
    "supply request not found": "supplyRequestNotFound",
    "supply requests must come from a restaurant branch store":
        "supplyRequestsBranchStore",
    "sync node token does not match tenant": "syncNodeMismatch",
    "system error event not found": "systemErrorEventNotFound",
    "table not found": "tableNotFound",
    "table number is required": "tableNumberRequired",
    "table session is closed": "tableSessionClosed",
    "table session not found": "tableSessionNotFound",
    "takeaway meat sale not found": "takeawayMeatSaleNotFound",
    "talent profile not found": "talentProfileNotFound",
    "talent request not found": "talentRequestNotFound",
    "target room is currently occupied": "targetRoomOccupied",
    "target room is out of order": "targetRoomOoo",
    "target room not found": "targetRoomNotFound",
    "target staff member for table reassignment not found in this branch":
        "targetStaffReassignNotFound",
    "target station store not found": "targetStationStoreNotFound",
    "target table not found": "targetTableNotFound",
    "target waiter must be clocked in on an open shift":
        "targetWaiterMustClockIn",
    "telegram webhook is not configured": "telegramWebhookNotConfigured",
    "tenant access required": "tenantAccessRequired",
    "tenant context is required": "tenantContextRequired",
    "tenant context required": "tenantContextRequiredShort",
    "tenant mismatch for sync request": "tenantMismatchSync",
    "tenant not found": "tenantNotFound",
    "tenant required": "tenantRequired",
    "testimonial not found": "testimonialNotFound",
    "that manager email is already used by another account":
        "managerEmailInUse",
    "that manager phone is already used by another account":
        "managerPhoneInUse",
    "that owner email is already used by another account": "ownerEmailInUse",
    "that owner phone is already used by another account": "ownerPhoneInUse",
    "the executive ai advisor is restricted exclusively to restaurant owners":
        "execAiOwnersOnly",
    "this pc is already licensed to another restaurant. uninstall and clear app data to switch restaurants":
        "pcLicensedOther",
    "this bank transaction has already been confirmed and processed previously. reusing receipts or past transfers is not permitted":
        "bankTxAlreadyConfirmed",
    "this bill is already fully paid. close the room session instead":
        "billAlreadyPaidCloseRoom",
    "this bill is already posted to the room folio": "billAlreadyPostedFolio",
    "this butcher is set to approve only — cannot record sales or send kitchen orders. change this in owner settings → butchery":
        "butcherApproveOnly",
    "this candidate has already been hired by another restaurant":
        "candidateHiredElsewhere",
    "this candidate is no longer available": "candidateUnavailable",
    "this counter order is already closed": "counterOrderAlreadyClosed",
    "this entry belongs to another branch": "entryOtherBranch",
    "this entry was changed elsewhere. reload and retry":
        "entryChangedElsewhere",
    "this is not your seating": "notYourSeating",
    "this is not your station": "notYourStation",
    "this is not your table": "notYourTable",
    "this material is still out on an open issue. archive it after all returns are approved":
        "materialStillOutArchive",
    "this material issue is already completed or cancelled":
        "materialIssueDoneOrCancelled",
    "this meat order was already claimed by another table":
        "meatAlreadyClaimed",
    "this order is assigned to a waiter. the waiter handles billing and payment":
        "orderAssignedWaiterBills",
    "this outside order belongs to another waiter": "outsideOrderOtherWaiter",
    "this restaurant is already activated on another pc. reset the desktop device license in super admin to activate a new computer":
        "restaurantActivatedOtherPc",
    "this room belongs to another waiter": "roomOtherWaiter",
    "this room is not assigned to you": "roomNotAssignedToYou",
    "this shift session is already closed": "shiftSessionAlreadyClosed",
    "this station is offline. a manager must turn it back on before tickets can be worked":
        "stationOfflineManagerEnable",
    "this table belongs to another waiter": "tableOtherWaiter",
    "this user is already a platform super admin": "userAlreadySuperAdmin",
    "this vendor has purchase history. deactivate it instead of deleting":
        "vendorHasHistoryDeactivate",
    "ticket not found": "ticketNotFound",
    "token verification failed": "tokenVerifyFailed",
    "too many pin attempts. wait 2 minutes and try again": "tooManyPinAttempts",
    "transfer already processed": "transferAlreadyProcessed",
    "transfer belongs to another branch": "transferOtherBranch",
    "transfer not found": "transferNotFound",
    "transferred cash amount cannot be negative": "transferredCashNonNegative",
    "transfers must go to a restaurant branch store": "transfersToBranchStore",
    "turn on image processing in the verify.et dashboard (image processing tab), then retry the photo. or type the transaction number":
        "turnOnImageVerifyEt",
    "type the telebirr/cbe transaction number, or enable image processing and send a receipt photo":
        "typeTelebirrOrPhoto",
    "type the transaction number from the receipt, or scan a receipt photo":
        "typeTxNumberOrScan",
    "unable to resolve preparation station": "unableResolveStation",
    "unit conversion not found": "unitConversionNotFound",
    "uploaded file must be between 1 byte and 5 mb": "uploadedFileSizeRange",
    "usable quantity cannot exceed purchased quantity": "usableGtPurchased",
    "user context not found": "userContextNotFound",
    "user is not associated with an active restaurant tenant":
        "userNoActiveTenant",
    "valid fileid uuid is required": "validFileUuidRequired",
    "vendor not found or inactive": "vendorNotFoundOrInactive",
    "vendor not found": "vendorNotFound",
    "verified via cheki.et": "verifiedViaCheki",
    "waiter pin must be exactly 4 digits": "waiterPinFourDigits",
    "waiter access required": "waiterAccessRequired",
    "waiter bill generation is not enabled for this branch":
        "waiterBillDisabled",
    "waiter menu is for waiters only": "waiterMenuWaitersOnly",
    "waiter not found": "waiterNotFound",
    "waiter tables are for waiters only": "waiterTablesWaitersOnly",
    "yield test not found": "yieldTestNotFound",
    "you are not assigned to this branch": "notAssignedBranch",
    "you can only accept deliveries for your branch store":
        "onlyAcceptBranchDeliveries",
    "you can only accept deliveries for your own station":
        "onlyAcceptStationDeliveries",
    "you can only accept handovers for your restaurant store":
        "onlyAcceptStoreHandovers",
    "you can only access your own station inventory": "onlyOwnStationInventory",
    "you can only cancel your own purchases": "onlyCancelOwnPurchases",
    "you can only fulfill station requests for your branch store":
        "onlyFulfillBranchRequests",
    "you can only manage stores in your branch": "onlyManageBranchStores",
    "you can only post production at your restaurant store":
        "onlyPostStoreProduction",
    "you can only reject deliveries for your branch store":
        "onlyRejectBranchDeliveries",
    "you can only reject deliveries for your own station":
        "onlyRejectStationDeliveries",
    "you can only reject handovers for your restaurant store":
        "onlyRejectStoreHandovers",
    "you can only reject station requests for your branch store":
        "onlyRejectBranchRequests",
    "you can only request leave for yourself": "onlyRequestLeaveSelf",
    "you can only send stock to stations in your branch":
        "onlySendStockBranchStations",
    "you can only stock your restaurant store": "onlyStockOwnStore",
    "you can only submit purchases for your restaurant store":
        "onlySubmitPurchasesStore",
    "you can only view inventory for your restaurant branch":
        "onlyViewBranchInventory",
    "you can only view inventory for your restaurant store":
        "onlyViewStoreInventory",
    "you can only view ledger entries for your restaurant store":
        "onlyViewStoreLedger",
    "you cannot close this table": "cannotCloseTable",
    "you cannot download this payment receipt": "cannotDownloadPaymentReceipt",
    "you have already shared feedback for this visit. thank you":
        "alreadySharedFeedback",
    "you have no shift assigned for today": "noShiftTodayMsg",
    "you must be on an active shift to manage outside orders":
        "mustActiveShiftOutside",
    "you must clock in to an active shift before collecting payment":
        "mustClockInCollectPayment",
    "you must clock in to an active shift before requesting a bill":
        "mustClockInRequestBill",
    "you must clock in to an active shift before taking direct orders":
        "mustClockInDirectOrders",
    "you must clock in to an active shift before taking orders":
        "mustClockInTakeOrders",
    "your account is not assigned to an active restaurant tenant on the cloud":
        "accountNotAssignedCloudTenant",
    "your role does not have permission to create market items":
        "noPermMarketItemsCreate",
    "your role does not have permission to edit market items":
        "noPermMarketItemsEdit",
    "your role does not have permission to manage categories":
        "noPermMarketCategories",
    "your role does not have permission to manage units": "noPermMarketUnits",
    "your role does not have permission to manage marketplaces":
        "noPermMarketplaces",
    "your role does not have permission to update market prices":
        "noPermMarketPrices",
    "base64data is required": "base64Required",
    "branchid and tenantid must be provided or configured":
        "branchTenantRequiredIntel",
    "branchid must belong to the current restaurant":
        "branchBelongCurrentRestaurant",
    "floorkioskviewmode must be table_grid or waiter_list":
        "kioskViewModeInvalid",
    "fromunit and tounit must differ": "fromToUnitDiffer",
    "locationid is required when no branch store is available":
        "locationIdRequiredNoStore",
    "periodend must be on or after periodstart": "periodEndAfterStart",
    "permissionids must be positive integers": "permissionIdsPositiveInts",
    "pg_dump binary not found on server. install postgresql-client or set pg_dump_bin":
        "pgDumpNotFound",
    "tenantid is required for platform staff": "tenantIdPlatformRequired",
    "tenantid is required": "tenantIdRequired",
    "x-hardware-hash header is required": "xHardwareHashRequired",
    "resolve the pending order approval before collecting payment":
        "pendingOrderApprovalMsg",
    "this bill changed. refresh it and check the new balance":
        "billChangedReloadMsg",
    "this bill has been settled. an authorized adjustment is required":
        "authAdjustmentRequiredMsg",
    "this cancellation would leave an overpayment. review the refund first":
        "authRefundRequiredMsg",
    "the business day is locked. request an authorized adjustment":
        "dailyCloseLockedMsg",
    "the bill and its supporting records disagree. ask a manager to reconcile them":
        "billReconcileMsg",
    "this transfer receipt or reference has already been used":
        "transferAlreadyUsedMsg",
    "the order changed. refresh and review it before continuing":
        "orderChangedFallbackMsg",
    "database unreachable": "dbUnreachable",
    "redis unreachable": "redisUnreachable",
    "internal server error": "internalServerError",
    "incoming cashier pin must be exactly 4 numeric digits":
        "incomingCashierPinDigits",
    "incoming waiter pin must be exactly 4 numeric digits":
        "incomingWaiterPinDigits",
    "receiving waiter pin must be exactly 4 digits": "receivingWaiterPinDigits",
    "cancelling a purchase requires purchase permission": "permCancelPurchase",
    "not allowed to approve supply requests": "permApproveSupplyReq",
    "not allowed to accept inventory transfers": "permAcceptTransfers",
    "not allowed to reject inventory transfers": "permRejectTransfers",
    "not allowed to send inventory transfers": "permSendTransfers",
    "not allowed to prepare supply requests": "permPrepareSupply",
    "not allowed to dispatch supply requests": "permDispatchSupply",
    "not allowed to reject supply requests": "permRejectSupply",
    "not allowed to request supply from the main warehouse":
        "permRequestSupply",
    "not allowed to post production batches": "permPostProduction",
    "not allowed to post yield tests": "permPostYield",
    "not allowed to edit yield tests": "permEditYield",
    "not allowed to delete yield tests": "permDeleteYield",
    "not allowed to manage units": "permManageUnits",
    "not allowed to manage unit conversions": "permManageConversions",
    "starting stock counts requires inventory count permission":
        "permStartCounts",
    "viewing stock counts requires inventory count permission":
        "permViewCounts",
    "updating stock counts requires inventory count permission":
        "permUpdateCounts",
    "posting stock counts requires inventory count permission":
        "permPostCounts",
    "deleting stock counts requires inventory count permission":
        "permDeleteCounts",
    "a draft count already exists for this store. finish or delete that draft first.":
        "draftCountExistsDeleteFirst",
    "a draft count already exists for this store. finish or use that session.":
        "draftCountExistsUseSession",
    "no items match this count filter.": "countFilterNoItems",
    "only draft counts can be deleted.": "onlyDraftCountsDeletable",
    "wastage logging requires wastage permission": "permWastage",
    "submitting a purchase requires purchase permission": "permSubmitPurchase",
    "purchase handovers require purchase or inventory permission":
        "permPurchaseHandovers",
    "receiving purchases requires receive or inventory management permission":
        "permReceivePurchases",
    "offline sync is not enabled on this instance": "offlineSyncDisabled",
    "sync cycle already in progress": "syncCycleInProgress",
    "missing cloud_sync_url or tenant_id": "missingCloudSyncEnv",
    "cloud server not reachable. operating offline safely":
        "cloudNotReachableOffline",
    "leave type has requests — deactivated instead of deleted":
        "leaveTypeDeactivated",
    "station has associated menu items, orders, or history and was deactivated":
        "stationDeactivatedHistory",
    "no tables deleted. close open sessions first": "noTablesDeletedOpenFirst",
    "slug must be lowercase letters, numbers, and hyphens":
        "slugLowercaseRules",
    "plan code must be letters, numbers, or underscores": "planCodeRules",
};
