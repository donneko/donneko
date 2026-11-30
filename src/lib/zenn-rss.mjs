import sax from "sax";
import { normalizeZennUrl } from "./zenn-url.mjs";

export const ZENN_FEED_URL = "https://zenn.dev/donneko/feed";
const TIMEOUT_MS = 5_000;
const MAX_FEED_BYTES = 2 * 1024 * 1024;

/** HTMLはテキスト化するだけで描画しない。本文（content:encoded）は読み込まない。 */
function plainText(value) {
    const parser = sax.parser(false, { lowercase: true });
    let text = "";
    let hiddenDepth = 0;
    parser.onopentag = ({ name, isSelfClosing }) => {
        if (hiddenDepth || ["script", "style"].includes(name)) {
            if (!isSelfClosing) hiddenDepth++;
        } else {
            text += " ";
        }
    };
    parser.onclosetag = () => {
        if (hiddenDepth) hiddenDepth--;
        else text += " ";
    };
    parser.ontext = (value) => {
        if (!hiddenDepth) text += value;
    };
    parser.oncdata = parser.ontext;
    parser.write(`<text>${value}</text>`).close();
    return text.replace(/\s+/g, " ").trim();
}

/** @param {string} xml @returns {import("./zenn-merge.mjs").ZennArticle[]} */
export function parseZennRss(xml) {
    const parser = sax.parser(true, { strictEntities: true });
    const stack = [];
    const articles = [];
    let fields;
    let hasChannel = false;
    parser.ondoctype = () => {
        throw new Error("RSSのDOCTYPEは許可しません");
    };
    parser.onopentag = ({ name }) => {
        stack.push(name);
        const path = stack.join("/");
        if (path === "rss/channel") hasChannel = true;
        if (path === "rss/channel/item") fields = {};
    };
    const collect = (text) => {
        if (
            fields &&
            stack.length === 4 &&
            ["title", "description", "link", "pubDate"].includes(stack[3])
        ) {
            fields[stack[3]] = (fields[stack[3]] ?? "") + text;
        }
    };
    parser.ontext = collect;
    parser.oncdata = collect;
    parser.onclosetag = () => {
        if (stack.join("/") === "rss/channel/item") {
            const zennUrl = normalizeZennUrl(fields.link);
            const publishedAt = new Date(fields.pubDate);
            // タイトルはプレーンテキスト。<T>などの表記もAstro側でエスケープして保つ。
            const title = (fields.title ?? "").trim();
            if (zennUrl && title && Number.isFinite(publishedAt.getTime())) {
                articles.push({
                    zennUrl,
                    title,
                    description: plainText(fields.description ?? ""),
                    publishedAt,
                });
            }
            fields = undefined;
        }
        stack.pop();
    };
    parser.write(xml).close();
    if (!hasChannel || stack.length) throw new Error("Zenn RSSの形式が不正です");
    return articles;
}

/**
 * 保存ファイルを作らず、同じ実行プロセス内の最後の成功結果だけを再利用する。
 * @param {{fetch?: typeof globalThis.fetch, timeoutMs?: number, warn?: (message: string) => void}} [options]
 */
export function createZennFeedReader({
    fetch = globalThis.fetch,
    timeoutMs = TIMEOUT_MS,
    warn = console.warn,
} = {}) {
    /** @type {import("./zenn-merge.mjs").ZennArticle[]} */
    let lastSuccess = [];
    return async () => {
        try {
            const response = await fetch(ZENN_FEED_URL, {
                signal: AbortSignal.timeout(timeoutMs),
                headers: { Accept: "application/rss+xml, application/xml, text/xml" },
                redirect: "error",
            });
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            // 本文の受信もタイムアウト対象。過大なフィードは読み込みを打ち切る。
            if (!response.body) throw new Error("RSSのレスポンス本文がありません");
            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let xml = "";
            let bytes = 0;
            try {
                while (true) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    bytes += value.byteLength;
                    if (bytes > MAX_FEED_BYTES) throw new Error("RSSのサイズが上限を超えました");
                    xml += decoder.decode(value, { stream: true });
                }
                xml += decoder.decode();
            } finally {
                await reader.cancel();
            }
            lastSuccess = parseZennRss(xml);
        } catch (error) {
            warn(
                `[zenn] RSS取得失敗。メモリ内の前回成功データ${lastSuccess.length}件と手動Markdownで継続します: ${error instanceof Error ? error.message : String(error)}`
            );
        }
        return lastSuccess;
    };
}
