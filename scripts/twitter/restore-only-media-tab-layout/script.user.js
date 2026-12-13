// ==UserScript==
// @name         Twitter/X - Restore only media tab layout
// @namespace    https://greasyfork.org/users/821661
// @version      1.0.2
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

    getOriginals(json) {
        return json?.data?.user_result_by_screen_name?.result?.profile_user_originals_timeline?.timeline;
    },

    toItem(tweetContent) {
        const restId = tweetContent.tweet_results?.rest_id;
        const result = tweetContent.tweet_results?.result;
        const tweet = result?.tweet ?? result;
        if (!restId || !tweet?.media_entities2?.length && !tweet?.legacy?.entities?.media?.length) return;

        return {
            entry_id: `profile-photo-grid-0-tweet-${restId}`,
            item: {
                __typename: "TimelineTimelineItem",
                content: { ...tweetContent, display_type: "MediaGrid" },
            },
        };
    },


    extractMedia(originalsTimeline, includePin) {
        const addEntries = originalsTimeline.instructions.find(
            (inst) => inst.__typename === "TimelineAddEntries" && Array.isArray(inst.entries),
        );
        const pinEntry = includePin
            ? originalsTimeline.instructions.find((inst) => inst.__typename === "TimelinePinEntry")?.entry
            : undefined;

        const items = [];
        const cursorEntries = [];
        let nextCursor;
        let sortIndex;
        let hasTweets = false;

        const pinnedItem = pinEntry?.content?.content && this.toItem(pinEntry.content.content);
        if (pinnedItem) {
            sortIndex = pinEntry.sort_index;
            items.push(pinnedItem);
        }

        const feedEntries = addEntries?.entries ?? [];
        for (const entry of feedEntries) {
            const entryId = entry.entry_id || entry.entryId || "";
            if (entryId.startsWith("cursor-")) {
                cursorEntries.push(entry);
                if (entryId.startsWith("cursor-bottom-")) nextCursor = entry.content?.value;
                continue;
            }

            const tweetContent = entry.content?.content;
            if (tweetContent?.__typename !== "TimelineTweet") continue;

            hasTweets = true;

            const item = this.toItem(tweetContent);
            if (!item || item.entry_id === pinnedItem?.entry_id) continue;

            sortIndex ??= entry.sort_index;
            items.push(item);
        }

        return { items, cursorEntries, nextCursor, sortIndex, hasTweets };
    },

    buildInstructions({ items, cursorEntries, sortIndex }, isFirstPage) {
        const entries = [...cursorEntries];
        const instructions = [{ __typename: "TimelineAddEntries", entries }];

        if (isFirstPage) {
            instructions.unshift(
                { __typename: "TimelineClearCache" },
                { __typename: "TimelineTerminateTimeline", direction: "Top" },
            );

            if (items.length > 0) {
                entries.unshift({
                    content: {
                        __typename: "TimelineTimelineModule",
                        client_event_info: { component: "profile-photo" },
                        display_type: "VerticalGrid",
                        items,
                    },
                    entry_id: "profile-photo-grid-0",
                    sort_index: sortIndex,
                });
            }
        } else if (items.length > 0) {
            instructions.unshift({
                __typename: "TimelineAddToModule",
                module_entry_id: "profile-photo-grid-0",
                module_items: items,
            });
        }

        return instructions;
    },
};

const mediaFeed = {
    originalFetch: undefined,
    queryId: "BiAc51GbTBse9CTNo59n1w",

    async request(url, pathname, variables, init) {
        const requestUrl = new URL(url);
        if (pathname) requestUrl.pathname = pathname;
        requestUrl.searchParams.set("variables", JSON.stringify(variables));

        const response = await Reflect.apply(this.originalFetch, win, [requestUrl.href, init]);
        if (!response.ok) throw new Error(`HTTP ${response.status} em ${requestUrl.pathname}`);

        return response;
    },

    async fetchMedia(url, variables, init) {
        const pathname = `/graphql/${this.queryId}/UserOriginalsTimeline`;
        let { cursor } = variables;
        let media;

        do {
            // eslint-disable-next-line unicorn/no-null -- GraphQL rejects an omitted sortByMostLiked variable
            const response = await this.request(url, pathname, { ...variables, cursor, sortByMostLiked: null }, init);
            const originalsTimeline = timeline.getOriginals(await response.json());
            if (!originalsTimeline) throw new Error("UserOriginalsTimeline sem timeline");

            media = timeline.extractMedia(originalsTimeline, !cursor);
            cursor = media.nextCursor;
        } while (cursor && media.hasTweets && media.items.length === 0);

        return media;
    },

    async buildResponse(url, variables, init) {
        const [photoResponse, media] = await Promise.all([
            // eslint-disable-next-line unicorn/no-null -- first photo page needs an explicit null cursor
            this.request(url, undefined, { ...variables, cursor: null }, init),
            this.fetchMedia(url, variables, init),
        ]);
        // console.log("[debug] page", { cursor: variables.cursor, ids: media.items.map((item) => item.entry_id.split("-").pop()) });

        const json = await photoResponse.json();
        timeline.getPhoto(json).instructions = timeline.buildInstructions(media, !variables.cursor);

        const headers = new Headers(photoResponse.headers);
        headers.delete("content-length");
        headers.delete("content-encoding");

        return Response.json(json, {
            status: photoResponse.status,
            statusText: photoResponse.statusText,
            headers,
        });
    },

    init() {
        this.originalFetch = win.fetch;

        win.fetch = new Proxy(this.originalFetch, {
            apply: async (target, thisArg, argArray) => {
                const [input, init] = argArray;

                const url = typeof input === "string" ? input : input?.url || "";
                const matched = /\/graphql\/([^/]+)\/UserOriginalsTimeline/.exec(url);
                if (matched) this.queryId = matched[1];

                if (!url.includes("UserPhotoTimeline")) return Reflect.apply(target, thisArg, argArray);

                try {
                    const variables = JSON.parse(new URL(url).searchParams.get("variables"));
                    return await this.buildResponse(url, variables, init);
                } catch (error) {
                    console.error("[Restore media tab]", error);
                    return Reflect.apply(target, thisArg, argArray);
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
        const node = document.querySelector("button[role='tab'][aria-haspopup='menu'][aria-selected='false']:last-of-type");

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
mediaFeed.init();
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