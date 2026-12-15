/**
 * 第三方统计脚本的延迟加载。
 *
 * 之前这些脚本都在首屏窗口里抢资源：
 *   - Umami 挂在 <head>（defer+async），仍在关键路径附近；
 *   - Clarity 由 @vuepress/plugin-clarity-analytics 在客户端 setup 阶段立刻插 <script>，
 *     等于水合后的第一批任务，对 TBT / 长任务影响最大（它自己还要再拉一个 ~50 KB 主脚本，
 *     并持续做 DOM 采样）。
 *
 * 现在统一改成「浏览器空闲或用户首次交互时再加载」：统计晚几秒不影响结论，
 * 首屏的 CPU 与带宽先让给内容和字体。
 *
 * 代价与取舍：
 *   - 脚本到位前的点击/滚动不会被 Clarity 录到，会话起点会晚 1–4 秒；
 *   - requestIdleCallback 带 3s timeout，不会因为「一直不空闲」而永远不加载；
 *   - 用户一旦有交互就立刻加载，避免「已经在操作了却还没开始采样」。
 *
 * Vercount（页脚 PV 计数）保持原样：它是可见内容的一部分，defer 已经是正确姿势。
 */

const UMAMI_SRC = "https://cloud.umami.is/script.js";
const UMAMI_WEBSITE_ID = "0775eaf8-19ed-4d8b-ae56-c62a750e0691";
const CLARITY_ID = "w0s3h16l6o";

type IdleWindow = Window & {
	requestIdleCallback?: (
		cb: () => void,
		options?: { timeout: number },
	) => number;
};

const loadUmami = (): void => {
	if (document.querySelector(`script[src="${UMAMI_SRC}"]`)) return;
	const script = document.createElement("script");
	script.src = UMAMI_SRC;
	script.defer = true;
	script.dataset.websiteId = UMAMI_WEBSITE_ID;
	script.dataset.excludeHash = "true";
	script.dataset.autoTrack = "true";
	document.head.append(script);
};

const loadClarity = (): void => {
	// 与官方 snippet 等价的队列垫片：主脚本到达前调用 clarity(...) 不会报错
	const w = window as Window & { clarity?: (...args: unknown[]) => void };
	if (typeof w.clarity === "function") return;

	const clarity = (...args: unknown[]): void => {
		const holder = clarity as unknown as { q?: unknown[][] };
		holder.q ??= [];
		holder.q.push(args);
	};
	w.clarity = clarity;

	const script = document.createElement("script");
	script.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
	script.async = true;
	document.head.append(script);
};

let scheduled = false;

/** 在 client.ts 的 enhance 里调用一次。 */
export const scheduleAnalytics = (): void => {
	if (scheduled) return;
	scheduled = true;

	let loaded = false;
	const load = (): void => {
		if (loaded) return;
		loaded = true;
		loadUmami();
		loadClarity();
	};

	const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
	const trigger = (): void => {
		for (const event of events) window.removeEventListener(event, trigger);
		load();
	};
	for (const event of events) {
		window.addEventListener(event, trigger, { once: true, passive: true });
	}

	const w = window as IdleWindow;
	if (typeof w.requestIdleCallback === "function") {
		w.requestIdleCallback(load, { timeout: 3000 });
	} else {
		window.setTimeout(load, 2000);
	}
};
