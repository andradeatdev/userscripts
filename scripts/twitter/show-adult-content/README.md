# Twitter/X show adult content

Removes the age verification prompt on Twitter/X.

## Notes

* Works on the following feeds/pages:
  * Home (`/home`)
  * Following Tab (`/home`)
  * Search (`/search`)
  * User posts (`/{user_nick}`)
  * ~~User media (`/{user_nick}/media`)~~ (Not working, twitter don't sending the data items NSFW of media tabs anymore)
  * User post (`/{user_nick}/status/{post_id}`)
* Works only on the `x.com` domain, since `twitter.com` is redirected to `x.com`.
* After installing the script, refresh the Twitter/X page with <code>Ctrl + F5</code> or <code>Ctrl + Shift + R</code>.
* If you find any post or page that does not work, please comment here on GreasyFork.

## Account risk

This script modifies Twitter/X's client-side behavior to bypass age verification prompts. Using scripts to circumvent platform restrictions on the X website may violate its Terms of Service and could result in account restrictions, suspension, or a ban. Read [X's rules](https://support.x.com/articles/18311), use this script at your own risk, and consider using a secondary or disposable account.

## Test URL

https://x.com/hdyzen/status/2076705075137859977

## Others Twitter scripts

- [Twitter - Restore media grid in posts](https://greasyfork.org/scripts/591374-twitter-restore-media-grid-in-posts)
- [Twitter/X - Restore only media tab layout](https://greasyfork.org/scripts/591531-twitter-x-restore-only-media-tab-layout)
- [Twitter/X - Redirect media tab to search](https://greasyfork.org/scripts/612823-twitter-x-redirect-media-tab-to-search/)