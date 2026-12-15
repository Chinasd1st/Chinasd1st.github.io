/**
 * 全站必备字体的 @font-face 声明（拉丁 + 简体中文 + 代码）。
 *
 * 为什么单独放一个文件、并且用 `?inline` 取字符串：
 * 这四个 @fontsource-variable 包合计 266 个 @font-face（SC 101 / JP 124 / 其余 41），
 * 占构建后 style-*.css 的 51%（约 240 KB / 466 KB）。而 VuePress 的 bundler-vite
 * 把 cssCodeSplit 固定为 false，所有 CSS 会被合并成一个 render-blocking 的文件——
 * 字体声明和主题样式绑在一起，首屏必须等它下载 + 解析完才能画第一帧。
 *
 * 改成 `?inline` 之后 CSS 变成字符串，随独立异步 chunk 下发，再由 client.ts 注入
 * <style>：@font-face 不再进 render-blocking 的 CSS，FCP 不用等这 240 KB。
 * 代价是字体请求晚一个 RTT，首帧先落到系统字体上——但 font-display: swap 本来就是
 * 这个行为，只是把「字体还没下完」的窗口挪后了一点。
 *
 * 注意：新增字体包时，SC 与 JP 要分开（JP 见 fonts-ja.ts），否则日文的 124 个
 * @font-face 会被中文页一起加载。
 */
import cascadiaCode from "@fontsource-variable/cascadia-code/index.css?inline";
import googleSansFlex from "@fontsource-variable/google-sans-flex/index.css?inline";
import notoSansSc from "@fontsource-variable/noto-sans-sc/index.css?inline";

export const fontCss: string = [googleSansFlex, notoSansSc, cascadiaCode].join(
	"\n",
);
