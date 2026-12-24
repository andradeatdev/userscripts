// ==UserScript==
// @name         Twitter/X - Media tab filter
// @namespace    https://greasyfork.org/users/821661
// @version      0.2.2
// @description  adds a filter to the media tab to all/photos/videos/gifs.
// @author       hdyzen
//
// @match        https://x.com/*
//
// @run-at       document-start
// @icon         https://www.google.com/s2/favicons?domain=x.com
//
// @grant        GM_addStyle
// @grant        GM_setValue
// @grant        GM_getValue
//
// @license      GPL-3.0
// ==/UserScript==

// CSS selectors
// Photos: div:has([role="tablist"]) > section .grid[role="listitem"]:has(> div > a[href*='/photo/1'])
// Videos: div:has([role="tablist"]) > section .grid[role="listitem"]:has(> div > a[href*='/video/1'])
// Photos: div:has([role="tablist"]) > section .grid[role="listitem"]:has(> div > a[href*='/photo/1'])

function init() {
	patchMap();
}

function patchMap() {
	Map.prototype.get = new Proxy(Map.prototype.get, {
		apply(target, thisArg, args) {
			const result = Reflect.apply(target, thisArg, args);

			// if (args[0]?.includes?.("VHdlZXQ6MjEzNTk5Mzg4ODAxOTk3MjU1OA")) {
			// if (result?.type === "animated_gif") {
			// 	console.log("res=", result);
			// }

			return result;
		},
	});

	Map.prototype.set = new Proxy(Map.prototype.set, {
		apply(target, thisArg, args) {
			const result = Reflect.apply(target, thisArg, args);

			// if (args[0]?.includes?.("VHdlZXQ6MjEzNTk5Mzg4ODAxOTk3MjU1OA")) {
			// if (args[1]?.type === "animated_gif") {
			// 	console.log("set", args[1]);
			// }

			return result;
		},
	});
}

init();
