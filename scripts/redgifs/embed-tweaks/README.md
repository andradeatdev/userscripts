# Redgifs Embed Tweaks (RET)

Tweaks redgifs embed/iframe video

> Tweaks ideas may be accepted in: [Comments tab](https://greasyfork.org/pt-BR/scripts/480214-redgifs-embed-tweaks/feedback#post-discussion).

> ☕ Support the project: If this script has been useful to you, consider supporting its development on [Ko-fi](https://ko-fi.com/hdyzen) or [BuyMeACoffee](https://buymeacoffee.com/hdyzen). Your support helps keep the project maintained and updated.

### [Video example of use here](https://i.imgur.com/ICs1zjX.mp4)

### Match all (`https://*/*`) the pages is necessary to be able to download from any page

#### NOTE: Compatible with Violentmonkey and Tampermonkey

This userscript enhances the embedded Redgifs video player on various websites with a host of new features, controls, and optimizations.

## Features

All features can be toggled on or off via the Violentmonkey/Tampermonkey menu.

- **Autoplay**: Automatically starts playing the video.
- **Loop**: Repeats the video.
- **Enable volume slider**: Adds a volume slider when hover the mute button.
- **Prevent link opening**: Stops the video from opening a new Redgifs tab when clicked.
- **Save settings**: Remembers your preferences for HD quality, sound, and volume level across sessions.
- **Sync settings**: Synchronizes preferences across all open Redgifs embeds on the same page.
- **Pause video when not visible**: Pauses the video when it's scrolled out of the viewport.
- **Play one at a time**: Ensures only one Redgifs video is playing at a time on page.
- **Video controls**: Enables keyboard shortcuts for the video.
- **Show download button**: Adds a floating button on the page to download the video in different formats and qualities or copy the direct URL.
- **Prune UI**: Hides elements like user info, the Redgifs logo, and the share button.
- **Detect video patching native method**: An alternative method for detecting the video, may increase performance on certain websites.
- **Reload iframes on demand**: Only reloads embedded videos, to sync preferences, when they are into view.
- **Lazy load iframes**: Optimizes page loading by replacing iframes with a placeholder that loads the video only when visible.
- **No preload videos**: Prevents the browser from downloading video data until playback starts, saving bandwidth.

## Keyboard Shortcuts

| Key | Action |
| :-- | :--- |
| `F` | Toggle fullscreen |
| `M` | Mute / Unmute |
| `Space` | Play / Pause |
| `←` / `→` | Seek backward / forward (5 seconds) |
| `Shift` + `←` / `→` | Seek backward / forward (10 seconds) |
| `↑` / `↓` | Volume up / down (5%) |
| `Shift` + `↑` / `↓` | Volume up / down (10%) |
| `-` / `=` | Decrease / Increase playback speed |
| `Backspace` | Reset playback speed to normal (1x) |
| `Home` / `End` | Go to the beginning / end of the video |

## Installation

1. Install a userscript manager like [Violentmonkey](https://violentmonkey.github.io/get-it/).
2. Install the script from [Greasy Fork](https://greasyfork.org/scripts/480214/).

## Recommendations

- [Redgifs CPU saver](https://greasyfork.org/scripts/553342) by [Raizuto](https://greasyfork.org/users/1528756)


## License

This project is licensed under the MIT License.