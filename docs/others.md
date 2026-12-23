# 鑑賞記録・読書記録・認知特性の更新

`src/data/` の各 TypeScript ファイルの配列に記録を追加します。
型は [main.type.ts](../src/types/main.type.ts) に定義しています。
初期データは表示確認用です。公開時はサンプルを削除するか、実際の記録に差し替えてください。
更新後は `npm run dev` で表示を確認し、`npm run build` で静的ページを生成します。
データの型は `npx tsc --noEmit --ignoreConfig --strict --skipLibCheck --allowImportingTsExtensions src/data/watchlog.ts src/data/bookshelf.ts src/data/cognitive.ts` で確認できます。

## 鑑賞記録と読書記録

- `watchlog.ts` には作品名 `title` を指定します。
- `bookshelf.ts` には書籍名 `title` と読書状態 `status` を指定します。
  状態は `unread`（未読）、`reading`（読書中）、`completed`（読了）のいずれかです。
- どちらも配列の順に表示します。感想 `review` と画像 `image` は省略できます。
  感想の改行には `\n` を使います。
- 公開できる画像を `public/images/watchlog/` または `public/images/bookshelf/` に置きます。
  たとえば `public/images/bookshelf/cover.webp` の場合、`image` は `"/images/bookshelf/cover.webp"` です。

## 認知特性

`cognitive.ts` に検査ごとに以下の項目をすべて指定します。

- `test` は `WAIS-IV` または `WISC-IV`、`date` は検査日を `YYYY-MM-DD` 形式で指定します。
- `fsiq`（全検査IQ）、`vci`（言語理解）、`pri`（知覚推理）、`wmi`（ワーキングメモリー）、
  `psi`（処理速度）は 0～200 の数値、または引用符なしの `null` を指定します。
  `null` は「—」と表示され、棒は描画されません。

最新の検査が最初に表示されます。過去の検査もすべて公開 HTML に含まれるため、
公開する記録だけを入力してください。
