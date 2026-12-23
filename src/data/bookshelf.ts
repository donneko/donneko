import type { BookEntry } from "../types/main.type.ts";

export const bookshelf: BookEntry[] = [
    {
        title: "【サンプル】小さな電子工作の本",
        image: "/floppy-disk.png",
        status: "completed",
        review: "最後の章の時計を実際に作ってみたくなった。",
    },
    { title: "【サンプル】路地裏の地図帳", status: "reading" },
    { title: "【サンプル】星を探す旅", status: "unread" },
];
