# Twitter/X - Restore only media tab layout

Restores **only** the media tab to the old grid layout, keeping the rest of the profile redesign untouched.

## Notes

* Works only on `x.com`, since `twitter.com` redirects to `x.com`.
* The script patches native browser methods (`history.pushState`, `history.replaceState` and `window.fetch`) to rewrite the media tab without touching the rest of the profile. This is what keeps the change scoped, but it can break pages or other scripts that rely on the same methods.
* Because it depends on Twitter's internal GraphQL responses, it can break when those change.
* After installing the script, refresh the Twitter/X page with <code>Ctrl + F5</code> or <code>Ctrl + Shift + R</code>.
* If you find any page that does not work, please comment on GreasyFork.

## Account risk

This script makes requests to internal Twitter/X endpoints that were not intended to provide a unified media tab. Using scripts with the X website may violate its rules and could result in account restrictions, suspension, or a ban. Read [X's automation rules](https://support.x.com/articles/18311), use this script at your own risk, and consider using a secondary or disposable account.

## Test URL

https://x.com/hdyzen/media

## Others Twitter scripts

- [Twitter - Restore media grid in posts](https://greasyfork.org/scripts/591374-twitter-restore-media-grid-in-posts)
- [Twitter/X - Redirect media tab to search](https://greasyfork.org/scripts/612823-twitter-x-redirect-media-tab-to-search/)
- [Twitter/X show adult content](https://greasyfork.org/scripts/492178-twitter-x-show-adult-content)

## License

[GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html)
