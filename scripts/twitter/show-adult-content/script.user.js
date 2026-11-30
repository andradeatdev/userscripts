// ==UserScript==
// @name                Twitter/X show adult content
// @namespace           https://greasyfork.org/users/821661
// @version             2.0.13
// @description         show adult content on twitter/x
// @author              hdyzen
// @match               https://x.com/*
// @grant               unsafeWindow
// @run-at              document-start
// @license             GPL-3.0
// ==/UserScript==

function main() {
    const TARGETS = [
        "rweb_mvr_blurred_media_interstitial_enabled",
        "rweb_age_assurance_flow_enabled",
        "sensitive_tweet_warnings_enabled",
        "sensitive_media_settings_enabled",
        "grok_settings_age_restriction_enabled"
    ];

    const observer = new MutationObserver(() => {
        const primaryColumn = document.querySelector("[data-testid='primaryColumn']:not([data-founded])");
        if (!primaryColumn) return;

        const fiberKey = Object.keys(primaryColumn).find(k => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$"));
        if (!fiberKey) return;

        observer.disconnect();
        primaryColumn.dataset.founded = true;

        let fiber = primaryColumn[fiberKey];
        while (fiber && !fiber.memoizedProps?.value?.featureSwitches) fiber = fiber.return;
        if (!fiber) return;

        const fs = fiber.memoizedProps.value.featureSwitches;
        const isTrue = fs.isTrue;

        fs.isTrue = function (key) {
            const shouldPatch = TARGETS.includes(key);
            return shouldPatch ? false : isTrue.apply(this, [key]);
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

    (document.head || document.documentElement).appendChild(script);
}
injectInPage(main);
