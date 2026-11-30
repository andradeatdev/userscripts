// ==UserScript==
// @name               Fuckingfast prevent new tab
// @namespace          https://greasyfork.org/users/821661
// @version            0.1
// @description        prevent the new tab from opening when you click on the download button
// @author             hdyzen
// @match              https://fuckingfast.co/*
// @grant              none
// @license            GPL-3.0
// ==/UserScript==

Document.prototype.createElement = new Proxy(Document.prototype.createElement, {
    apply(target, thisArg, args) {
        const err = new Error();
        if (!err.stack.includes("cloudflare")) return;

        return Reflect.apply(target, thisArg, args);
    },
});
