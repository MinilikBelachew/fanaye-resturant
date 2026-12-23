// Keep previously selected rows available while the user searches another page.
export function lookupRows<T extends { id: string }>(
    current: T[],
    picked: T[],
    sameScope: boolean,
) {
    if (!sameScope || !picked.length) return current;
    const ids = new Set(current.map(row => row.id));
    return [...current, ...picked.filter(row => !ids.has(row.id))];
}
