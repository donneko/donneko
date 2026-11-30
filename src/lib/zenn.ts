import { getCollection } from "astro:content";
import { mergeZennArticles } from "./zenn-merge.mjs";
import { createZennFeedReader } from "./zenn-rss.mjs";

export interface ZennPost {
    id: string;
    data: {
        zennUrl: string;
        title: string;
        description: string;
        pubDate?: Date;
        category?: never;
        updatedDate?: never;
        tags: string[];
    };
}

const readFeed = createZennFeedReader();

export async function getZennPosts(): Promise<ZennPost[]> {
    const [manual, rss] = await Promise.all([getCollection("zenn"), readFeed()]);
    manual.sort((a, b) => a.id.localeCompare(b.id));
    return mergeZennArticles(
        manual.map(({ data }) => data),
        rss
    ).map((article) => ({
        id: article.zennUrl,
        data: {
            zennUrl: article.zennUrl,
            title: article.title,
            description: article.description,
            pubDate: article.publishedAt,
            tags: [],
        },
    }));
}
