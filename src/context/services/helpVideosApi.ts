import { api } from "./index";

export interface HelpTutorialVideo {
    id: string;
    youtubeUrl: string;
    youtubeVideoId: string;
    title: string;
    titleAm: string | null;
    description: string | null;
    descriptionAm: string | null;
    category: string;
    durationLabel: string | null;
    targetRoles: string[];
    isActive: boolean;
    sortOrder: number;
    createdAt: string;
    updatedAt: string;
}

export interface UpsertHelpVideoPayload {
    youtubeUrl: string;
    title: string;
    titleAm?: string | null;
    description?: string | null;
    descriptionAm?: string | null;
    category?: string;
    durationLabel?: string | null;
    targetRoles: string[];
    isActive?: boolean;
    sortOrder?: number;
}

export const helpVideosApi = api.injectEndpoints({
    endpoints: builder => ({
        listRoleHelpVideos: builder.query<
            {
                roleCode: string;
                isAdminView: boolean;
                items: HelpTutorialVideo[];
            },
            void
        >({
            query: () => ({
                url: "/help/videos",
                method: "GET",
            }),
            providesTags: ["HelpVideos"],
        }),
        listSuperAdminHelpVideos: builder.query<
            { items: HelpTutorialVideo[] },
            void
        >({
            query: () => ({
                url: "/super-admin/help-videos",
                method: "GET",
            }),
            providesTags: ["HelpVideos"],
        }),
        createHelpVideo: builder.mutation<
            HelpTutorialVideo,
            UpsertHelpVideoPayload
        >({
            query: body => ({
                url: "/super-admin/help-videos",
                method: "POST",
                body,
            }),
            invalidatesTags: ["HelpVideos"],
        }),
        updateHelpVideo: builder.mutation<
            HelpTutorialVideo,
            { id: string; body: Partial<UpsertHelpVideoPayload> }
        >({
            query: ({ id, body }) => ({
                url: `/super-admin/help-videos/${id}`,
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["HelpVideos"],
        }),
        deleteHelpVideo: builder.mutation<
            { deleted: boolean; id: string },
            string
        >({
            query: id => ({
                url: `/super-admin/help-videos/${id}`,
                method: "DELETE",
            }),
            invalidatesTags: ["HelpVideos"],
        }),
        seedDefaultHelpVideos: builder.mutation<{ inserted: number }, void>({
            query: () => ({
                url: "/super-admin/help-videos/seed-defaults",
                method: "POST",
            }),
            invalidatesTags: ["HelpVideos"],
        }),
    }),
});

export const {
    useListRoleHelpVideosQuery,
    useListSuperAdminHelpVideosQuery,
    useCreateHelpVideoMutation,
    useUpdateHelpVideoMutation,
    useDeleteHelpVideoMutation,
    useSeedDefaultHelpVideosMutation,
} = helpVideosApi;
