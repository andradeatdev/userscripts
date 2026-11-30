// ==UserScript==
// @name               Youtube show video tags/keywords
// @namespace          https://greasyfork.org/users/821661
// @version            0.3
// @description        show video tags on youtube
// @author             hdyzen
// @match              https://www.youtube.com/*
// @icon               https://www.google.com/s2/favicons?domain=www.youtube.com
// @grant              GM_addStyle
// @license            GPL-3.0
// ==/UserScript==

const state = {
	app: null,
	tagsElement: null,
};

function main() {
	state.app = getApp();
	state.tagsElement = createTagsElement();

	document.addEventListener("yt-rendererstamper-finished", ev => {
		const target = ev.target;
		if (target.nodeName !== "YTD-WATCH-METADATA") return;

		const meta = target.querySelector(":scope > ytd-metadata-row-container-renderer");
		if (!meta) return;

		const tagsElement = state.tagsElement;
		tagsElement.appendTo(meta);
		tagsElement.setTags(getTags());
	});

	document.addEventListener("yt-page-data-updated", () => {
		state.tagsElement.setTags(getTags());
	});
}
main();

function getApp() {
	return state.app ? state.app : document.querySelector("ytd-app");
}

function getTags() {
	return state.app?.__data?.data?.playerResponse?.videoDetails?.keywords || ["Without tags"];
}

function createTagsElement() {
	if (state.tagsElement) return state.tagsElement;

	const wrapper = document.createElement("div");
	wrapper.className = "ytv-tags-element";

	const header = document.createElement("div");
	header.className = "ytv-header";

	const span = document.createElement("span");
	span.className = "ytv-title";
	span.textContent = "Video tags:";

	const copyAll = document.createElement("button");
	copyAll.className = "ytv-copy-all";
	copyAll.textContent = "Copy all";
	copyAll.addEventListener("click", async () => {
		await navigator.clipboard.writeText(getTags().join(", "));
		copyAll.dataset.copied = "true";
		setTimeout(() => (copyAll.dataset.copied = null), 1000);
	});

	const tags = document.createElement("div");
	tags.className = "ytv-tags";
	tags.textContent = "Loading...";

	header.append(span, copyAll);
	wrapper.append(header, tags);

	return {
		appendTo(node) {
			node.append(wrapper);
		},
		setTags(keywords) {
			const tagsElements = keywords.map(keyword => {
				const tag = document.createElement("span");
				tag.textContent = keyword;
				tag.className = "ytv-tag";

				tag.addEventListener("click", async () => {
					await navigator.clipboard.writeText(keyword);
					tag.dataset.copied = "true";
					setTimeout(() => (tag.dataset.copied = null), 1000);
				});

				return tag;
			});

			tags.replaceChildren(...tagsElements);
		},
	};
}

GM_addStyle(`
    .ytv-tags-element {
        display: flex;
        flex-direction: column;
        gap: 12px;

        margin-top: 10px;
    }

    .ytv-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    .ytv-title {
        font-family: Roboto, Arial, sans-serif;
        font-size: 18px;
        font-weight: 700;
        line-height: 28px;
    }

    .ytv-tags {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
    }

       .ytv-copy-all, .ytv-tag {
        position: relative;
        
        padding: 4px 12px;
        border-radius: 6px;
        
        background-color: rgb(255 255 255 / 0.1);
        color: #f1f1f1;

        font-family: Roboto, Arial, sans-serif;
        font-size: 14px;

        cursor: pointer;
    }

    .ytv-copy-all {
        height: 40px;

        outline: none;
        border: none;
        border-radius: 9999px;

        font-weight: 500;

        padding: 6px 16px;
    }

    :where(.ytv-copy-all, .ytv-tag)[data-copied="true"] {
        color: transparent;
    }

    :where(.ytv-copy-all, .ytv-tag)[data-copied="true"]::before {
        display: flex;
        align-items: center;
        justify-content: center;

        content: "Copied!";
        position: absolute;
        inset: 0;

        color: #f1f1f1;
        text-align: center;
    }

    :where(.ytv-copy-all, .ytv-tag):hover {
        background-color: rgb(255 255 255 / 0.2);
    }
`);
