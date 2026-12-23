import type { CognitiveResult } from "../types/main.type.ts";

// 表示確認用のダミーデータです。検査日と得点は架空のものです。
export const cognitive: CognitiveResult[] = [
    {
        test: "WISC-IV",
        date: "2000-04-01",
        fsiq: null,
        vci: 105,
        pri: 110,
        wmi: 95,
        psi: null,
    },
    {
        test: "WAIS-IV",
        date: "2010-04-01",
        fsiq: 100,
        vci: 110,
        pri: 105,
        wmi: 95,
        psi: 90,
    },
];
