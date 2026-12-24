// ==UserScript==
// @name         Twitter/X - Restore media tab grid
// @namespace    https://greasyfork.org/users/821661
// @version      1.0.10
// @description  reverts only the media tab to the grid view instead of the vertical list.
// @author       hdyzen
//
// @match        https://x.com/*
//
// @run-at       document-start
// @icon         https://www.google.com/s2/favicons?domain=x.com
//
// @grant        none
//
// @license      GPL-3.0
// ==/UserScript==

function init() {
    const search = new URLSearchParams(location.search);
    if (search.has("filter")) {
        search.delete("filter");
        history.replaceState(history.state, "", location.pathname + (search.size > 0 ? `?${search}` : "") + location.hash);
        window.dispatchEvent(new PopStateEvent("popstate"));
    } else if (location.pathname.endsWith("/media")) {
        search.set("filter", "video");
        location.search = search.toString();
    }

    patchMap();
    patchFetch();
    modMediaTabCSS();
}

init();

function patchMap() {
    Map.prototype.get = new Proxy(Map.prototype.get, {
        apply(target, thisArg, args) {
            const result = Reflect.apply(target, thisArg, args);

            if (result?.fullPath === "/$username/media") {
                // console.log("result", result);
                if (result?.loaderData?.mediaType) result.loaderData.mediaType = "photos";
                if (result?.staticData?.scribe?.section) result.staticData.scribe.section = () => "photos";
            }

            return result;
        },
    });
}

function patchFetch() {
    let firstRequest = false;
    const photoUserIds = new Map();

    const toSearchUrl = (url, variables) => {
        const parts = url.pathname.split("/");
        parts[2] = "rH9CBt1jB5ZCqd9eFLxZng";
        parts[3] = "SearchByRawQuery";
        url.pathname = parts.join("/");

        variables.rawQuery = `filter:media from:${variables.screenName}`;
        variables.product = "Latest";
        variables.querySource = "typed_query";
        variables.withMediaGridTweet = true;
        // eslint-disable-next-line unicorn/no-null
        if (!firstRequest) variables.cursor = null;
        firstRequest = true;
        url.searchParams.set("variables", JSON.stringify(variables));
    };

    const toEntries = (instruction) => {
        if (instruction.__typename === "TimelineAddToModule") {
            const items = instruction.module_items ?? [];
            return items.map(({ item, sort_index }) => ({ content: item, sort_index }));
        }

        if (instruction.__typename === "TimelineAddEntries") return instruction.entries ?? [];

        const isCursorReplace =
            instruction.__typename === "TimelineReplaceEntry" &&
            instruction.entry?.content?.__typename === "TimelineTimelineCursor";

        return isCursorReplace ? [instruction.entry] : [];
    };

    const toNextPage = (moduleId, moduleItems, cursorEntries) => {
        const addCursors = { __typename: "TimelineAddEntries", entries: cursorEntries };
        if (moduleItems.length === 0) return [addCursors];

        return [
            { __typename: "TimelineAddToModule", module_entry_id: moduleId, module_items: moduleItems },
            addCursors,
        ];
    };

    const toFirstPage = (moduleId, moduleItems, cursorEntries, sortIndex) => {
        const entries = [...cursorEntries];

        if (moduleItems.length > 0) {
            entries.unshift({
                entry_id: moduleId,
                sort_index: sortIndex,
                content: {
                    __typename: "TimelineTimelineModule",
                    client_event_info: { component: "profile-photo" },
                    display_type: "VerticalGrid",
                    items: moduleItems,
                },
            });
        }

        return [
            { __typename: "TimelineClearCache" },
            { __typename: "TimelineTerminateTimeline", direction: "Top" },
            { __typename: "TimelineAddEntries", entries },
        ];
    };

    const toPhotoTimeline = (searchResponse, photoCursor, screenName) => {
        const { instructions = [] } = searchResponse.data.search_by_raw_query.search_timeline.timeline;
        const moduleId = "profile-photo-grid-0";
        const userKey = screenName.toLowerCase();
        const moduleItems = [];
        const cursorEntries = [];
        let userId = photoUserIds.get(userKey);
        let sortIndex;

        for (const entry of instructions.flatMap(toEntries)) {
            if (entry.content?.__typename === "TimelineTimelineCursor") {
                cursorEntries.push(entry);
                continue;
            }

            const content = entry.content?.itemContent ?? entry.content?.content;
            const restId = content?.tweet_results?.rest_id;
            if (!restId) continue;

            const { result } = content.tweet_results;
            const author = (result?.tweet ?? result)?.core?.user_results?.result;
            if (author?.core?.screen_name?.toLowerCase() === userKey) userId ??= author.id;

            sortIndex ??= entry.sort_index;
            moduleItems.push({
                entry_id: `${moduleId}-tweet-${restId}`,
                item: {
                    __typename: "TimelineTimelineItem",
                    itemContent: { ...content, display_type: "MediaGrid" },
                },
            });
        }

        const result = photoCursor
            ? toNextPage(moduleId, moduleItems, cursorEntries)
            : toFirstPage(moduleId, moduleItems, cursorEntries, sortIndex);

        if (userId) photoUserIds.set(userKey, userId);

        return {
            userId,
            timeline: { id: "ProfilePhotoProduct-Timeline", instructions: result },
        };
    };

    // eslint-disable-next-line unicorn/no-global-object-property-assignment
    window.fetch = new Proxy(window.fetch, {
        async apply(target, thisArg, args) {
            const [input] = args;
            if (typeof input !== "string" || !input.includes("UserPhotoTimeline")) {
                return Reflect.apply(target, thisArg, args);
            }

            const url = new URL(input);
            const variables = JSON.parse(url.searchParams.get("variables"));
            toSearchUrl(url, variables);

            const response = await Reflect.apply(target, thisArg, [url.href, ...args.slice(1)]);
            if (!response.ok) return response;

            const { timeline, userId } = toPhotoTimeline(await response.json(), variables.cursor, variables.screenName);
            const body = {
                data: {
                    user_result_by_screen_name: {
                        result: {
                            __typename: "User",
                            id: userId,
                            profile_user_photo_timeline: { timeline },
                        },
                    },
                },
            };

            return Response.json(body, { status: response.status, statusText: response.statusText });
        },
    });
};

function modMediaTabCSS() {
    let moddedMediaLabel = false;

    const saveTabLabel = () => {
        if (moddedMediaLabel) return;

        const node = document.querySelector("button[role='tab'][aria-haspopup='menu'][aria-selected='false']:last-of-type:not([data-pinned-timeline])");
        if (!node) return;

        document.documentElement.style.setProperty("--media-tab-label", JSON.stringify(node.innerText.trim()));
        moddedMediaLabel = true;

    };

    const modTabTitle = () => {
        const title = document.querySelector("head > title");
        if (!title || !title.textContent.includes("Photos by")) return;

        title.textContent = title.textContent.replace("Photos by", "Media by");
    };

    const observer = new MutationObserver(() => {
        saveTabLabel();
        modTabTitle();
    });

    observer.observe(document.documentElement, { childList: true, subtree: true });

    const style = document.createElement("style");
    style.textContent = `
        button[role='tab'][aria-haspopup='menu'][aria-selected='true']:last-of-type:not([data-pinned-timeline]) {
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
    `;
    document.documentElement.append(style);
}
