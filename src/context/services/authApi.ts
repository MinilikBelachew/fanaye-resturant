import type {
    AuthAbilityResponse,
    AuthMeResponse,
    LoginResponse,
} from "@/domains/identity/domain/authContext";
import { loginErrorMessage } from "@/domains/identity/infrastructure/authSession";
import { api } from "./index";

export interface TerminalStaffMember {
    id: string;
    name: string;
    role: string;
    email?: string | null;
    tenantId: string;
    tenantSlug?: string;
}

export interface PinTenantMatch {
    userId: string;
    email?: string;
    displayName: string;
    tenantId: string;
    tenantName: string;
    role: string;
}

export const authApi = api.injectEndpoints({
    endpoints: builder => ({
        login: builder.mutation<
            LoginResponse,
            { identifier: string; password: string; remember?: boolean }
        >({
            query: ({ identifier, password, remember = true }) => ({
                url: "/auth/login",
                method: "POST",
                body: { identifier, password, remember },
            }),
            transformErrorResponse: response => ({
                status: response.status,
                message: loginErrorMessage(response.data),
            }),
        }),
        pinLogin: builder.mutation<
            LoginResponse,
            {
                pin: string;
                staffId?: string;
                tenantSlug?: string;
                remember?: boolean;
            }
        >({
            query: ({ pin, staffId, tenantSlug, remember = true }) => ({
                url: "/auth/pin-login",
                method: "POST",
                body: { pin, staffId, tenantSlug, remember },
            }),
            transformErrorResponse: (response: {
                status: number;
                data: unknown;
            }) => {
                const data = response.data as {
                    message?: string;
                    error?: string;
                    matches?: PinTenantMatch[];
                };
                return {
                    status: response.status,
                    message: loginErrorMessage(response.data),
                    error: data?.error,
                    matches: data?.matches,
                };
            },
        }),
        getTerminalStaff: builder.query<
            { staff: TerminalStaffMember[] },
            { tenantId: string }
        >({
            query: ({ tenantId }) => ({
                url: "/auth/terminal/staff",
                method: "GET",
                params: { tenantId },
            }),
        }),
        refresh: builder.mutation<
            { token: string; tokenExpires: number },
            void
        >({
            query: () => ({
                url: "/auth/refresh",
                method: "POST",
                body: {},
            }),
        }),
        me: builder.query<AuthMeResponse, void>({
            query: () => ({
                url: "/auth/me",
                method: "GET",
            }),
            providesTags: ["Auth"],
        }),
        ability: builder.query<AuthAbilityResponse, void>({
            query: () => ({
                url: "/auth/ability",
                method: "GET",
            }),
            providesTags: ["Auth"],
        }),
        logout: builder.mutation<void, void>({
            query: () => ({
                url: "/auth/logout",
                method: "POST",
            }),
            invalidatesTags: ["Auth", "Shift"],
        }),
        verifyTenant: builder.mutation<
            {
                tenant: {
                    id: string;
                    name: string;
                    slug: string;
                };
            },
            { identifier: string }
        >({
            query: body => ({
                url: "/auth/verify-tenant",
                method: "POST",
                body,
            }),
        }),
        updateMe: builder.mutation<
            unknown,
            {
                password?: string;
                oldPassword?: string;
                firstName?: string;
                lastName?: string;
                email?: string;
            }
        >({
            query: body => ({
                url: "/auth/me",
                method: "PATCH",
                body,
            }),
            invalidatesTags: ["Auth"],
        }),
    }),
});

export const {
    useLoginMutation,
    usePinLoginMutation,
    useGetTerminalStaffQuery,
    useMeQuery,
    useAbilityQuery,
    useUpdateMeMutation,
    useLogoutMutation,
    useRefreshMutation,
    useVerifyTenantMutation,
} = authApi;
