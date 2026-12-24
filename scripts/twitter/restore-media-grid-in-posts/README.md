# Twitter - Restore media grid in posts

Replaces the media carousel with the old media grid in posts.

## Notes

* Works only on `x.com`, since `twitter.com` redirects to `x.com`.
* Relies on Twitter's internal feature switch name (`rweb_media_carousel_enabled`) and on the `scrollbar-hide` class used by the media container. If Twitter renames either of them, the script stops working.
* The script has to run in the page context, so it injects itself as an inline `<script>`.
* After installing the script, refresh the Twitter/X page with <code>Ctrl + F5</code> or <code>Ctrl + Shift + R</code>.
* If you find any post that does not work, please comment on GreasyFork.

## Others Twitter scripts

- [Twitter/X - Restore only media tab layout](https://greasyfork.org/scripts/591531-twitter-x-restore-only-media-tab-layout)
- [Twitter/X - Redirect media tab to search](https://greasyfork.org/scripts/612823-twitter-x-redirect-media-tab-to-search/)
- [Twitter/X show adult content](https://greasyfork.org/scripts/492178-twitter-x-show-adult-content)

## License

[GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html)
