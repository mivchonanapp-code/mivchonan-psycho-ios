# App Store Connect from files (`asc.py`)

Keeps an app's App Store Connect pages in line with its `store/` folder, through Apple's App Store Connect API.
Standard library + `openssl`, no other dependencies.

| Command | What it does |
|---|---|
| `asc.py check <store-dir>` | Reads App Store Connect and lists every difference. **Changes nothing** (the client refuses writes). |
| `asc.py apply <store-dir> [--submit-beta]` | Makes App Store Connect match. `--submit-beta` also sends the build to TestFlight beta review. |
| `asc.py bundle-id <store-dir>` | Registers the bundle ID (needed before the app record can be created by hand). |
| `asc.py stage <store-dir> --to <dir>` | Copies this script, `appstore.json`, the listing and the screenshots into the CI repo (used by `tools/ios-push.sh`). |

`--report <dir>` writes `report.md` and `state.json` (what Apple returned before this run changed anything, with the review
contact details hidden). In an apply report a `fixed` row shows what was there and what it was set to. The store's age rating
is recomputed by Apple, so after apply changes an answer, the next check shows the new rating.

## What it covers
App Information (name, subtitle, privacy URL, category, content rights, age rating), the version page (version number, copyright,
manual release, description, keywords, promotional text, URLs, build), screenshots (uploads, deletes, order), App Review notes and
"sign-in required", contact details (copied from another app with `review.contact_from_bundle_id`; never printed or stored here),
price and countries, each in-app purchase (create, name, description, Family Sharing, price, countries, review note and screenshot),
TestFlight (Test Information, review notes, groups, adding the build, What to Test, beta review, public link).
TestFlight works on the build the version page ships (`version.build`: `newest-if-none`, `newest` or a build number), so
what testers install is what goes to App Review; a newer upload is only reported ("newest valid build"). While a pinned build
number isn't processed yet, TestFlight sends nothing rather than an older build. Apple refuses a TestFlight review-details
change without the contact email and phone, so those ride along in every such change.
In-app purchase product IDs are unique across the whole developer account (a deleted one too): each app needs its own, even
when its Google Play product is called `full_unlock`.

## What stays manual (Apple has no API for it)
- **Creating the app record** (+ New App). Apple's API refuses to create apps.
- **App Privacy** ("Data Not Collected"): Apple's privacy questions need an Apple ID login, not an API key.
- **Submit for App Review**: always your click. The script never submits for App Review.

## Where it runs
In Codemagic, where the API key already lives (group `appstore`: `APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_KEY_IDENTIFIER`,
`APP_STORE_CONNECT_PRIVATE_KEY`). Two workflows in the app's `codemagic.yaml`, both started by hand and listed before the
TestFlight one: **App Store page check (changes nothing)** and **App Store page apply (writes the files; never submits for
review)**. The report is in the build's artifacts (`appstore-report/report.md`). The key never touches this machine.

## Files per app
`apps/<app>/store/appstore.json` (structure, URLs, prices, groups) + the listing file's marked blocks
(`<!-- field:as_description max:4000 -->`): `as_name`, `as_subtitle`, `as_promo`, `as_keywords`, `as_description`, `as_whats_new`
(updates only), `as_review_notes`, `tf_description`, `tf_what_to_test`, and the purchase fields named in `appstore.json`.

Prices (the app's `pricing` and each `iap`): `"price": "39.90"`, or a planned change, set as one Apple price schedule:
`"prices": [{"price": "69.90"}, {"price": "99.90", "start": "2027-02-01"}]`. A price Apple doesn't offer in the base territory is
reported with the nearest ones (by `check` too, once the purchase exists). If Apple refuses the planned change, `apply` still sets today's price and reports the
change as an error to set by hand.

## Tests
Offline, against `fake_asc.py` (an in-memory API that checks every token's signature):
```bash
python3 -m unittest discover -s appstore -p 'test_*.py'
```
The fake follows Apple's documented shapes; the first live `check` (grade 6) is what confirms them.
