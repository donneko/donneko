import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { normalizeZennUrl } from "../src/lib/zenn-url.mjs";
import { mergeZennArticles } from "../src/lib/zenn-merge.mjs";
import { createZennFeedReader, parseZennRss, ZENN_FEED_URL } from "../src/lib/zenn-rss.mjs";

const xml = await readFile(new URL("./fixtures/zenn.xml", import.meta.url), "utf8");
const url = (slug) => `https://zenn.dev/donneko/articles/${slug}`;

test("Zenn記事のhttps URLだけを受け付け、URLの表記違いを正規化する", () => {
    for (const suffix of ["", "/", "?utm_source=rss", "/?a=1#heading", "#heading"]) {
        assert.equal(normalizeZennUrl(url("article") + suffix), url("article"));
    }
    assert.equal(normalizeZennUrl(" https://ZENN.DEV/donneko/articles/article/ "), url("article"));
    for (const invalid of [
        "http://zenn.dev/donneko/articles/article",
        "javascript:alert(1)",
        "https://zenn.dev.evil.test/donneko/articles/article",
        "https://evil.test/donneko/articles/article",
        "https://zenn.dev@evil.test/donneko/articles/article",
        "https://user@zenn.dev/donneko/articles/article",
        "https://zenn.dev:8080/donneko/articles/article",
        "//zenn.dev/donneko/articles/article",
        "https://zenn.dev/donneko",
        "https://zenn.dev/donneko/feed",
        "https://zenn.dev/donneko/books/article",
        "https://zenn.dev/donneko/scraps/article",
        url("article") + "/edit",
        url("article") + "\\",
        url("art%69cle"),
        url("art\nicle"),
        "",
        undefined,
    ])
        assert.equal(normalizeZennUrl(invalid), undefined, invalid);
});

test("RSSはメタ情報だけを取り出し、HTMLを安全なテキストに変換する", () => {
    const articles = parseZennRss(xml);
    assert.equal(articles.length, 5);
    assert.equal(articles[0].zennUrl, url("rss-only"));
    assert.equal(articles[0].title, "RSSだけ & <テキスト>");
    assert.equal(articles[0].description, "安全な 概要 & 日本語");
    assert.equal(articles[0].publishedAt.toISOString(), "2026-03-10T00:00:00.000Z");
    assert.doesNotMatch(
        JSON.stringify(articles),
        /RSS_BODY|RSS_SCRIPT|onerror|<p>|BOOK_|INVALID_DATE/
    );
    for (const invalid of [
        "<html>error</html>",
        "<rss><channel><item></rss>",
        '<!DOCTYPE rss [<!ENTITY x SYSTEM "file:///etc/passwd">]><rss><channel/></rss>',
    ]) {
        assert.throws(() => parseZennRss(invalid));
    }
    assert.deepEqual(parseZennRss("<rss><channel/></rss>"), []);
});

test("URLで重複を除去し、手動値を優先して未指定値だけをRSSで補完する", () => {
    const manualDate = new Date("2026-05-01");
    const result = mergeZennArticles(
        [
            {
                zennUrl: url("override") + "/?from=manual#top",
                title: "手動タイトル",
                description: "",
                publishedAt: manualDate,
            },
            { zennUrl: url("partial"), title: "手動の部分指定" },
            {
                zennUrl: url("manual-only"),
                title: "RSSだけ & <テキスト>",
                description: "手動だけ",
                publishedAt: manualDate,
            },
            { zennUrl: url("minimal") },
            { zennUrl: url("hidden"), draft: true },
            { zennUrl: url("override"), title: "重複した手動記事" },
        ],
        parseZennRss(xml)
    );
    assert.equal(result.length, 5);
    assert.equal(new Set(result.map((article) => article.zennUrl)).size, 5);
    assert.deepEqual(
        result.find((article) => article.zennUrl === url("override")),
        {
            zennUrl: url("override"),
            title: "手動タイトル",
            description: "",
            publishedAt: manualDate,
        }
    );
    const partial = result.find((article) => article.zennUrl === url("partial"));
    assert.equal(partial.title, "手動の部分指定");
    assert.equal(partial.description, "RSSから補完する概要 & テキスト");
    assert.equal(partial.publishedAt.toISOString(), "2026-03-08T00:00:00.000Z");
    assert.equal(result.filter((article) => article.title === "RSSだけ & <テキスト>").length, 2);
    const minimal = result.find((article) => article.zennUrl === url("minimal"));
    assert.equal(minimal.title, "Zennの記事（minimal）");
    assert.equal(minimal.description, "");
    assert.equal(minimal.publishedAt, undefined);
    assert.equal(
        mergeZennArticles([{ zennUrl: url("manual-only"), title: "手動だけ" }], []).length,
        1
    );
    assert.equal(mergeZennArticles([], parseZennRss(xml)).length, 4);
    for (const manual of [
        [
            { zennUrl: url("hidden"), draft: false },
            { zennUrl: url("hidden"), draft: true },
        ],
        [
            { zennUrl: url("hidden"), draft: true },
            { zennUrl: url("hidden"), draft: false },
        ],
    ])
        assert.deepEqual(mergeZennArticles(manual, []), []);
});

test("通信・HTTP・XMLエラーでは直前の成功結果を使い、初回失敗は空配列にする", async () => {
    const warnings = [];
    let mode = "network";
    const read = createZennFeedReader({
        warn: (message) => warnings.push(message),
        fetch: async (input, options) => {
            assert.equal(input, ZENN_FEED_URL);
            assert.ok(options.signal instanceof AbortSignal);
            assert.equal(options.redirect, "error");
            if (mode === "network") throw new Error("offline");
            if (mode === "http") return new Response("unavailable", { status: 503 });
            if (mode === "xml") return new Response("<rss><channel>");
            if (mode === "large") return new Response(" ".repeat(2 * 1024 * 1024 + 1));
            if (mode === "empty") return new Response("<rss><channel/></rss>");
            return new Response(xml);
        },
    });
    assert.deepEqual(await read(), []);
    mode = "ok";
    const successful = await read();
    assert.equal(successful.length, 5);
    for (mode of ["network", "http", "xml", "large"]) assert.deepEqual(await read(), successful);
    assert.equal(warnings.length, 5);
    mode = "empty";
    assert.deepEqual(await read(), []);
    mode = "network";
    assert.deepEqual(await read(), []);
});

test("RSSリクエストはタイムアウトし、本文受信中の失敗もフォールバックする", async () => {
    const timeoutRead = createZennFeedReader({
        timeoutMs: 10,
        warn: () => {},
        fetch: async (_input, { signal }) =>
            new Promise((_resolve, reject) => {
                // テスト中はAbortSignal.timeoutのunrefタイマーだけにならないようにする。
                const keepAlive = setTimeout(() => reject(new Error("timeout not applied")), 1000);
                signal.addEventListener("abort", () => {
                    clearTimeout(keepAlive);
                    reject(signal.reason);
                });
            }),
    });
    assert.deepEqual(await timeoutRead(), []);
    let fail = false;
    const read = createZennFeedReader({
        warn: () => {},
        fetch: async () =>
            fail
                ? new Response(
                      new ReadableStream({
                          start(controller) {
                              controller.error(new Error("body interrupted"));
                          },
                      })
                  )
                : new Response(xml),
    });
    const successful = await read();
    fail = true;
    assert.deepEqual(await read(), successful);
});
