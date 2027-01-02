import { configureStore } from "@reduxjs/toolkit";
import { setupListeners } from "@reduxjs/toolkit/query";
import menuReducer from "./slices/menuSlice";
import identityReducer from "./slices/identitySlice";
import opsReducer from "./slices/opsSlice";
import stationReducer from "./slices/stationSlice";
import notificationsReducer from "./slices/notificationsSlice";
import { api } from "./services";
import "./services/authApi";
import "./services/shiftsApi";
import "./services/floorApi";
import "./services/ordersApi";
import "./services/stationsApi";
import "./services/billingApi";
import "./services/roomsApi";
import "./services/cashApi";
import "./services/reconciliationApi";
import "./services/dailyCloseApi";
import "./services/menuApi";
import "./services/staffApi";
import "./services/waiterPerformanceApi";
import "./services/siteApi";
import "./services/superAdminApi";
import "./services/platformPlansApi";
import "./services/auditApi";
import "./services/notificationsApi";
import "./services/branchesApi";
import "./services/inventoryApi";
import "./services/managerReportsApi";
import "./services/feedbackApi";
import "./services/menuEngineeringApi";
import "./services/backupApi";
import "./services/paymentBanksApi";
import "./services/creditApi";

export const store = configureStore({
    reducer: {
        menu: menuReducer,
        identity: identityReducer,
        ops: opsReducer,
        station: stationReducer,
        notifications: notificationsReducer,
        [api.reducerPath]: api.reducer,
    },
    middleware: getDefaultMiddleware =>
        getDefaultMiddleware().concat(api.middleware),
    devTools: process.env.NODE_ENV !== "production" ? { maxAge: 15 } : false,
});

if (typeof window !== "undefined") {
    setupListeners(store.dispatch);
}

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
