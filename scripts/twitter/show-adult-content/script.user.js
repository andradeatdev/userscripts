// ==UserScript==
// @name                Twitter/X show adult content
// @namespace           https://greasyfork.org/users/821661
// @version             2.0.14
// @description         show adult content on twitter/x
// @author              hdyzen
// @match               https://x.com/*
// @grant               unsafeWindow
// @run-at              document-start
// @license             GPL-3.0
// ==/UserScript==

function main() {
    const { parse } = JSON;

    JSON.parse = (text, reviver) => {
        if (!String(text).includes("media_visibility_results")) return parse(text, reviver);

        return parse(text, (key, value) => key === "media_visibility_results" ? undefined : value);
    };

    Response.prototype.json = async function () {
        const text = await this.text();
        return JSON.parse(text);
    };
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
