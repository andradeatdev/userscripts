// ==UserScript==
// @name               Telegram open in web
// @namespace          https://greasyfork.org/users/821661
// @version            0.1
// @description        Add button to open Telegram tg:// links on t.me in web
// @author             hdyzen
// @match              https://t.me/*
// @icon               https://t.me/img/favicon-32x32.png
// @grant              none
// @license            MIT
// ==/UserScript==

const node = document.querySelector(":is(.tgme_action_button_new, .tgme_action_button)[href^='tg://']");

if (node) {
    const div = document.createElement("div");
    div.className = "tgme_page_action tgme_page_web_action";

    const a = document.createElement("a");
    a.className = "tgme_action_button_new tgme_action_web_button";
    a.href = `https://web.telegram.org/#?tgaddr=${encodeURIComponent(node.href)}`;

    const span = document.createElement("span");
    span.className = "tgme_action_button_label";
    span.innerText = "Open in Web";

    a.appendChild(span);
    div.appendChild(a);

    node.parentElement.after(div);
}
