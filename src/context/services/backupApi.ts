import { api } from "./index";

export type BackupInterval = "DAILY" | "TWICE_DAILY" | "WEEKLY" | "MANUAL";

export type GlobalBackupSettings = {
    interval: BackupInterval;
    enabled: boolean;
    sendHour: number;
};

export type OwnerBackupStatus = {
    tenantId: string;
    tenantName: string;
    telegramLinked: boolean;
    telegramChatId?: string;
    telegramUsername?: string;
    deepLinkUrl: string;
    botUsername: string;
    lastBackupAt?: string;
    lastBackupStatus: "SUCCESS" | "FAILED" | "NEVER";
    lastBackupSizeKb?: number;
    lastBackupRowsCount?: number;
    globalInterval: BackupInterval;
};

export type TenantBackupSummary = {
    tenantId: string;
    tenantName: string;
    telegramLinked: boolean;
    telegramChatId?: string;
    telegramUsername?: string;
    lastBackupAt?: string;
    lastBackupStatus: "SUCCESS" | "FAILED" | "NEVER";
    lastBackupSizeKb?: number;
    lastBackupBillsCount?: number;
};

export type BackupTableSummary = {
    tableName: string;
    recordsCount: number;
};

export type BackupPreviewResponse = {
    valid: boolean;
    tenantId: string;
    tenantName: string;
    exportedAt: string;
    fileSizeKb: number;
    tables: BackupTableSummary[];
    totalRecords: number;
    totalStatements: number;
    isTenantMatch: boolean;
};

export type PlatformBackupInterval =
    | "EVERY_6_HOURS"
    | "TWICE_DAILY"
    | "DAILY"
    | "WEEKLY"
    | "MANUAL";

export type PlatformBackupHistoryItem = {
    id: string;
    fileName: string;
    driveFileId?: string;
    webViewLink?: string;
    sizeBytes: number;
    encrypted: boolean;
    durationMs: number;
    status: "SUCCESS" | "FAILED";
    error?: string;
    triggeredBy: "MANUAL" | "CRON";
    createdAt: string;
};

export type PlatformDriveBackupStatus = {
    oauthConfigured: boolean;
    encryptionConfigured: boolean;
    pgDumpAvailable: boolean;
    redirectUri: string;
    isRunning: boolean;
    connected: boolean;
    email: string | null;
    displayName: string | null;
    connectedAt: string | null;
    folderId: string | null;
    folderName: string;
    folderUrl: string | null;
    enabled: boolean;
    interval: PlatformBackupInterval;
    sendHour: number;
    retentionCount: number;
    encryptBackups: boolean;
    telegramChatId: string;
    lastBackupAt: string | null;
    lastBackupStatus: "SUCCESS" | "FAILED" | "NEVER";
    lastBackupError: string | null;
    lastBackupFileName: string | null;
    lastBackupSizeBytes: number | null;
    lastBackupWebViewLink: string | null;
    history: PlatformBackupHistoryItem[];
};

export type SuperAdminBackupOverview = {
    globalSettings: GlobalBackupSettings;
    botUsername: string;
    totalTenants: number;
    linkedTenants: number;
    tenants: TenantBackupSummary[];
    pagination?: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
};

export const backupApi = api.injectEndpoints({
    overrideExisting: true,
    endpoints: builder => ({
        // Owner Endpoints
        getOwnerBackupStatus: builder.query<OwnerBackupStatus, void>({
            query: () => "/backup/my-status",
            providesTags: ["Backup"],
        }),
        sendBackupToMyTelegram: builder.mutation<
            { success: boolean; filename: string; sizeKb: number },
            void
        >({
            query: () => ({
                url: "/backup/my-telegram/send-now",
                method: "POST",
            }),
            invalidatesTags: ["Backup"],
        }),
        unlinkMyTelegram: builder.mutation<{ success: boolean }, void>({
            query: () => ({
                url: "/backup/my-telegram/unlink",
                method: "DELETE",
            }),
            invalidatesTags: ["Backup"],
        }),
        previewBackup: builder.mutation<BackupPreviewResponse, FormData>({
            query: formData => ({
                url: "/backup/preview",
                method: "POST",
                body: formData,
            }),
        }),
        restoreMyBackup: builder.mutation<
            {
                tenantId: string;
                tenantName: string;
                statementsCount: number;
                success: boolean;
            },
            FormData
        >({
            query: formData => ({
                url: "/backup/restore",
                method: "POST",
                body: formData,
            }),
            invalidatesTags: ["Backup", "Menu", "Branches"],
        }),

        // Super Admin Endpoints
        getSuperAdminBackupOverview: builder.query<
            SuperAdminBackupOverview,
            { page?: number; limit?: number; search?: string } | void
        >({
            query: params => ({
                url: "/backup/super-admin/overview",
                params: params || undefined,
            }),
            providesTags: ["Backup"],
        }),
        updateGlobalBackupSettings: builder.mutation<
            { success: boolean; settings: GlobalBackupSettings },
            GlobalBackupSettings
        >({
            query: body => ({
                url: "/backup/super-admin/settings",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Backup"],
        }),
        triggerBackupAllTenants: builder.mutation<
            {
                totalTenants: number;
                sentCount: number;
                failedCount: number;
                results: unknown[];
            },
            void
        >({
            query: () => ({
                url: "/backup/super-admin/trigger-all",
                method: "POST",
            }),
            invalidatesTags: ["Backup"],
        }),
        sendBackupToTenantTelegram: builder.mutation<
            { success: boolean },
            string
        >({
            query: tenantId => ({
                url: `/backup/super-admin/send/${tenantId}`,
                method: "POST",
            }),
            invalidatesTags: ["Backup"],
        }),
        getPlatformDriveBackupStatus: builder.query<
            PlatformDriveBackupStatus,
            void
        >({
            query: () => "/backup/super-admin/gdrive/status",
            providesTags: ["Backup"],
        }),
        getPlatformDriveAuthUrl: builder.mutation<
            { url: string; redirectUri: string },
            { locale?: string } | void
        >({
            query: arg => ({
                url: "/backup/super-admin/gdrive/auth-url",
                method: "GET",
                params: arg?.locale ? { locale: arg.locale } : undefined,
            }),
        }),
        updatePlatformDriveBackupSettings: builder.mutation<
            PlatformDriveBackupStatus,
            {
                enabled?: boolean;
                interval?: PlatformBackupInterval;
                sendHour?: number;
                retentionCount?: number;
                encryptBackups?: boolean;
                folderName?: string;
                telegramChatId?: string;
            }
        >({
            query: body => ({
                url: "/backup/super-admin/gdrive/settings",
                method: "POST",
                body,
            }),
            invalidatesTags: ["Backup"],
        }),
        runPlatformDriveBackupNow: builder.mutation<
            { success: boolean; backup: PlatformBackupHistoryItem },
            void
        >({
            query: () => ({
                url: "/backup/super-admin/gdrive/backup-now",
                method: "POST",
            }),
            invalidatesTags: ["Backup"],
        }),
        disconnectPlatformDriveBackup: builder.mutation<
            { success: boolean },
            void
        >({
            query: () => ({
                url: "/backup/super-admin/gdrive/disconnect",
                method: "POST",
            }),
            invalidatesTags: ["Backup"],
        }),
        testPlatformDriveTelegram: builder.mutation<
            { success: boolean; chatId: string; botUsername: string },
            { telegramChatId?: string } | void
        >({
            query: body => ({
                url: "/backup/super-admin/gdrive/test-telegram",
                method: "POST",
                body: body || {},
            }),
            invalidatesTags: ["Backup"],
        }),
    }),
});

export const {
    useGetOwnerBackupStatusQuery,
    useSendBackupToMyTelegramMutation,
    useUnlinkMyTelegramMutation,
    usePreviewBackupMutation,
    useRestoreMyBackupMutation,
    useGetSuperAdminBackupOverviewQuery,
    useUpdateGlobalBackupSettingsMutation,
    useTriggerBackupAllTenantsMutation,
    useSendBackupToTenantTelegramMutation,
    useGetPlatformDriveBackupStatusQuery,
    useGetPlatformDriveAuthUrlMutation,
    useUpdatePlatformDriveBackupSettingsMutation,
    useRunPlatformDriveBackupNowMutation,
    useDisconnectPlatformDriveBackupMutation,
    useTestPlatformDriveTelegramMutation,
} = backupApi;
