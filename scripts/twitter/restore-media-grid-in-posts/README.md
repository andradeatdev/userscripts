# Twitter - Restore media grid in posts

Replaces the media carousel with the old media grid in posts.

## What it does

* **Carousel off** — flips Twitter's `rweb_media_carousel_enabled` feature switch to `false` in `__INITIAL_STATE__`, both in the default config and in the user config, so posts render the media grid instead of the carousel.
* **Grid layout on the new interface** — injects CSS that turns the media container inside `article` into a grid: one item fills the post, two sit side by side, three use a large item on the left with two stacked on the right, and four fill a 2×2 grid.
* **Late state** — hooks `__INITIAL_STATE__` at `document-start`, so it also catches the state Twitter assigns after the page starts loading.

## Notes

* Works only on `x.com`, since `twitter.com` redirects to `x.com`.
* Relies on Twitter's internal feature switch name (`rweb_media_carousel_enabled`) and on the `scrollbar-hide` class used by the media container. If Twitter renames either of them, the script stops working.
* The script has to run in the page context, so it injects itself as an inline `<script>`.
* After installing the script, refresh the Twitter/X page with <code>Ctrl + F5</code> or <code>Ctrl + Shift + R</code>.
* If you find any post that does not work, please comment on GreasyFork.

## Others Twitter scripts

- [Twitter/X - Restore only media tab layout](https://greasyfork.org/scripts/591531-twitter-x-restore-only-media-tab-layout)
- [Twitter/X show adult content](https://greasyfork.org/scripts/492178-twitter-x-show-adult-content)

## License

[GPL-3.0](https://www.gnu.org/licenses/gpl-3.0.html)
