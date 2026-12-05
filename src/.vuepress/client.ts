import {
	defineAsyncComponent,
	defineComponent,
	h,
	onMounted,
	ref,
	Suspense,
} from "vue";
import { defineClientConfig } from "vuepress/client";
import "@fontsource-variable/cascadia-code";
import "@fontsource-variable/google-sans-flex";
import "@fontsource-variable/noto-sans-jp";
import "@fontsource-variable/noto-sans-sc";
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
	enhance({ app }) {
		// 注册组件
		app.component("VercountStats", VercountStats);
		app.component("FootnoteTooltip", FootnoteTooltip);
		// <Meting> 是文章里已有的写法；注册同名组件即可整体替换原 APlayer 实现。
		app.component("Meting", MetingPlayerLazy);
		app.component("MetingPlayer", MetingPlayerLazy);
		app.component("PagePreview", PagePreview);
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
