# Twitter/X - Restore only media tab layout

Restores **only** the media tab to the old grid layout, keeping the rest of the profile redesign untouched.

## Notes

* Works only on `x.com`, since `twitter.com` redirects to `x.com`.
* The script patches native browser methods (`history.pushState`, `history.replaceState` and `window.fetch`) to rewrite the media tab without touching the rest of the profile. This is what keeps the change scoped, but it can break pages or other scripts that rely on the same methods.
* Because it depends on Twitter's internal GraphQL responses, it can break when those change.
* After installing the script, refresh the Twitter/X page with <code>Ctrl + F5</code> or <code>Ctrl + Shift + R</code>.
* If you find any page that does not work, please comment on GreasyFork.

## Test URL

https://x.com/hdyzen/media

## Others Twitter scripts

<!-- - [Twitter - Filter media tab](https://greasyfork.org/scripts/539500-twitter-filter-media-tab) -->
<!-- - [Twitter - Restore media grid in posts](https://greasyfork.org/scripts/591374-twitter-restore-media-grid-in-posts) -->
<!-- - [Twitter - Fix carousel images/videos](https://greasyfork.org/scripts/591345-twitter-fix-carousel-images) -->
- [Twitter/X show adult content](https://greasyfork.org/scripts/492178-twitter-x-show-adult-content)
<!-- - [Hide unfollowed replies (Twitter/X)](https://greasyfork.org/scripts/523589-hide-unfollowed-replies-twitter-x) -->

## License

[GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html)
