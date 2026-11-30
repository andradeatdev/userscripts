// ==UserScript==
// @name         Twitter/X - Restore only media tab layout
// @namespace    https://greasyfork.org/users/821661
// @version      0.0.4
// @description  reverts only the media tab to the grid view instead of the vertical list.
// @author       hdyzen
// @match        https://x.com/*
// @grant        GM_info
// @grant        unsafeWindow
// @run-at       document-start
// @license      GPL-3.0
// ==/UserScript==

function main() {
    const pageWindow = typeof unsafeWindow !== "undefined" ? unsafeWindow : window;

    pageWindow.String.prototype.toLowerCase = new Proxy(pageWindow.String.prototype.toLowerCase, {
        apply(target, thisArg, args) {
            const result = Reflect.apply(target, thisArg, args);

            if (thisArg.endsWith("/media") && thisArg === location.pathname) {
                return `${result}-media`;
            }

            return Reflect.apply(target, thisArg, args);
        },
    });

    pageWindow.Object.freeze = new Proxy(pageWindow.Object.freeze, {
        apply(target, thisArg, argArray) {
            const obj = argArray[0];

            if (obj && obj.media === "media" && obj.photos === "photos" && obj.videos === "videos") {
                obj.photos = obj.videos = "media";
            }

            return Reflect.apply(target, thisArg, argArray);
        },
    });
}

function injectInPage(fn) {
    const { sandboxMode, injectInto } = GM_info;
    if (sandboxMode === "raw" || injectInto === "page") {
        main();
        return;
    }

    // Fallback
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
    script.textContent = code;

    const nonce = document.querySelector("script[nonce]");
    if (nonce) script.nonce = nonce.nonce;

    script.onload = () => {
        cleanup();
    };

    script.onerror = () => {
        cleanup();
    };

    (document.head || document.documentElement).appendChild(script);
}
injectInPage(main);
