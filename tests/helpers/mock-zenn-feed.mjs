// テスト用ビルドだけで読み込む。外部ネットワークの状態から既存テストを分離する。
import { readFile } from "node:fs/promises";

const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, options) => {
    if (String(input) !== "https://zenn.dev/donneko/feed") return originalFetch(input, options);
    if (process.env.ZENN_TEST_FAILURE) throw new Error("テスト用のRSS取得失敗");
    const xml = process.env.ZENN_TEST_FEED
        ? await readFile(process.env.ZENN_TEST_FEED, "utf8")
        : "<rss><channel></channel></rss>";
    return new Response(xml, { headers: { "Content-Type": "application/rss+xml" } });
};
