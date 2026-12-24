// ==UserScript==
// @name         Twitter - Restore media grid in posts
// @namespace    https://greasyfork.org/users/821661
// @version      1.0.1
// @description  replace carousel with media grid in posts
// @author       hdyzen
//
// @match        https://x.com/*
//
// @run-at       document-start
// @icon         https://www.google.com/s2/favicons?domain=x.com
//
// @grant        unsafeWindow
//
// @license      GPL-3.0
// ==/UserScript==

function main() {
    const win = typeof unsafeWindow === "undefined" ? window : unsafeWindow;

    const setMediaGrid = obj => {
        if (obj?.featureSwitch?.defaultConfig?.rweb_media_carousel_enabled?.value === true) {
            obj.featureSwitch.defaultConfig.rweb_media_carousel_enabled.value = false;
        }

        if (obj?.featureSwitch?.user?.config?.rweb_media_carousel_enabled?.value === true) {
            obj.featureSwitch.user.config.rweb_media_carousel_enabled.value = false;
        }
    };

    const descriptor = Object.getOwnPropertyDescriptor(win, "__INITIAL_STATE__");
    let storedState;
    if (descriptor) {
        console.log("Initial state found", descriptor);
        storedState = descriptor.get ? descriptor.get.call(win) : descriptor.value;
        setMediaGrid(storedState);
    }

    Object.defineProperty(win, "__INITIAL_STATE__", {
        configurable: true,
        enumerable: true,
        get: () => storedState,
        set: newState => {
            try {
                if (descriptor?.set) descriptor.set.call(win, newState);
            }
            catch (error) {
                console.error("Failed to call old set method:", error);
            }
            storedState = newState;
            if (newState) {
                console.log("New state found", newState);
                setMediaGrid(newState);
            }
        },
    });

    // For new interface
    document.documentElement.insertAdjacentHTML("beforeend", `
    <style>
    article .scrollbar-hide {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        grid-template-rows: repeat(2, minmax(0, 1fr));
        overflow: hidden;
        gap: 2px;

        > * {
            width: 100%;
            height: 100%;
            min-width: 0;
            min-height: 0;
            flex: none;
            aspect-ratio: auto !important;
        }

        &:has(> :only-child) {
            grid-template-columns: 1fr;
            grid-template-rows: 1fr;
        }

        &:has(> :nth-child(2):last-child) {
            grid-template-rows: 1fr;
        }

        &:has(> :nth-child(3):last-child) > :first-child {
            grid-row: span 2;
        }

        &:has(> :nth-child(5):last-child) {
            grid-template-columns: repeat(6, minmax(0, 1fr));

            > :nth-child(-n+2) {
                grid-column: span 3;
            }

            > :nth-child(n+3) {
                grid-column: span 2;
            }
        }

        &:has(> :nth-child(6)) {
            grid-template-columns: repeat(3, minmax(0, 1fr));
            grid-template-rows: repeat(2, minmax(0, 1fr));

            > :nth-child(n+7) {
                display: none;
            }

            > :nth-child(6)::before {
                content: "+" attr(data-more);
                position: absolute;
                inset: 0;
                display: grid;
                place-items: center;
                background: rgb(0 0 0 / 50%);
                color: white;
                font-size: 2rem;
                z-index: 1;
                pointer-events: none;
            }
        }
    }

    article .scrollbar-hide > *, article .scrollbar-hide > * > * {
        min-width: 0;
        min-height: 0;
        aspect-ratio: auto !important;
    } 
    </style>
    `);
}

function injectInPage(fn) {
    const cleanup = () => {
        URL.revokeObjectURL(url);
        script.remove();
    };

    const code = `(${fn.toString()})();`;
    const blob = new Blob([code], {
        type: "application/javascript",
    });

    const url = URL.createObjectURL(blob);
    const script = document.createElement("script");

    script.src = url;

    script.onload = () => {
        cleanup();
    };

    script.onerror = () => {
        cleanup();
        main();
    };

    (document.head || document.documentElement).append(script);
}
injectInPage(main);
