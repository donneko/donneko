import type { ImageMetadata } from "astro";
import { getImage } from "astro:assets";
import { localUrl } from "./works";

// 公開パスと元画像を維持したまま、Astroでメタ情報と派生画像を生成する。
const images = import.meta.glob<ImageMetadata>("/public/**/*.{png,jpg,jpeg,webp,gif,avif,svg}", {
    eager: true,
    import: "default",
});

export function publicImage(src?: string) {
    if (!src?.startsWith("/") || src.startsWith("//") || /[\\\p{Cc}]/u.test(src)) return;
    try {
        const url = new URL(src, "https://public.invalid");
        const metadata = images[`/public${decodeURIComponent(url.pathname)}`];
        if (metadata) return { path: url.pathname, metadata };
    } catch {
        // 不正なパスはOGP・画像サイトマップに登録しない。
    }
}

export function socialImage(src?: string) {
    const image = publicImage(src);
    if (image && ["png", "jpg", "jpeg", "webp", "gif"].includes(image.metadata.format)) {
        return image;
    }
}

export async function pictureSources(src: string, maxWidth = 1600) {
    const image = publicImage(src);
    if (!image) return;
    const { metadata } = image;
    // アニメーションを静止画に変換しない。
    if (metadata.format === "gif") {
        return { src: localUrl(src), width: metadata.width, height: metadata.height, sources: [] };
    }
    const width = Math.min(maxWidth, metadata.width);
    const widths = [160, 480, 960].filter((w) => w < width).concat(width);
    const sources = await Promise.all(
        (["avif", "webp"] as const).map(async (format) => {
            const result = await getImage({ src: metadata, format, width, widths });
            return { type: "image/" + format, srcset: result.srcSet.attribute || result.src };
        })
    );
    const fallback = await getImage({ src: metadata, format: "gif", width: Math.min(width, 960) });
    return {
        src: fallback.src,
        width,
        height: Math.round((metadata.height * width) / metadata.width),
        sources,
    };
}
