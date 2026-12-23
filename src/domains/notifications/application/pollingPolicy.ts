export function pollingOptions(connected: boolean, mode: "live" | "inventory") {
    const live = mode === "live";
    return {
        pollingInterval: live
            ? connected
                ? 10_000
                : 5_000
            : connected
              ? 60_000
              : 30_000,
        skipPollingIfUnfocused: !live,
        refetchOnFocus: true,
        refetchOnReconnect: true,
    };
}
