// ==UserScript==
// @name         Twitter/X show adult content
// @namespace    https://greasyfork.org/users/821661
// @version      2.0.15
// @description  show adult content on twitter/x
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

JSON.parse = new Proxy(JSON.parse, {
    apply(target, thisArg, [text, reviver]) {
        const rev = (key, value) => {
            if (key === "media_visibility_results" || key === "sensitive_media_warning") return;
            return reviver ? reviver.call(this, key, value) : value;
        };

        return Reflect.apply(target, thisArg, [text, rev]);
    },
});

Response.prototype.json = async function () {
    return JSON.parse(await this.text());
};