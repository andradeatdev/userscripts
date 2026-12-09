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
// @license            GPL-3.0
// ==/UserScript==

const win = unsafeWindow;

const SVG_ARROW =
    "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='currentColor' width='24' height='24'><path d='M10.828 12l4.95 4.95-1.414 1.414L8 12l6.364-6.364 1.414 1.414z'/></svg>";

const commands = {
    cmds: {},

    addCommand(name, options) {
        if (Object.hasOwn(this.cmds, name)) return;
        this.cmds[name] = options;
    },

    getCommandIcon(name) {
        return `https://api.iconify.design/material-symbols/${name}.svg?color=%23fff`;
    },

    registerCommands() {
        const callback = (key, currentState) => {
            GM_setValue(key, !currentState);
            location.reload();
        };

        for (const [key, command] of Object.entries(this.cmds)) {
            console.log(key, command);
            const currentState = GM_getValue(key, command.default);
            if (currentState) command.callback();

            GM_registerMenuCommand(`[${currentState ? "✓" : "✗"}] ${command.label}`, () => callback(key, currentState), {
                autoClose: false,
                id: key,
                title: command.label,
                icon: this.getCommandIcon(command.icon),
            });
        }
    },
};

commands.addCommand("filesClickable", {
    label: "Make files links clickable",
    icon: "link",
    default: true,

    callback() {
        const files = document.querySelectorAll(".file-item");
        for (const file of files) {
            const onclick = file.getAttribute("onclick");
            const id = onclick.split("/")?.at(-1).slice(0, -1);

            const link = document.createElement("a");
            link.href = `https://${location.hostname}/d/${id}`;
            link.addEventListener("click", (ev) => ev.stopPropagation());
            file.append(link);
        }
    },
});

commands.addCommand("backForwardButtons", {
    label: "Add back/forward buttons",
    icon: "swap-horiz-rounded",
    default: true,

    callback() {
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
    },
});

commands.addCommand("previewToPlayer", {
    label: "Add preview to player",
    icon: "replace-image-rounded",
    default: true,

    callback() {
        const overlay = document.querySelector("#videoPlayOverlay");
        if (!overlay) return;

        const { fileUUID } = win;
        if (!fileUUID) return;

        overlay.style.background = `center / cover no-repeat url("/t/${fileUUID}")`;
    },
});

commands.addCommand("autoSetupVideo", {
    label: "Auto setup video",
    icon: "settings-video-camera-rounded",
    default: true,

    callback() {
        win.setupVideo?.();
    },
});

commands.addCommand("fitVideoInView", {
    label: "Fit video in view",
    icon: "fit-screen-rounded",
    default: true,

    callback() {
        const video = document.querySelector("#videoPlayer");
        if (!video) return;

        video.classList.add("fit-video");
    },
});

commands.registerCommands();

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
