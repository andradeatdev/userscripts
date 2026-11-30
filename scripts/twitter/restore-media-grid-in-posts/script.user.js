// ==UserScript==
// @name         Twitter - Restore media grid in posts
// @namespace    https://greasyfork.org/users/821661
// @version      0.0.6
// @description  replace carousel with media grid in posts
// @author       hdyzen
// @match        https://x.com/*
// @grant        unsafeWindow
// @run-at       document-start
// @license      GPL-3.0
// ==/UserScript==

function main() {
    const pageWindow = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;

    const setMediaGrid = obj => {
        if (obj?.featureSwitch?.defaultConfig?.rweb_media_carousel_enabled?.value === true) {
            obj.featureSwitch.defaultConfig.rweb_media_carousel_enabled.value = false;
        }

        if (obj?.featureSwitch?.user?.config?.rweb_media_carousel_enabled?.value === true) {
            obj.featureSwitch.user.config.rweb_media_carousel_enabled.value = false;
        }
    };

    const descriptor = Object.getOwnPropertyDescriptor(pageWindow, "__INITIAL_STATE__");
    let storedState;
    if (descriptor) {
        console.log("Initial state found", descriptor);
        storedState = descriptor.get ? descriptor.get.call(pageWindow) : descriptor.value;
        setMediaGrid(storedState);
    }

    Object.defineProperty(pageWindow, "__INITIAL_STATE__", {
        configurable: true,
        enumerable: true,
        get: () => storedState,
        set: newState => {
            try {
                if (descriptor?.set) descriptor.set.call(pageWindow, newState);
            }
            catch (err) {
                console.error("Failed to call old set method:", err);
            }
            storedState = newState;
            if (newState) {
                console.log("New state found", newState);
                setMediaGrid(newState);
            }
        },
    });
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

    (document.head || document.documentElement).appendChild(script);
}
injectInPage(main);
