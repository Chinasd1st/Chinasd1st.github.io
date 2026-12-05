import dotenv from "dotenv";
import { hopeTheme } from "vuepress-theme-hope";
import navbar from "./navbar.js";
import sidebar from "./sidebar.js";

dotenv.config({ path: ".env.local" });

export default hopeTheme({
	hostname: "https://silentnrtx.top",

	license: "CC BY-NC-SA 4.0",

	author: {
		name: "Silentnrtx",
		url: "https://silentnrtx.top",
	},

	// logo: "https://theme-hope-assets.vuejs.press/logo.svg",

	repo: "Chinasd1st/Chinasd1st.github.io",

	docsDir: "src",

	lastUpdated: true,

	// 导航栏
	navbar,

	// 侧边栏
	sidebar,

	// 页脚
	// 计数由 Vercount 提供：脚本会填充所有 vercount_value_* 节点。
	// 本页 PV / 全站 PV / 全站访客 三个指标；SPA 路由切换后的刷新见 VercountStats.vue。
	footer:
		"小奶奶网站 <a href='https://stats.uptimerobot.com/NCUFdoSfM4' target='_blank'>Status</a><br /> 本页PV <span id='vercount_value_page_pv'>Loading</span> 次 • 全站PV <span id='vercount_value_site_pv'>Loading</span> 次 • 全站访客 <span id='vercount_value_site_uv'>Loading</span> 人",
	displayFooter: true,
	changelog: true,

	navbarLayout: {
		start: ["Brand"],
		center: ["Links"],
		end: ["Search", "Repo", "Outlook"],
	},

	// 博客相关
	blog: {
		description: "美食家",
		intro: "https://silentnrtx.top/Silentnrtx/",
		avatar: "/assets/avatar/SP7_01.webp",
		medias: {
			BiliBili: "https://space.bilibili.com/520682236",
			Twitter: "https://x.com/Silentnrtx",
			GitHub: "https://github.com/Chinasd1st",
			Rss: "https://silentnrtx.top/rss.xml",
		},
		timeline: "71M3L1N3",
		articleInfo: [
			"Author",
			"Original",
			"Date",
			"PageView",
			"Category",
			"Tag",
			"ReadingTime",
			"Word",
		],
	},

	// 加密配置
	/*encrypt: {
    config: {
      "/old/2025/02/RyoukiArticle": {
        hint: "密码在群公告中",
        password: process.env.PASSWORD!,
      },
    },
  },*/

	// 多语言配置
	metaLocales: {
		editLink: "在 GitHub 上编辑此页",
	},

	// 如果想要实时查看任何改变，启用它。注: 这对更新性能有很大负面影响
	// hotReload: true,

	// 此处开启了很多功能用于演示，你应仅保留用到的功能。
	markdown: {
		footnote: true,
		mermaid: true,
		revealjs: false,
		math: {
			type: "katex",
		},
		align: true,
		attrs: true,
		codeTabs: true,
		component: true,
		demo: true,
		figure: true,
		gfm: true,
		imgLazyload: true,
		imgSize: true,
		include: true,
		mark: true,
		flowchart: false,
		plantuml: false,
		spoiler: true,
		stylize: [
			{
				matcher: "Recommended",
				replacer: ({ tag }) => {
					if (tag === "em")
						return {
							tag: "Badge",
							attrs: { type: "tip" },
							content: "Recommended",
						};
				},
			},
		],
		sub: true,
		sup: true,
		tabs: true,
		tasklist: true,
		vPre: true,
		highlighter: {
			// 代码高亮配置
			type: "shiki",
			lineNumbers: true,
			notationFocus: true,
			notationDiff: true,
			notationWordHighlight: true,
			// twoslash: true,
			collapsedLines: false,
			themes: {
				light: "catppuccin-latte",
				dark: "catppuccin-mocha",
			},
		},
		chartjs: true,
		echarts: false,
	},

	// 在这里配置主题提供的插件
	plugins: {
		// 关闭「滚动时自动把当前小标题写进 URL hash」。
		//
		// 为什么必须关：VuePress 从 rc.32 起不再使用 router.options.scrollBehavior，
		// 改为 vue-router/experimental 的 ScrollRestoration（见 @vuepress/client 的
		// useScrollRestoration）。而 @vuepress/plugin-active-header-links 仍是旧实现：
		// 它先把 router.options.scrollBehavior 置空、再 router.replace 到小标题 hash，
		// 指望这样不会滚动。这个开关在新版里已经失效，于是每次 hash 变化都会触发
		// ScrollRestoration 滚到该小标题：滚动页面时视口被反复吸回标题行；当两个
		// 小标题相邻时会互相抢 hash，表现为页面在两个锚点之间来回跳。
		//
		// 关闭后 URL hash 只在点击目录/锚点时变化，滚动不再改动 hash，也就不会跳。
		activeHeaderLinks: false,

		watermark: {
			enabled: false, // 必须开启插件，否则 frontmatter 无效
		},

		slimsearch: {},

		// Video.js 10 播放器（替代已弃用的 VidStack）+ YouTube / B 站嵌入 + PDF
		// 必须通过主题的 plugins.media 配置：直接在 config.ts 注册会被 theme-hope 拒绝
		media: {
			videojs: true,
			videojsProviders: ["youtube"],
			embeds: ["bilibili"],
			pdf: true,
		},

		blog: {},

		feed: {
			rss: true,
			atom: true,
			json: true,
			// 覆盖插件默认排序（默认按 git 首次提交时间，历史重写/恢复后会与文章日期错位）
			sorter: (pageA, pageB) => {
				const getTime = (page: { frontmatter: Record<string, unknown> }): number => {
					const date = page.frontmatter.date
					if (!date) return 0
					const time = new Date(date as string | number | Date).getTime()
					return Number.isNaN(time) ? 0 : time
				}
				return getTime(pageB) - getTime(pageA)
			},
		},

		sitemap: {
			extraUrls: [
				"lensoptics-lab/",
				"material-music-3/",
				"BA_logo/",
				"pages/",
				"llms.txt",
				"llms-full.txt",
			],
		},

		// notice: [
		//   {
		//     path: "/",
		//     title: "网站更新",
		//     content:
		//       "网站近日使用SCSS对APlayer增加了深色模式支持，但在包含有播放器的界面切换深浅色主题时会遇到卡顿，目前暂无有效办法解决这一问题。",
		//     actions: [{ text: "确认" }],
		//     // fullscreen: true,
		//     showOnce: true,
		//   },
		// ],

		components: {
			components: [
				"Badge",
				"VPCard",
				"SiteInfo",
			],
		},

		seo: {
			twitterID: "@Silentnrtx",
			autoDescription: true,
			fallBackImage: "/assets/avatar/SP7_01.webp",
			// 首选地址（canonical）。
			// theme-hope 调用 seoPlugin 时只传 hostname，**不会**传 canonical，
			// 而 @vuepress/plugin-seo 支持该选项；不配的话全站每一页都没有
			// <link rel="canonical">（实测 222/222 缺失），会与 .html 后缀、
			// 目录 index、标签/分类列表页形成重复内容。
			// 用函数形式自行拼绝对地址：new URL 会顺带把中文路径百分号编码，
			// 与浏览器实际请求的编码形式一致。
			canonical: ({ path }) => new URL(path, "https://silentnrtx.top").href,
		},

		comment: {
			provider: "Twikoo",
			envId:
				"https://spontaneous-lebkuchen-f17631.netlify.app/.netlify/functions/twikoo", // 腾讯云环境ID或自建地址
		},

		icon: {
			assets: "fontawesome-with-brands",
			type: "fontawesome",
		},
	},
});
