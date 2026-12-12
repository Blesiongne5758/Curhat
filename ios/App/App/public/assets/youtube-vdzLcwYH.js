import { t as require_jsx_runtime } from "./vendor-react-DoEyy6Xr.js";
// src/components/PlaylistSearchFilterBar.tsx
var import_jsx_runtime = require_jsx_runtime();
function filterPlaylists(playlists, searchQuery, visibilityFilter) {
	const normalized = searchQuery.trim().toLowerCase();
	return playlists.filter((pl) => {
		if (visibilityFilter !== "all" && pl.visibility !== visibilityFilter) return false;
		if (!normalized) return true;
		const visText = pl.visibility === "publik" ? "publik komunitas public" : "pribadi saya private";
		const sourceText = pl.youtubeVideoId ? "youtube yt video" : "musik lunea";
		return `${pl.name} ${pl.songsCountLabel} ${pl.ownerLabel || ""} ${visText} ${sourceText}`.toLowerCase().includes(normalized);
	});
}
function getPlaylistCounts(playlists) {
	let saya = 0;
	let publik = 0;
	for (const pl of playlists) if (pl.visibility === "publik") publik += 1;
	else saya += 1;
	return {
		all: playlists.length,
		saya,
		publik
	};
}
function PlaylistSearchFilterBar({ searchQuery, onSearchChange, visibilityFilter, onVisibilityChange, counts, placeholder = "Cari playlist musik, lagu, atau kreator...", ariaLabel = "Filter pencarian playlist musik", compact = false }) {
	const tabs = [
		{
			id: "all",
			label: "Semua",
			count: counts?.all
		},
		{
			id: "saya",
			label: "Playlist Pribadi",
			count: counts?.saya
		},
		{
			id: "publik",
			label: "Playlist Publik",
			count: counts?.publik
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex flex-col gap-gutter-xs",
		"aria-label": ariaLabel,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "relative",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "material-symbols-outlined text-title-md text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none",
					"aria-hidden": "true",
					children: "search"
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
					type: "search",
					value: searchQuery,
					onChange: (e) => onSearchChange(e.target.value),
					placeholder,
					"aria-label": placeholder,
					className: `w-full ${compact ? "min-h-[40px]" : "min-h-[44px]"} rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant pl-10 pr-10 py-1.5 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none`
				}),
				searchQuery && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					"aria-label": "Hapus pencarian playlist",
					onClick: () => onSearchChange(""),
					className: "absolute right-1.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-high",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "material-symbols-outlined text-title-md",
						"aria-hidden": "true",
						children: "close"
					})
				})
			]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			role: "group",
			"aria-label": "Filter visibilitas playlist musik",
			className: "flex flex-wrap items-center gap-gutter-xs",
			children: tabs.map((tab) => {
				const isActive = visibilityFilter === tab.id;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"aria-pressed": isActive,
					onClick: () => onVisibilityChange(tab.id),
					className: `min-h-[40px] px-gutter-md py-1.5 rounded-full font-label text-label-sm whitespace-nowrap transition-colors ${isActive ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary" : "bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface"}`,
					children: [tab.label, typeof tab.count === "number" ? ` (${tab.count})` : ""]
				}, tab.id);
			})
		})]
	});
}
// src/lib/youtube.ts
var YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{6,64}$/;
var YOUTUBE_URL_REGEX = /^https:\/\/(www\.|m\.|music\.)?(youtube\.com|youtu\.be)\/.+$/;
function parseYouTubeLink(rawInput) {
	const trimmed = rawInput.trim();
	if (!trimmed) return null;
	const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
	let parsed;
	try {
		parsed = new URL(withProtocol);
	} catch {
		return null;
	}
	const host = parsed.hostname.toLowerCase();
	const isYoutubeCom = host === "youtube.com" || host === "www.youtube.com" || host === "m.youtube.com" || host === "music.youtube.com";
	const isYoutuBe = host === "youtu.be" || host === "www.youtu.be";
	if (!isYoutubeCom && !isYoutuBe) return null;
	let videoId = null;
	const pathParts = parsed.pathname.split("/").filter(Boolean);
	if (isYoutuBe && pathParts[0]) videoId = pathParts[0];
	else if (isYoutubeCom) {
		const vParam = parsed.searchParams.get("v");
		if (vParam) videoId = vParam;
		else if (pathParts.length >= 2 && (pathParts[0] === "shorts" || pathParts[0] === "embed" || pathParts[0] === "live")) videoId = pathParts[1];
	}
	if (videoId && YOUTUBE_ID_REGEX.test(videoId)) {
		const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
		if (!YOUTUBE_URL_REGEX.test(canonicalUrl)) return null;
		return {
			kind: "video",
			id: videoId,
			canonicalUrl,
			thumbnailUrl: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
		};
	}
	const listId = parsed.searchParams.get("list");
	if (isYoutubeCom && listId && YOUTUBE_ID_REGEX.test(listId)) {
		const canonicalUrl = `https://www.youtube.com/playlist?list=${listId}`;
		if (!YOUTUBE_URL_REGEX.test(canonicalUrl)) return null;
		return {
			kind: "playlist",
			id: listId,
			canonicalUrl,
			thumbnailUrl: null
		};
	}
	return null;
}
function getYouTubeEmbedUrl(youtubeVideoId, youtubeUrl, origin) {
	if (!youtubeVideoId || !YOUTUBE_ID_REGEX.test(youtubeVideoId)) return null;
	const originQuery = origin ? `&origin=${encodeURIComponent(origin)}` : "";
	if (Boolean(youtubeUrl && youtubeUrl.includes("/playlist?list="))) return `https://www.youtube.com/embed/videoseries?list=${encodeURIComponent(youtubeVideoId)}&enablejsapi=1&rel=0${originQuery}`;
	return `https://www.youtube.com/embed/${encodeURIComponent(youtubeVideoId)}?enablejsapi=1&rel=0&modestbranding=1${originQuery}`;
}
function getYouTubeThumbnailUrl(youtubeVideoId, youtubeUrl) {
	if (!youtubeVideoId || !YOUTUBE_ID_REGEX.test(youtubeVideoId)) return null;
	if (youtubeUrl && youtubeUrl.includes("/playlist?list=")) return null;
	return `https://img.youtube.com/vi/${encodeURIComponent(youtubeVideoId)}/hqdefault.jpg`;
}
export { filterPlaylists as a, PlaylistSearchFilterBar as i, getYouTubeThumbnailUrl as n, getPlaylistCounts as o, parseYouTubeLink as r, getYouTubeEmbedUrl as t };
