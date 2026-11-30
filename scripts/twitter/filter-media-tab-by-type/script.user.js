// ==UserScript==
// @name         Twitter/X - Filter Media Tab by Type
// @namespace    https://greasyfork.org/users/821661
// @version      0.2.2
// @description  adds a filter to the media tab to show only photos, only videos, only gifs or all
// @author       Hdyzen
// @match        https://x.com/*
// @grant        GM_addStyle
// @grant        GM_setValue
// @grant        GM_getValue
// @run-at       document-start
// @inject-into  page
// @license      GPL-3.0
// ==/UserScript==

class TMF {
	mediaTabSelector = `[data-testid="primaryColumn"]:has([aria-selected="true"]:is([href$="/media"], [href*="/media?"])) section div:not([class], [data-founded])`;
	mediaItemSelector = `[data-testid="primaryColumn"] [data-testid="cellInnerDiv"] li[role="listitem"]`;
	loadingConfig = {
		element: null,
		delay: 200,
		tries: 0,
		maxTries: 3,
	};
	config = {
		columns: GM_getValue("columns", 3),
	};

	init() {
		const observer = new MutationObserver(() => {
			const tab = document.querySelector(this.mediaTabSelector);
			if (!tab) return;

			const section = tab.closest("section");
			if (!section) return;

			this.appendFilters(section);

			tab.classList.add("tmf-media-tab");
			tab.dataset.founded = true;
			tab.append(this.loading);

			this.onScroll();
		});
		observer.observe(document.documentElement, { childList: true, subtree: true });

		document.addEventListener("scroll", () => {
			this.onScroll();
		});

		document.documentElement.style.setProperty("--tmf-cols", this.config.columns);
	}

	get loading() {
		if (!this.loadingConfig.element) {
			this.loadingConfig.element = document.createElement("div");
			this.loadingConfig.element.className = "tmf-loading-indicator";
			this.loadingConfig.element.innerHTML = `
                <div class="css-g5y9jx r-4d76ec">
                    <div class="css-g5y9jx r-1awozwy r-16y2uox r-1777fci r-dd0y9b r-3o4zer">
                        <div role="progressbar" aria-valuemax="1" aria-valuemin="0" class="css-g5y9jx r-1awozwy r-1777fci">
                            <div class="css-g5y9jx r-17bb2tj r-1muvv40 r-1yef0xd r-1ldzwu0" style="height: 26px; width: 26px;">
                                <svg height="100%" viewBox="0 0 32 32" width="100%"><circle cx="16" cy="16" fill="none" r="14" stroke-width="4" style="stroke: rgb(29, 155, 240); opacity: 0.2;">
                                    </circle><circle cx="16" cy="16" fill="none" r="14" stroke-width="4" style="stroke: rgb(29, 155, 240); stroke-dasharray: 80px; stroke-dashoffset: 60px;"></circle>
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>
            `;

			const observer = new IntersectionObserver(entries => this.onIntersection(entries));
			observer.observe(this.loadingConfig.element);
		}

		return this.loadingConfig.element;
	}

	appendFilters(tab) {
		const filters = document.createElement("div");
		filters.className = "tmf-filters";

		const left = document.createElement("div");
		left.className = "tmf-left";

		const filterOptions = ["All", "Videos", "Photos", "GIFs"];

		for (const [index, text] of filterOptions.entries()) {
			const btn = document.createElement("button");

			btn.className = `tmf-filter-button${index === 0 ? " tmf-active" : ""}`;
			btn.innerText = text;

			btn.addEventListener("click", () => {
				// biome-ignore lint/suspicious/useIterableCallbackReturn: false positive
				left.querySelectorAll(".tmf-filter-button").forEach(b => b.classList.remove("tmf-active"));
				btn.classList.add("tmf-active");

				document.documentElement.dataset.tmfFilter = text.toLowerCase();
			});

			left.append(btn);
		}

		const right = document.createElement("div");
		right.className = "tmf-right";
		right.textContent = "Cols:";

		const columns = document.createElement("input");
		columns.type = "number";
		columns.min = "1";
		columns.max = "6";
		columns.value = this.config.columns;

		columns.addEventListener("input", e => {
			document.documentElement.style.setProperty("--tmf-cols", e.target.value);
			GM_setValue("columns", e.target.value);
		});

		right.append(columns);
		filters.append(left, right);
		tab.before(filters);
	}

	onScroll() {
		const rect = this.loading.getBoundingClientRect();
		const isVisible = rect.top <= window.innerHeight && rect.bottom > 0;

		if (!isVisible) {
			return;
		}

		this.loadMore();
	}

	onIntersection(entries) {
		const firstEntry = entries[0];
		if (!firstEntry.isIntersecting) {
			return;
		}
		this.loadMore();
	}

	loadMore() {
		const nodes = [...document.querySelectorAll(this.mediaItemSelector)].slice(0, 12);
		if (nodes.length === 0) {
			console.log("No more items to load");

			this.loadingConfig.tries++;
			setTimeout(() => {
				if (this.loadingConfig.tries >= this.loadingConfig.maxTries) {
					console.log("Max tries reached");
					this.loadingConfig.element.remove();
					return;
				}
				this.loadMore();
			});

			return;
		}
		this.loadingConfig.tries = 0;

		for (const node of nodes) {
			const text = node.textContent;
			if (text === "") {
				node.dataset.mediaType = "photo";
			} else if (text === "GIF") {
				node.dataset.mediaType = "gif";
			} else {
				node.dataset.mediaType = "video";
			}
		}

		const firstNode = nodes[0];
		firstNode.closest(".tmf-media-tab").append(...nodes);

		if (this.loading.getBoundingClientRect().top <= window.innerHeight) {
			queueMicrotask(() => this.loadMore());
		}
	}
}

function main() {
	const tmf = new TMF();
	tmf.init();
}
main();

GM_addStyle(`
    :root {
        --tmf-cols: 3;
    }
    .tmf-loading-indicator {
        grid-column: 1 / -1;
        order: 1;
    }
    .tmf-filters {
        position: sticky;
        top: 53px;
        z-index: 11;

        display: flex;
        justify-content: space-between;

        background-color: rgba(0, 0, 0, 0.65);
        border-bottom: 1px solid rgb(47, 51, 54);
        backdrop-filter: blur(12px);

        padding: 4px;
    }
    .tmf-left, .tmf-right {
        display: flex;
        align-items: center;
        gap: 0.5rem;
    }
    .tmf-filter-button {
        background: none;
        border: 1px solid rgb(29, 155, 240);
        color: rgb(29, 155, 240);
        cursor: pointer;
        padding: 0.375rem 0.875rem;
        border-radius: 1rem;
        font-weight: 600;
        font-family: -apple-system, system-ui;
        font-size: 14px;
    }
    .tmf-filter-button:hover:not(.tmf-active) {
        background-color: rgb(29 155 240 / 0.1);
    }
    .tmf-filter-button.tmf-active {
        background: rgb(29, 155, 240);
        color: #fff;
    }
    .tmf-right {
        color: rgb(113, 118, 123);
        font-family: -apple-system, system-ui;
        font-size: 14px;
        font-weight: 700;
    }
    .tmf-right input {
        background-color: rgb(32, 35, 39);
        border: 1px solid transparent;
        color: rgb(231, 233, 234);
        border-radius: 4px;
        padding: 4px 8px;
        width: 48px;
        outline: none;
        font-family: inherit;
        font-size: 14px;
        text-align: center;
        transition: border-color 0.2s;
    }
    .tmf-right input:focus {
        border-color: rgb(29, 155, 240);
    }

    /* Modifications for script work */
    html[data-tmf-filter="videos"] .tmf-media-tab > li:not([data-media-type="video"]),
    html[data-tmf-filter="photos"] .tmf-media-tab > li:not([data-media-type="photo"]), 
    html[data-tmf-filter="gifs"] .tmf-media-tab > li:not([data-media-type="gif"]) {
        display: none;
    }
    .tmf-media-tab [data-testid="cellInnerDiv"] {
        visibility: hidden;
        height: 0;
    }
    .tmf-media-tab {
        display: grid;
        grid-template-columns: repeat(var(--tmf-cols), 1fr);
        align-content: baseline;
        gap: 4px;

        margin: 4px;

        min-height: 900px !important;
    }
    .tmf-media-tab > li[role="listitem"] {
        height: fit-content;
        width: auto !important;
    }
`);
