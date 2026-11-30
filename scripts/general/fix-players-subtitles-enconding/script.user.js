// ==UserScript==
// @name               Fix players subtitles enconding
// @namespace          https://greasyfork.org/users/821661
// @version            1.0.0
// @description        tries to fix the encoding of the track in players
// @author             hdyzen
// @match              https://*/*
// @grant              none
// @run-at             document-start
// @license            GPL-3.0
// ==/UserScript==

const nativeReadAsText = FileReader.prototype.readAsText;

FileReader.prototype.readAsText = function (blob, targetEncoding = "utf-8") {

    const bufferReader = new FileReader();
    bufferReader.readAsArrayBuffer(blob);

    bufferReader.onload = () => {
        const buffer = bufferReader.result;

        try {
            const utf8Decoder = new TextDecoder(targetEncoding, { fatal: true });
            utf8Decoder.decode(buffer);
        } catch {
            console.log(`FileReader.readAsText: ${targetEncoding} decode failed, trying windows-1252`);
            targetEncoding = "windows-1252";
        }

        nativeReadAsText.call(this, blob, targetEncoding);
    };
};

File.prototype.text = async function () {
    const buffer = await this.arrayBuffer();

    try {
        const utf8Decoder = new TextDecoder("utf-8", { fatal: true });
        return utf8Decoder.decode(buffer);
    } catch {
        console.log("File.text: utf-8 decode failed, trying windows-1252");
        const ansiDecoder = new TextDecoder("windows-1252", { fatal: true });
        return ansiDecoder.decode(buffer);
    }
};