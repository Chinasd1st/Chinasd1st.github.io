/**
 * 日文字体（Noto Sans JP）的 @font-face 声明，只在 lang-ja 页面加载。
 *
 * 全站 228 页里只有 18 篇含日文假名（约 7.9k 字），但 @fontsource-variable/noto-sans-jp
 * 会带 124 个 @font-face（约 104 KB CSS）和 5.6 MB 的 woff2 切片。中文页完全没有理由
 * 为它们付出首屏成本，所以这里单独成一个 chunk，由 client.ts 判断当前页是否日文后再拉。
 *
 * 判断失败也不会坏页面：styles/palette.scss 里 lang-ja 的 font-family 是
 * "Google Sans Flex" → "Noto Sans JP" → "Noto Sans SC"，JP 缺失时会回退到 SC。
 */
import notoSansJp from "@fontsource-variable/noto-sans-jp/index.css?inline";

export const jaFontCss: string = notoSansJp;
