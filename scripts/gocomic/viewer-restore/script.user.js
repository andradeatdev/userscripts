// ==UserScript==
// @name               GoComic viewer restore
// @namespace          https://greasyfork.org/users/821661
// @version            0.2.3
// @description        Show comic, removes the upsell overlay, and restores page scrolling.
// @author             hdyzen
// @match              https://www.gocomics.com/*
// @icon               https://www.google.com/s2/favicons?domain=www.gocomics.com
// @grant              GM_addStyle
// @license            MIT
// @noframes
// ==/UserScript==

function main() {
    const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                if (node.nodeType !== Node.ELEMENT_NODE) continue;

                const target = node.querySelector("[class*=\"showComicViewer__skeleton\"]:not([data-processed])");
                if (!target) continue;

                const metaImg = document.querySelector("meta[property='og:image']");
                if (!metaImg) return;

                target.dataset.processed = true;
                target.innerHTML = `<img class="comic-image" src="${metaImg.content}">`;
            }
        }
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true,
    });
}
main();

GM_addStyle(`   
    [class*='upsell'] { display: none !important }
    html, body { overflow: auto !important; position: initial !important }
    .comic-image { background-color: #1f1b19; }
`);
