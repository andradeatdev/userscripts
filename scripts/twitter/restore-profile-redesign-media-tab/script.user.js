// ==UserScript==
// @name         Twitter/X - Restore profile redesign layout (Media Tab)
// @namespace    https://greasyfork.org/users/821661
// @version      0.0.9
// @description  reverts the profile redesign layout.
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

function main() {
    const observer = new MutationObserver(() => {
        const primaryColumn = document.querySelector("[data-testid='primaryColumn']:not([data-founded])");
        if (!primaryColumn) return;

        const fiberKey = Object.keys(primaryColumn).find(k => k.startsWith("__reactFiber$"));
        if (!fiberKey) return;

        observer.disconnect();
        primaryColumn.dataset.founded = true;

        let fiber = primaryColumn[fiberKey];
        while (fiber && !fiber.memoizedProps?.value?.featureSwitches) fiber = fiber.return;
        if (!fiber) return;

        const fs = fiber.memoizedProps.value.featureSwitches;
        const { isTrue } = fs;

        fs.isTrue = function (key) {
            console.log(key);
            const shouldPatch = key === "responsive_web_profile_redesign_enabled";
            return shouldPatch ? false : Reflect.apply(isTrue, this, [key]);
        };
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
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
