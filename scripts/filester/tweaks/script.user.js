// ==UserScript==
// @name               Filester Tweaks
// @namespace          https://greasyfork.org/users/821661
// @version            0.1.2
// @description        Some tweaks for filester.{me|sh|si|gg}
// @author             hdyzen
// @match              https://filester.me/*
// @match              https://filester.sh/*
// @match              https://filester.si/*
// @match              https://filester.gg/*
// @icon               https://i.imgur.com/6Ax5WHW.png
// @grant              GM_registerMenuCommand
// @grant              GM_getValue
// @grant              GM_setValue
// @grant              GM_addStyle
// @license            AGPL-3.0-only
// ==/UserScript==

const CONFIG = {
    commands: {
        filesClickable: {
            label: "Make files links clickable",
            icon: "link",
            default: GM_getValue("filesClickable", true),
            callback: anchorToFiles,
        },
        backForwardButtons: {
            label: "Add back/forward buttons",
            icon: "swap-horiz-rounded",
            default: GM_getValue("backForwardButtons", true),
            callback: addBackForward,
        },
        previewToPlayer: {
            label: "Add preview to player",
            icon: "replace-image-rounded",
            default: GM_getValue("previewToPlayer", true),
            callback: addPreviewToPlayer,
        },
        autoSetupVideo: {
            label: "Auto setup video",
            icon: "settings-video-camera-rounded",
            default: GM_getValue("autoSetupVideo", true),
            callback: autoSetupVideo,
        },
        fitVideoInView: {
            label: "Fit video in view",
            icon: "fit-screen-rounded",
            default: GM_getValue("fitVideoInView", true),
            callback: fitVideoInView,
        },
    },
};

const $window = unsafeWindow;

const SVG_ARROW =
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor' width='24' height='24'><path d='M10.828 12l4.95 4.95-1.414 1.414L8 12l6.364-6.364 1.414 1.414z'/></svg>";

function main() {
    const callback = (key, command) => {
        GM_setValue(key, !command.default);

        if (command.default) {
            location.reload();
            return;
        }

        command.default = !command.default;
        command.callback();
    };

    for (const key in CONFIG.commands) {
        const command = CONFIG.commands[key];
        if (command.default) command.callback();
        GM_registerMenuCommand(`[${command.default ? "X" : "-"}] ${command.label}`, () => callback(key, command), {
            autoClose: false,
            id: key,
            title: command.label,
            icon: getCommandIcon(command.icon),
        });
    }
}
main();

function anchorToFiles() {
    const files = document.querySelectorAll(".file-item");
    for (const file of files) {
        const onclick = file.getAttribute("onclick");
        const id = onclick.split("/")?.at(-1).slice(0, -1);

        const link = document.createElement("a");
        link.href = `https://${location.hostname}/d/${id}`;
        link.addEventListener("click", (ev) => ev.stopPropagation());
        file.append(link);
    }
}

function addBackForward() {
    const main = document.querySelector("main:where(.w-full, .main-content)");
    if (!main) return;

    const back = document.createElement("button");
    back.innerHTML = SVG_ARROW;
    back.classList.add("back-btn");
    back.addEventListener("click", () => navigation.back());
    back.disabled = !navigation.canGoBack;

    const forward = document.createElement("button");
    forward.innerHTML = SVG_ARROW;
    forward.classList.add("forward-btn");
    forward.addEventListener("click", () => navigation.forward());
    forward.disabled = !navigation.canGoForward;

    const wrapper = document.createElement("div");
    wrapper.classList.add("back-forward-wrapper");

    wrapper.append(back, forward);
    main.prepend(wrapper);
}

function addPreviewToPlayer() {
    const overlay = document.querySelector("#videoPlayOverlay");
    if (!overlay) return;

    const { fileUUID } = $window;
    if (!fileUUID) return;

    overlay.style.background = `center / cover no-repeat url("/t/${fileUUID}")`;
}

function autoSetupVideo() {
    $window.setupVideo?.();
}

function fitVideoInView() {
    const video = document.querySelector("#videoPlayer");
    if (!video) return;

    video.classList.add("fit-video");
}

function getCommandIcon(name) {
    return `https://api.iconify.design/material-symbols/${name}.svg?color=%23fff`;
}

GM_addStyle(`
    .file-item {
        position: relative;
    }

    .file-item a {
        position: absolute;
        inset: 0;
    }

    .file-item .download-btn {
        z-index: 1;
    }

    .back-forward-wrapper {
        display: flex;
        justify-content: space-between;
        align-items: center;

        margin-bottom: 1rem;
    }

    .back-btn, .forward-btn {
        background: rgb(255 255 255 / 0.08);
        padding: 0.5rem;
        border-radius: 0.5rem;
        transition: background 0.15s ease-in-out;
        cursor: pointer;

        &:hover {
            background: rgb(255 255 255 / 0.16);
        }

        &[disabled] {
            opacity: 0.5;
            cursor: not-allowed;
        }
    }

    .forward-btn {
        transform: rotate(180deg);
    }

    .fit-video {
        width: 100% !important;
        height: initial !important;

        min-height: initial !important;
        max-height: 90vh !important;

        object-fit: contain !important;
    }
`);
