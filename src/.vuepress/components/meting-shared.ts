/**
 * Meting 播放器跨实例共享的状态。
 *
 * 这些值必须放在模块作用域：`<script setup>` 的顶层代码会被编译进每个实例的
 * `setup()`，放在那里等于「每个播放器各一份」，互斥与请求缓存都会失效。
 */

export interface Track {
	name: string;
	artist: string;
	url: string;
	cover: string;
	lrc: string;
	server: string;
}

export interface PlayerInstance {
	pause: () => void;
	audio: () => HTMLAudioElement | null;
	mutex: () => boolean;
}

export const DEFAULT_API =
	"https://api.injahow.cn/meting/?server=:server&type=:type&id=:id&auth=:auth&r=:r";

/** 同一次页面会话固定，既保留 :r 的缓存破坏语义，又让多播放器命中同一份缓存 */
export const SESSION_BUST = Math.random().toString(36).slice(2, 8);

/** 页面内所有播放器实例，用于互斥播放 */
export const registry = new Set<PlayerInstance>();

/** Meting API 请求缓存：url → tracks */
export const trackCache = new Map<string, Promise<Track[]>>();

/** 缓存条数上限，避免长文里无限增长 */
export const TRACK_CACHE_LIMIT = 32;

/** injahow 封面 302 解析结果缓存：原地址 → 最终高清地址 */
export const coverCache = new Map<string, string>();

/** 封面缓存条数上限 */
export const COVER_CACHE_LIMIT = 64;

/** 命中缓存时刷新插入顺序，使 Map 的迭代顺序等价于 LRU */
export function readTrackCache(url: string): Promise<Track[]> | undefined {
	const cached = trackCache.get(url);
	if (!cached) return undefined;
	trackCache.delete(url);
	trackCache.set(url, cached);
	return cached;
}

export function writeTrackCache(url: string, task: Promise<Track[]>): void {
	trackCache.set(url, task);
	if (trackCache.size <= TRACK_CACHE_LIMIT) return;
	const oldest = trackCache.keys().next().value;
	if (oldest !== undefined) trackCache.delete(oldest);
}

export function dropTrackCache(url: string): void {
	trackCache.delete(url);
}

export function rememberCover(source: string, resolved: string): void {
	if (!source || !resolved) return;
	coverCache.set(source, resolved);
	if (coverCache.size <= COVER_CACHE_LIMIT) return;
	const oldest = coverCache.keys().next().value;
	if (oldest !== undefined) coverCache.delete(oldest);
}

/**
 * 全局只挂一个 play 事件监听：任一媒体开始播放时，暂停其他播放器。
 * 之前每个实例各挂一个捕获监听，页面里 N 个播放器就有 N 个监听。
 */
function handleDocumentPlay(event: Event): void {
	const target = event.target;
	if (!(target instanceof HTMLMediaElement)) return;
	for (const player of registry) {
		if (!player.mutex()) continue;
		const own = player.audio();
		if (own && own !== target) own.pause();
	}
}

let documentPlayBound = false;

export function bindDocumentPlay(): void {
	if (documentPlayBound || typeof document === "undefined") return;
	document.addEventListener("play", handleDocumentPlay, true);
	documentPlayBound = true;
}
