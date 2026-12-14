// ==UserScript==
// @name         Twitter/X - Restore only media tab layout
// @namespace    https://greasyfork.org/users/821661
// @version      1.0.3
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

const CONFIG = {
    mediaPath: /^\/[^/]+\/media\/?$/,
    searchQueryId: "9gE3mcwUMBahNHFklwCUDA",
    searchCount: 20,
    searchProduct: "Latest",
    gridModuleId: "profile-photo-grid-0",
};

const SELECTORS = {
    mediaTab: "button[role='tab'][aria-haspopup='menu'][aria-selected='false']:last-of-type",
    selectedMediaTab: "button[role='tab'][aria-haspopup='menu'][aria-selected='true']:last-of-type",
};

// URL and browser history handling
const mediaURL = {
    originalReplaceState: undefined,
    mediaScrollY: undefined,

    isMediaPath(pathname) {
        return CONFIG.mediaPath.test(pathname);
    },

    restoreMediaScroll() {
        if (this.mediaScrollY === undefined) return;

        const scrollY = this.mediaScrollY;
        win.requestAnimationFrame(() => {
            win.requestAnimationFrame(() => {
                win.scrollTo(win.scrollX, scrollY);
                this.mediaScrollY = undefined;
            });
        });
    },

    addPhotoFilter(urlInput) {
        if (!urlInput) return urlInput;
        try {
            const parsed = new URL(String(urlInput), win.location.origin);
            if (this.isMediaPath(parsed.pathname) && parsed.searchParams.get("filter") !== "photo") {
                parsed.searchParams.set("filter", "photo");
                return parsed.pathname + parsed.search + parsed.hash;
            }
        } catch (error) {
            console.error("[Restore media tab]:", error);
        }
        return urlInput;
    },

    replaceCurrentUrl(url) {
        this.originalReplaceState.call(win.history, win.history.state, "", url);
    },

    showPhotoFilter() {
        const url = this.addPhotoFilter(win.location.href);
        if (url !== win.location.href) this.replaceCurrentUrl(url);
    },

    removePhotoFilter() {
        const parsed = new URL(win.location.href);
        if (!this.isMediaPath(parsed.pathname) || !parsed.searchParams.has("filter")) return;

        parsed.searchParams.delete("filter");
        this.replaceCurrentUrl(parsed.pathname + parsed.search + parsed.hash);
    },

    init() {
        const proto = win.History.prototype;
        this.originalReplaceState = proto.replaceState;

        this.showPhotoFilter();

        for (const method of ["pushState", "replaceState"]) {
            proto[method] = new Proxy(proto[method], {
                apply: (target, thisArg, args) => {
                    const currentIsMedia = this.isMediaPath(win.location.pathname);
                    const destination = args[2]
                        ? new URL(String(args[2]), win.location.href)
                        : new URL(win.location.href);
                    const destinationIsMedia = this.isMediaPath(destination.pathname);

                    if (currentIsMedia && (!destinationIsMedia || method === "pushState")) {
                        this.mediaScrollY = win.scrollY;
                    }
                    if (args[2]) args[2] = this.addPhotoFilter(args[2]);
                    const result = Reflect.apply(target, thisArg, args);
                    setTimeout(() => {
                        this.removePhotoFilter();
                        if (!currentIsMedia && destinationIsMedia) this.restoreMediaScroll();
                    }, 0);
                    return result;
                },
            });
        }

        win.addEventListener("popstate", () => {
            if (this.isMediaPath(win.location.pathname)) this.restoreMediaScroll();
        });
        win.addEventListener("load", () => this.removePhotoFilter());
    },
};

// Search response normalization and grid timeline construction
const timeline = {
    getPhotoTimeline(json) {
        return json?.data?.user_result_by_screen_name?.result?.profile_user_photo_timeline?.timeline;
    },

    toGridModuleItem(timelineItem, entry, metadata = {}) {
        const tweetContent = timelineItem?.content;
        const restId = tweetContent?.tweet_results?.rest_id;
        const result = tweetContent?.tweet_results?.result;
        const tweet = result?.tweet ?? result;
        const hasMedia = tweet?.media_entities2?.length || tweet?.legacy?.entities?.media?.length;
        if (!restId || !hasMedia) return;

        return {
            ...metadata,
            entry_id: `${CONFIG.gridModuleId}-tweet-${restId}`,
            item: {
                ...timelineItem,
                content: { ...tweetContent, display_type: "MediaGrid" },
            },
            sort_index: entry?.sort_index,
        };
    },

    getGridModuleItems(moduleItems) {
        return moduleItems
            .map((moduleItem) => this.toGridModuleItem(moduleItem.item, moduleItem, moduleItem))
            .filter(Boolean);
    },

    readTimelineEntries(entries) {
        const items = [];
        const cursorEntries = [];

        for (const entry of entries) {
            if (entry.content?.__typename === "TimelineTimelineCursor") {
                cursorEntries.push(entry);
            } else {
                const item = this.toGridModuleItem(entry.content, entry, { sort_index: entry.sort_index });
                if (item) items.push(item);
            }
        }

        return { items, cursorEntries };
    },

    dedupeCursorEntries(cursorEntries) {
        const uniqueEntries = [];
        const seenEntryIds = new Set();

        for (const entry of cursorEntries) {
            const entryId = entry.entry_id || entry.entryId;
            if (!entryId || seenEntryIds.has(entryId)) continue;

            seenEntryIds.add(entryId);
            uniqueEntries.push(entry);
        }

        return uniqueEntries;
    },

    readSearchTimeline(searchTimeline) {
        const items = [];
        const cursorEntries = [];
        const instructions = searchTimeline.instructions ?? [];

        for (const instruction of instructions) {
            if (instruction.__typename === "TimelineAddToModule") {
                items.push(...this.getGridModuleItems(instruction.module_items ?? []));
            } else if (instruction.__typename === "TimelineAddEntries") {
                const entries = instruction.entries ?? [];
                const timelineEntries = this.readTimelineEntries(entries);
                items.push(...timelineEntries.items);
                cursorEntries.push(...timelineEntries.cursorEntries);
            } else if (
                instruction.__typename === "TimelineReplaceEntry" &&
                instruction.entry?.content?.__typename === "TimelineTimelineCursor"
            ) {
                cursorEntries.push(instruction.entry);
            }
        }

        const uniqueCursors = this.dedupeCursorEntries(cursorEntries);
        const bottomCursor = uniqueCursors.find((entry) => entry.content?.cursor_type === "Bottom");

        return {
            items,
            cursorEntries: uniqueCursors,
            nextCursor: bottomCursor?.content?.value,
            sortIndex: items[0]?.sort_index,
        };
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
                    entry_id: CONFIG.gridModuleId,
                    sort_index: sortIndex,
                });
            }
        } else if (items.length > 0) {
            instructions.unshift({
                __typename: "TimelineAddToModule",
                module_entry_id: CONFIG.gridModuleId,
                module_items: items,
            });
        }

        return instructions;
    },
};

// GraphQL request interception and response replacement
const mediaFeed = {
    originalFetch: undefined,
    queryId: CONFIG.searchQueryId,

    async requestGraphQL(url, pathname, variables, init) {
        const requestUrl = new URL(url);
        if (pathname) requestUrl.pathname = pathname;
        requestUrl.searchParams.set("variables", JSON.stringify(variables));

        const response = await Reflect.apply(this.originalFetch, win, [requestUrl.href, init]);
        if (!response.ok) throw new Error(`HTTP ${response.status} em ${requestUrl.pathname}`);

        return response;
    },

    getProfileName() {
        return decodeURIComponent(win.location.pathname.split("/", 2)[1]);
    },

    buildSearchVariables(photoVariables, profileName) {
        const relayVariables = Object.fromEntries(
            Object.entries(photoVariables).filter(([key]) => key.startsWith("__relay_internal__pv__")),
        );

        return {
            ...relayVariables,
            rawQuery: `filter:media from:${profileName}`,
            product: CONFIG.searchProduct,
            querySource: "typed_query",
            count: CONFIG.searchCount,
            cursor: photoVariables.cursor,
            withMediaGridTweet: false,
        };
    },

    getSearchTimeline(responseJSON) {
        const searchTimeline = responseJSON?.data?.search_by_raw_query?.search_timeline?.timeline;
        if (!searchTimeline) throw new Error("SearchByRawQuery sem timeline");
        return searchTimeline;
    },

    stopAtEndOfTimeline(media, requestedCursor) {
        const hasNextPage = media.nextCursor && media.nextCursor !== requestedCursor;
        if (hasNextPage && media.items.length > 0) return media;

        return {
            ...media,
            cursorEntries: media.cursorEntries.filter(
                (entry) => entry.content?.cursor_type !== "Bottom",
            ),
            nextCursor: undefined,
        };
    },

    async fetchLatestMedia(url, photoVariables, init) {
        const pathname = `/graphql/${this.queryId}/SearchByRawQuery`;
        const searchVariables = this.buildSearchVariables(photoVariables, this.getProfileName());
        const response = await this.requestGraphQL(url, pathname, searchVariables, init);
        const responseJSON = await response.json();
        const searchTimeline = this.getSearchTimeline(responseJSON);
        const media = timeline.readSearchTimeline(searchTimeline);

        return this.stopAtEndOfTimeline(media, photoVariables.cursor);
    },

    async buildPhotoTimelineResponse(url, photoVariables, init) {
        const [photoResponse, media] = await Promise.all([
            // eslint-disable-next-line unicorn/no-null -- first photo page needs an explicit null cursor
            this.requestGraphQL(url, undefined, { ...photoVariables, cursor: null }, init),
            this.fetchLatestMedia(url, photoVariables, init),
        ]);

        const json = await photoResponse.json();
        timeline.getPhotoTimeline(json).instructions = timeline.buildInstructions(media, !photoVariables.cursor);

        const headers = new Headers(photoResponse.headers);
        headers.delete("content-length");
        headers.delete("content-encoding");

        return Response.json(json, {
            status: photoResponse.status,
            statusText: photoResponse.statusText,
            headers,
        });
    },

    getRequestUrl(input) {
        if (typeof input === "string") return input;
        return input?.url || "";
    },

    updateSearchQueryId(url) {
        const match = /\/graphql\/([^/]+)\/SearchByRawQuery/.exec(url);
        if (match) this.queryId = match[1];
    },

    async handleFetch(target, thisArg, args) {
        const [input, init] = args;
        const url = this.getRequestUrl(input);

        this.updateSearchQueryId(url);
        if (!url.includes("UserPhotoTimeline")) return Reflect.apply(target, thisArg, args);

        try {
            const photoVariables = JSON.parse(new URL(url).searchParams.get("variables"));
            return await this.buildPhotoTimelineResponse(url, photoVariables, init);
        } catch (error) {
            console.error("[Restore media tab]", error);
            return Reflect.apply(target, thisArg, args);
        }
    },

    init() {
        this.originalFetch = win.fetch;
        win.fetch = new Proxy(this.originalFetch, {
            apply: (target, thisArg, args) => this.handleFetch(target, thisArg, args),
        });
    },
};

// Media tab label and navigation
const mediaTab = {
    init() {
        const observer = new MutationObserver((_, currentObserver) =>
            this.attachToMediaTab(currentObserver),
        );

        observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
    },

    attachToMediaTab(observer) {
        const node = document.querySelector(SELECTORS.mediaTab);

        if (!node) return;
        observer.disconnect();

        // eslint-disable-next-line unicorn/prefer-dom-node-text-content
        document.documentElement.style.setProperty("--media-tab-label", JSON.stringify(node.innerText.trim()));

        node.addEventListener("click", this.openMediaTab);
    },

    openMediaTab(event) {
        event.stopImmediatePropagation();
        const profileName = win.location.pathname.split("/", 2)[1];
        win.history.pushState(undefined, "", `/${profileName}/media`);
        win.dispatchEvent(new win.PopStateEvent("popstate"));
    },
};

mediaURL.init();
mediaFeed.init();
mediaTab.init();

GM_addStyle(`
${SELECTORS.selectedMediaTab} {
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
