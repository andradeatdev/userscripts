// ==UserScript==
// @name         Diudemy - Image to text resolver
// @namespace    https://greasyfork.org/users/821661
// @version      0.0.3
// @description  Resolves simple images to text
// @match        https://www.diudemy.com/*
// @require      https://cdn.jsdelivr.net/npm/ocrad.js@0.0.1/ocrad.min.js
// @grant        none
// ==/UserScript==

const stage = document.createElement("div");
stage.id = "stage-status";
stage.textContent = "CHEKING...";
stage.style.cssText = `
    position: fixed;
    top: 20px;
    right: 20px;
    background: rgba(0, 0, 0, 0.8);
    border-radius: 5px;
    border: 1px solid white;
    padding: 10px;
    color: white;
    font-size: 14px;
    z-index: 99999;
    direction: ltr;
`;

document.body.append(stage);

async function recognizeImage(img) {
    if (!img.complete || !img.naturalWidth) {
        await new Promise((resolve, reject) => {
            img.addEventListener("load", resolve, { once: true });
            img.addEventListener("error", reject, { once: true });
        });
    }

    const scale = 4;
    const threshold = 150;

    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth * scale;
    canvas.height = img.naturalHeight * scale;

    const ctx = canvas.getContext("2d", {
        willReadFrequently: true,
    });

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const data = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const p = data.data;

    for (let i = 0; i < p.length; i += 4) {
        const gray =
            0.299 * p[i] +
            0.587 * p[i + 1] +
            0.114 * p[i + 2];

        const v = gray < threshold ? 0 : 255;
        p[i] = p[i + 1] = p[i + 2] = v;
    }

    ctx.putImageData(data, 0, 0);

    const text = OCRAD(canvas)
        .toUpperCase()
        .replaceAll(/[^A-Z0-9]/g, "");

    return text;
}

const timer = setInterval(async () => {
    const img = document.querySelector("#captchaImage");
    const input = document.querySelector("#captchaInput");
    const submit = document.querySelector("#captchaForm button[type='submit']");

    if (!img || !input || !submit?.checkVisibility() || !img.complete || !img.naturalWidth) {
        return;
    }
    clearInterval(timer);

    try {
        const text = await recognizeImage(img);

        if (text) {
            input.value = text;
            submit.click();
            document.querySelector("#skip-btn").click();
        }
    } catch (error) {
        console.error("Error recognizing image:", error);
    }
}, 1000);

setInterval(() => {
    const skip = document.querySelector("#skip-btn");
    if (!skip) return;

    stage.textContent = skip.textContent;
}, 1000);

document.head.insertAdjacentHTML("beforeend", "<style>[class^='ad'], .article > img ~ :is(h1, h2, p) { display: none !important; } </style>");