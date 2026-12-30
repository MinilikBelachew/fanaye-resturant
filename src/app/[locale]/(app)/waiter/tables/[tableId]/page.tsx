import WaiterTableDetail from "@/domains/floor/ui/WaiterTableDetail";

export default async function WaiterTablePage({
    params,
    searchParams,
}: {
    params: Promise<{ tableId: string }>;
    searchParams?: Promise<{ sessionId?: string }>;
}) {
    const { tableId } = await params;
    const resolvedSearch = searchParams ? await searchParams : undefined;
    return (
        <WaiterTableDetail
            tableId={tableId}
            initialSessionId={resolvedSearch?.sessionId}
        />
    );
}
