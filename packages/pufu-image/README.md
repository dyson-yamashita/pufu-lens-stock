# @pufu-lens/pufu-image

リポジトリ内で、プ譜のSVGとPNGを作るworkspaceパッケージです。[公開する型と関数](src/index.ts)

```ts
import { createPufuSvg, initPufuWasm, renderPufuPng } from '@pufu-lens/pufu-image';

const svg = createPufuSvg(projectScore, { showProgress: false });
await initPufuWasm(compiledWasmModule);
const { png, width, height } = renderPufuPng(projectScore, {
  font: bundledJapaneseFontBytes,
  showProgress: false,
});
```

字幅情報は [同梱の日本語フォント](../../public/fonts/README.md) に対応します。フォントや描画環境を変更した場合は、長文・日本語のラベル・文字幅を実際の画像で確認してください。画像ライブラリはBSD-3-Clause、resvgはMPL-2.0です。
