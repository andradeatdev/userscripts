// ==UserScript==
// @name         Twitter/X - Redirect media tab to search
// @namespace    https://greasyfork.org/users/821661
// @version      0.0.1
// @description  redirect the media tab to the search media tab with grid view.
// @author       hdyzen
//
// @match        https://x.com/*
//
// @run-at       document-start
// @icon         https://www.google.com/s2/favicons?domain=x.com
//
// @grant        none
//
// @license      GPL-3.0
// ==/UserScript==

function init() {
    const redirect = () => {
        const [, user, tab] = location.pathname.split("/", 3);
        if (tab !== "media") return;

        const query = encodeURIComponent(`from:${user} filter:media`);
        location.replace(`/search?q=${query}&f=media`);
    };

    navigation.addEventListener("navigatesuccess", redirect);
    redirect();
}

init();