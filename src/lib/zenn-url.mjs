/** Zennの記事URLだけを受け付け、クエリ・フラグメント・末尾スラッシュを除く。 */
export function normalizeZennUrl(value) {
    if (typeof value !== "string" || /[\\\p{Cc}\s]/u.test(value.trim())) return undefined;
    try {
        const url = new URL(value.trim());
        if (
            url.protocol !== "https:" ||
            url.hostname !== "zenn.dev" ||
            url.port ||
            url.username ||
            url.password ||
            !/^\/[a-z0-9_]+\/articles\/[a-z0-9_-]+\/?$/.test(url.pathname)
        ) {
            return undefined;
        }
        return `https://zenn.dev${url.pathname.replace(/\/$/, "")}`;
    } catch {
        return undefined;
    }
}
