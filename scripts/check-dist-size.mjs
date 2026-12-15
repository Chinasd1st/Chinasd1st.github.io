#!/usr/bin/env node
/**
 * 部署体积预算检查（构建后运行）。
 *
 * 为什么需要：站点体积的膨胀从来不是一次发生的。2026-12 那次排查发现
 *   - public 下 234 MB MP4、32.9 MB PNG、183.6 MB 未跟踪 PSD；
 *   - PSD 虽然被 *.psd 忽略、CI 不会部署，但每次本地 build 都会把它们复制进 dist；
 * 单次构建耗时并不是瓶颈，真正拖慢部署与带宽的是这堆媒体。而它没有任何地方会报警——
 * 只有「Pages artifact 越传越久」这种滞后信号。
 *
 * 所以这里放一个硬预算：超过 FAIL_MB 直接让 build 失败，超过 WARN_MB 只提醒。
 * 想临时放行就设环境变量 DIST_SIZE_BUDGET_MB（单位 MB），CI 里不要设。
 *
 * 退出码 0 = 通过，1 = 超预算（package.json 的 build 脚本会因此中断）。
 */
import { readdir, stat } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const DIST = join(root, "src/.vuepress/dist");

/** 超过就只是提醒：留出正常增长的空间，别让每次加两张封面都要改脚本。 */
const WARN_MB = 400;
/** 超过就让构建失败：当前实测约 378 MB，再涨 20% 说明又混进了不该部署的东西。 */
const FAIL_MB = 450;

const MB = 1024 * 1024;
const fmt = (bytes) => `${(bytes / MB).toFixed(1)} MB`;

const walk = async (dir, acc) => {
	const entries = await readdir(dir, { withFileTypes: true });
	for (const entry of entries) {
		const full = join(dir, entry.name);
		if (entry.isDirectory()) {
			await walk(full, acc);
		} else if (entry.isFile()) {
			const info = await stat(full);
			acc.push({ path: full, size: info.size });
		}
	}
};

const exists = async (path) => {
	try {
		return (await stat(path)).isDirectory();
	} catch {
		return false;
	}
};

if (!(await exists(DIST))) {
	console.error(`\n✖ 体积检查：找不到构建产物 ${DIST}`);
	console.error(
		"  提示：先跑 pnpm docs:build，或确认构建输出目录没有被改到别处。\n",
	);
	process.exit(1);
}

const files = [];
await walk(DIST, files);

let total = 0;
const byTop = new Map();
const byExt = new Map();

for (const file of files) {
	total += file.size;

	const rel = relative(DIST, file.path);
	const top = rel.includes(sep) ? rel.slice(0, rel.indexOf(sep)) : "(根目录)";
	byTop.set(top, (byTop.get(top) ?? 0) + file.size);

	const dot = rel.lastIndexOf(".");
	const ext = dot === -1 ? "(无扩展名)" : rel.slice(dot + 1).toLowerCase();
	byExt.set(ext, (byExt.get(ext) ?? 0) + file.size);
}

const sortDesc = (map) => [...map.entries()].sort((a, b) => b[1] - a[1]);

console.log(`\n构建产物体积：${fmt(total)}（${files.length} 个文件）`);
console.log("按目录：");
for (const [name, size] of sortDesc(byTop).slice(0, 6)) {
	console.log(`  ${fmt(size).padStart(10)}  ${name}`);
}
console.log("按类型：");
for (const [name, size] of sortDesc(byExt).slice(0, 6)) {
	console.log(`  ${fmt(size).padStart(10)}  .${name}`);
}

const override = Number.parseFloat(process.env.DIST_SIZE_BUDGET_MB ?? "");
const failMb = Number.isFinite(override) && override > 0 ? override : FAIL_MB;
const warnMb = Number.isFinite(override) && override > 0 ? override : WARN_MB;
const totalMb = total / MB;

if (totalMb > failMb) {
	console.error(`\n✖ 体积预算超限：${totalMb.toFixed(1)} MB > ${failMb} MB`);
	console.error(
		"  大头通常在 public/ 下：视频、大图、PDF，以及被 *.psd 忽略但仍会复制进",
	);
	console.error("  dist 的设计稿。压缩或外置后再提交，别直接抬高这个阈值。\n");
	process.exit(1);
}

if (totalMb > warnMb) {
	console.warn(`\n⚠ 体积接近预算：${totalMb.toFixed(1)} MB / ${failMb} MB`);
	console.warn(
		"  新增大文件（尤其是 MP4 / PSD）前先确认是否真的需要进仓库。\n",
	);
} else {
	console.log(`\n✔ 体积在预算内：${totalMb.toFixed(1)} MB / ${failMb} MB\n`);
}
