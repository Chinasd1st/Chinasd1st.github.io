import {
	defineAsyncComponent,
	defineComponent,
	h,
	onMounted,
	ref,
	Suspense,
} from "vue";
import { defineClientConfig } from "vuepress/client";
import { scheduleAnalytics } from "./analytics.ts";
import FootnoteTooltip from "./components/FootnoteTooltip.vue";
import PagePreview from "./components/PagePreview.vue";
import TableEnhancer from "./components/TableEnhancer.vue";
import VercountStats from "./components/VercountStats.vue";
import Blog from "./layouts/Blog.vue";

/**
 * 播放器体积不小，且只在少数含 <Meting> 的页面出现，拆成异步块避免进主包。
 * SSR 与客户端首帧统一渲染占位块，挂载后再加载真实组件，
 * 这样服务端/客户端结构一致，不会触发水合失败。
 */
/**
 * 字体 @font-face 的延迟注入。
 *
 * 背景与取舍写在 fonts-core.ts 顶部：四个 @fontsource-variable 包合计 266 个
 * @font-face，占 render-blocking 的 style-*.css 的一半。这里把它们改成「独立异步
 * chunk + 运行时插 <style>」，首屏 CSS 不再背着这 240 KB 走关键路径。
 *
 * 两个 chunk 分开：
 *   - core（Google Sans Flex / Noto Sans SC / Cascadia Code）：进站就要用，立即拉；
 *   - ja（Noto Sans JP）：只有 containerClass: lang-ja 的页面才拉，中文页完全不碰。
 */
const injectFontStyle = (id: string, css: string): void => {
	if (document.getElementById(id)) return;
	const style = document.createElement("style");
	style.id = id;
	style.textContent = css;
	document.head.append(style);
};

let coreFontsRequested = false;
const loadCoreFonts = (): void => {
	if (coreFontsRequested) return;
	coreFontsRequested = true;
	void import("./fonts-core.ts").then(({ fontCss }) => {
		injectFontStyle("vp-fonts-core", fontCss);
	});
};

let jaFontsRequested = false;
const loadJaFontsIfNeeded = (): void => {
	if (jaFontsRequested) return;
	// containerClass: lang-ja 的页面在 SSR 产物里就带这个类（水合后即可判断）
	if (!document.querySelector(".theme-container.lang-ja")) return;
	jaFontsRequested = true;
	void import("./fonts-ja.ts").then(({ jaFontCss }) => {
		injectFontStyle("vp-fonts-ja", jaFontCss);
	});
};

const AsyncMetingPlayer = defineAsyncComponent(
	() => import("./components/MetingPlayer.vue"),
);

const MetingPlayerLazy = defineComponent({
	name: "MetingPlayerLazy",
	inheritAttrs: false,
	setup(_props, { attrs }) {
		const mounted = ref(false);
		onMounted(() => {
			mounted.value = true;
		});

		const placeholder = () =>
			h("div", {
				class: "vp-meting-placeholder",
				style: "min-height:168px;margin:1.6rem 0;",
				"aria-hidden": "true",
			});

		return () =>
			mounted.value
				? h(Suspense, null, {
						default: () => h(AsyncMetingPlayer, { ...attrs }),
						fallback: placeholder,
					})
				: placeholder();
	},
});

export default defineClientConfig({
	//...

	layouts: {
		// ...
		Blog,
	},
	enhance({ app, router }) {
		// 注册组件
		app.component("VercountStats", VercountStats);
		app.component("FootnoteTooltip", FootnoteTooltip);
		// <Meting> 是文章里已有的写法；注册同名组件即可整体替换原 APlayer 实现。
		app.component("Meting", MetingPlayerLazy);
		app.component("MetingPlayer", MetingPlayerLazy);
		app.component("PagePreview", PagePreview);

		// 字体 CSS：core 立刻拉，ja 按当前页的 lang-ja 类决定
		if (typeof document !== "undefined") {
			loadCoreFonts();
			loadJaFontsIfNeeded();
			// 统计脚本（Umami / Clarity）推迟到空闲或首次交互，见 analytics.ts
			scheduleAnalytics();
			router?.afterEach(() => {
				// 等这一帧的 DOM 更新完成，页面容器的 lang-ja 才是目标页的
				requestAnimationFrame(loadJaFontsIfNeeded);
			});
		}
	},

	// ⚠️ 注意：删除原来的 layouts 配置块
	// 改用 rootComponents，这样组件会挂载在页面根部，不会破坏原有 Layout
	//
	// ⚠️ 以下组件都带一个 `mounted` 开关（SSR 与水合首帧渲染空内容）：
	// Teleport 在 SSR 下只产出注释、客户端却要插入真实节点，两侧结构不一致会让水合失败
	// 并导致整页白屏（Cannot read properties of null (reading 'insertBefore')）。
	// 改动时别删这个开关。
	rootComponents: [VercountStats, FootnoteTooltip, TableEnhancer, PagePreview],
});
