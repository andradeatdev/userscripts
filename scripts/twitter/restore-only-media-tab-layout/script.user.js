// ==UserScript==
// @name         Twitter/X - Restore only media tab layout
// @namespace    https://greasyfork.org/users/821661
// @version      1.0.0
// @description  reverts only the media tab to the grid view instead of the vertical list.
// @author       hdyzen
// @match        https://x.com/*
// @grant        GM_info
// @grant        GM_addStyle
// @grant        unsafeWindow
// @run-at       document-start
// @license      GPL-3.0
// ==/UserScript==

const win = typeof unsafeWindow === "undefined" ? window : unsafeWindow;

const mediaURL = {
    mediaPathRe: /^\/[^/]+\/media\/?$/,
    originalReplaceState: undefined,

    addFilter(urlInput) {
        if (!urlInput) return urlInput;
        try {
            const parsed = new URL(String(urlInput), win.location.origin);
            if (this.mediaPathRe.test(parsed.pathname) && parsed.searchParams.get("filter") !== "photo") {
                parsed.searchParams.set("filter", "photo");
                return parsed.pathname + parsed.search + parsed.hash;
            }
        } catch (error) {
            console.error("[Restore media tab]:", error);
        }
        return urlInput;
    },

    replaceCurrent(url) {
        this.originalReplaceState.call(win.history, win.history.state, "", url);
    },

    showFilter() {
        const url = this.addFilter(win.location.href);
        if (url !== win.location.href) this.replaceCurrent(url);
    },

    hideFilter() {
        const parsed = new URL(win.location.href);
        if (!this.mediaPathRe.test(parsed.pathname) || !parsed.searchParams.has("filter")) return;

        parsed.searchParams.delete("filter");
        this.replaceCurrent(parsed.pathname + parsed.search + parsed.hash);
    },

    init() {
        const proto = win.History.prototype;
        this.originalReplaceState = proto.replaceState;

        this.showFilter();

        for (const method of ["pushState", "replaceState"]) {
            proto[method] = new Proxy(proto[method], {
                apply: (target, thisArg, args) => {
                    if (args[2]) args[2] = this.addFilter(args[2]);
                    const result = Reflect.apply(target, thisArg, args);
                    setTimeout(() => this.hideFilter(), 0);
                    return result;
                },
            });
        }

        win.addEventListener("popstate", () => {
            this.showFilter();
            setTimeout(() => this.hideFilter(), 0);
        });
        win.addEventListener("load", () => this.hideFilter());
    },
};

const timeline = {
    getPhoto(json) {
        return json?.data?.user_result_by_screen_name?.result?.profile_user_photo_timeline?.timeline;
    },

    getVideo(json) {
        return json?.data?.user_result_by_screen_name?.result?.profile_user_video_timeline?.timeline;
    },

    extractVideos(videoTimeline) {
        const addEntries = videoTimeline?.instructions?.find(
            (inst) => inst.__typename === "TimelineAddEntries" && Array.isArray(inst.entries),
        );
        if (!addEntries) return { videos: [], nextCursor: undefined };

        const videos = [];
        let nextCursor;

        for (const entry of addEntries.entries) {
            const entryId = entry.entry_id || entry.entryId || "";
            if (entryId.startsWith("cursor-bottom-")) {
                nextCursor = entry.content?.value;
                continue;
            }

            const tweetContent = entry.content?.content;
            const restId = tweetContent?.tweet_results?.rest_id;
            if (!restId || tweetContent?.__typename !== "TimelineTweet") continue;

            videos.push({
                restId,
                moduleItem: {
                    entry_id: `profile-photo-grid-0-tweet-${restId}`,
                    item: {
                        __typename: "TimelineTimelineItem",
                        content: { ...tweetContent, display_type: "MediaGrid" },
                    },
                },
            });
        }

        return { videos, nextCursor };
    },

    findItems(photoTimeline) {
        const { instructions = [] } = photoTimeline || {};
        for (const inst of instructions) {
            if (inst.__typename === "TimelineAddToModule") return inst.module_items;

            if (inst.__typename === "TimelineAddEntries") {
                const moduleEntry = inst.entries?.find((entry) => Array.isArray(entry.content?.items));
                if (moduleEntry) return moduleEntry.content.items;
            }
        }
    },

    mergeVideos(photoTimeline, videos, isFirstPage) {
        const items = this.findItems(photoTimeline) ?? this.createItems(photoTimeline, videos[0].restId, isFirstPage);
        const merged = new Map();

        for (const moduleItem of items) {
            const restId = moduleItem.item?.content?.tweet_results?.rest_id;
            if (restId) merged.set(restId, { restId, moduleItem });
        }

        for (const video of videos) {
            if (!merged.has(video.restId)) merged.set(video.restId, video);
        }

        const sorted = merged.values().toArray().toSorted((a, b) => {
            const idA = BigInt(a.restId);
            const idB = BigInt(b.restId);
            if (idB > idA) return 1;
            if (idB < idA) return -1;
            return 0;
        });

        items.splice(0, items.length, ...sorted.map((entry) => entry.moduleItem));
    },

    createItems(photoTimeline, sortIndex, isFirstPage) {
        const items = [];

        if (isFirstPage) {
            const addEntries = photoTimeline.instructions.find((inst) => inst.__typename === "TimelineAddEntries");
            addEntries.entries.unshift({
                content: {
                    __typename: "TimelineTimelineModule",
                    client_event_info: { component: "profile-photo" },
                    display_type: "VerticalGrid",
                    items,
                },
                entry_id: "profile-photo-grid-0",
                sort_index: sortIndex,
            });
        } else {
            photoTimeline.instructions.unshift({
                __typename: "TimelineAddToModule",
                module_entry_id: "profile-photo-grid-0",
                module_items: items,
            });
        }

        return items;
    },
};

const videoMerge = {
    cursors: new Map(),
    queryId: "WIJix2SUP1UzDbU1cE5M0w",

    async fetchAndMerge(url, variables, response, fetchTarget, fetchThis, init) {
        const { screenName, cursor } = variables;
        if (!cursor) this.cursors.delete(screenName);

        const savedCursor = this.cursors.get(screenName);
        if (cursor && !savedCursor) return response;

        const json = await response.clone().json();
        const photoTimeline = timeline.getPhoto(json);
        if (!photoTimeline) return response;
        console.log("[debug] photo", { cursor, saved: savedCursor, items: timeline.findItems(photoTimeline)?.length, types: photoTimeline.instructions.map((inst) => inst.__typename) });
        const moduleEntry = photoTimeline.instructions.find((inst) => inst.__typename === "TimelineAddEntries")?.entries?.find((entry) => Array.isArray(entry.content?.items));
        console.log("[debug] module", JSON.stringify({ ...moduleEntry, content: { ...moduleEntry?.content, items: moduleEntry?.content?.items?.length } }));
        if (!timeline.findItems(photoTimeline)) console.log("[debug] empty", JSON.stringify(photoTimeline.instructions).slice(0, 1500));

        const videoUrl = new URL(url);
        videoUrl.pathname = `/graphql/${this.queryId}/UserVideoTimeline`;

        const videoVariables = { ...variables };
        if (savedCursor) videoVariables.cursor = savedCursor;
        else delete videoVariables.cursor;

        videoUrl.searchParams.set("variables", JSON.stringify(videoVariables));

        const videoResponse = await Reflect.apply(fetchTarget, fetchThis, [videoUrl.href, init]);
        if (!videoResponse.ok) return response;

        const videoTimeline = timeline.getVideo(await videoResponse.json());
        if (!videoTimeline) return response;

        const videoEntries = videoTimeline.instructions.find((inst) => inst.__typename === "TimelineAddEntries")?.entries;
        console.log("[debug] videoEntries", JSON.stringify(videoEntries?.map((entry) => ({ id: entry.entry_id || entry.entryId, type: entry.content?.__typename, inner: entry.content?.content?.__typename }))));
        console.log("[debug] videoInstructions", videoTimeline.instructions.map((inst) => inst.__typename));

        const { videos, nextCursor } = timeline.extractVideos(videoTimeline);
        console.log("[debug] video", { count: videos.length, nextCursor });
        this.cursors.set(screenName, nextCursor);

        if (videos.length > 0) timeline.mergeVideos(photoTimeline, videos, !cursor);

        const headers = new Headers(response.headers);
        headers.delete("content-length");
        headers.delete("content-encoding");

        return Response.json(json, {
            status: response.status,
            statusText: response.statusText,
            headers,
        });
    },

    init() {
        win.fetch = new Proxy(win.fetch, {
            apply: async (target, thisArg, argArray) => {
                const [input, init] = argArray;

                const url = typeof input === "string" ? input : input?.url || "";
                const matched = /\/graphql\/([^/]+)\/UserVideoTimeline/.exec(url);
                if (matched) this.queryId = matched[1];

                const response = await Reflect.apply(target, thisArg, argArray);
                if (!url.includes("UserPhotoTimeline")) return response;

                try {
                    const variablesRaw = new URL(url).searchParams.get("variables");
                    if (!variablesRaw) return response;

                    const variables = JSON.parse(variablesRaw);
                    return await this.fetchAndMerge(url, variables, response, target, thisArg, init);
                } catch (error) {
                    console.error("[Restore media tab]", error);
                    return response;
                }
            },
        });
    },
};

const mediaTab = {
    init() {
        const observer = new MutationObserver(this.callback);

        observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
    },

    callback(_, observer) {
        const node = document.querySelector("button[role='tab'][aria-haspopup='menu'] ~ button[role='tab'][aria-haspopup='menu'][aria-selected='false']:last-of-type");

        if (!node) return;
        observer.disconnect();

        // eslint-disable-next-line unicorn/prefer-dom-node-text-content
        document.documentElement.style.setProperty("--media-tab-label", JSON.stringify(node.innerText.trim()));

        node.addEventListener("click", (event) => {
            event.stopImmediatePropagation();
            win.history.pushState(undefined, "", `/${location.pathname.split("/", 2)[1]}/media`);
            win.dispatchEvent(new win.PopStateEvent("popstate"));
        });
    },
};

mediaURL.init();
videoMerge.init();
mediaTab.init();

GM_addStyle(`
button[role="tab"][aria-haspopup="menu"][aria-selected="true"]:last-of-type {
    pointer-events: none;
    font-size: 0;

    & *:has(svg) {
        display: none;
    }

    &::before {
        content: var(--media-tab-label, "Media");
        font-size: 14px;
    }
}
`);