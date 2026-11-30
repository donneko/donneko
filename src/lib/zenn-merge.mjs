import { normalizeZennUrl } from "./zenn-url.mjs";

/**
 * @typedef {object} ZennArticle
 * @property {string} zennUrl
 * @property {string} [title]
 * @property {string} [description]
 * @property {Date} [publishedAt]
 * @property {boolean} [draft]
 */

/**
 * URLだけで統合する純粋関数。手動の下書きはRSS側も非公開にする。
 * 手動Markdown同士は呼び出し側のID順で先頭を優先（draftは常に優先）。
 * @param {ZennArticle[]} manualArticles
 * @param {ZennArticle[]} rssArticles
 */
export function mergeZennArticles(manualArticles, rssArticles) {
    const rss = indexArticles(rssArticles);
    const manual = indexArticles(manualArticles);
    const urls = new Set([...rss.keys(), ...manual.keys()]);
    return [...urls].flatMap((zennUrl) => {
        const override = manual.get(zennUrl);
        if (override?.draft) return [];
        const article = rss.get(zennUrl);
        return [
            {
                zennUrl,
                title:
                    override?.title ??
                    article?.title ??
                    `Zennの記事（${zennUrl.split("/").at(-1)}）`,
                description: override?.description ?? article?.description ?? "",
                publishedAt: override?.publishedAt ?? article?.publishedAt,
            },
        ];
    });
}

/** @param {ZennArticle[]} articles */
function indexArticles(articles) {
    /** @type {Map<string, ZennArticle>} */
    const result = new Map();
    for (const article of articles) {
        const url = normalizeZennUrl(article.zennUrl);
        if (url && (!result.has(url) || article.draft)) result.set(url, article);
    }
    return result;
}
