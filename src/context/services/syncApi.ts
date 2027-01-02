import { api } from "./index";
import type { LoginResponse } from "@/domains/identity/domain/authContext";

export const DEFAULT_CLOUD_SYNC_URL =
    process.env.NEXT_PUBLIC_CLOUD_SYNC_URL?.trim() || "https://restorch.com";

export type SyncStatusResponse = {
    offlineSyncEnabled: boolean;
    cloudSyncUrl: string;
    tenantId: string;
    cloudReachable: boolean;
    lastSyncedAt: string | null;
    lastPulledSeq?: string;
    pendingOrdersCount: number;
    pendingBillsCount: number;
    pendingOutboxCount?: number;
    failedOutboxCount?: number;
    lastSyncError?: string | null;
    pendingByCategory?: {
        menusAndCatalog: number;
        ordersAndBills: number;
        filesAndMedia: number;
        other: number;
    };
    localServerIp?: string;
    availableIps?: { name: string; ip: string }[];
};

export type PullFromCloudRequest = {
    cloudUrl: string;
    tenantId: string;
    token?: string;
    downloadImages?: boolean;
};

export type PullFromCloudResponse = {
    success: boolean;
    message: string;
    tenantId: string;
    tenantName: string;
    statementsExecuted: number;
    imagesCachedCount: number;
    syncedAt: string;
};

export type FirstTimeSetupRequest = {
    cloudUrl: string;
    email: string;
    password: string;
    downloadImages?: boolean;
};

export type SyncConfigUpdateRequest = {
    cloudSyncUrl?: string;
    tenantId?: string;
    cloudSyncToken?: string;
    offlineSyncEnabled?: boolean;
};

export const syncApi = api.injectEndpoints({
    endpoints: build => ({
        getSyncStatus: build.query<SyncStatusResponse, void>({
            query: () => "/sync/status",
            providesTags: ["Sync"],
        }),
        firstTimeSetup: build.mutation<LoginResponse, FirstTimeSetupRequest>({
            query: body => ({
                url: "/sync/first-time-setup",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Sync", "Auth"],
        }),
        pullAllFromCloud: build.mutation<
            PullFromCloudResponse,
            PullFromCloudRequest
        >({
            query: body => ({
                url: "/sync/pull-all",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Sync"],
        }),
        triggerSyncNow: build.mutation<
            {
                status: string;
                message: string;
                pushedCount?: number;
                pulledCount?: number;
            },
            void
        >({
            query: () => ({
                url: "/sync/trigger-now",
                method: "POST",
            }),
            invalidatesTags: ["Sync"],
        }),
        updateSyncConfig: build.mutation<
            SyncStatusResponse,
            SyncConfigUpdateRequest
        >({
            query: body => ({
                url: "/sync/configure",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Sync"],
        }),
    }),
    overrideExisting: true,
});

export const {
    useGetSyncStatusQuery,
    useFirstTimeSetupMutation,
    usePullAllFromCloudMutation,
    useTriggerSyncNowMutation,
    useUpdateSyncConfigMutation,
} = syncApi;
