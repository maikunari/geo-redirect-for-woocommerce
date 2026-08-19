# Review: wordpress.org submission prep (branch `arjuna/geo-redirect-rewrite-readme-fix-name-and`)

> **Resolution (2026-08-19):** All findings below were addressed in a follow-up commit per the
> owner's decisions: license standardized on GPLv3 (headers now match the bundled GPLv3
> license.txt); plugin renamed to "Geo-Redirect for WooCommerce" so name, slug, and text domain
> align; `Tested up to: 7.0` / `WC tested up to: 11.0` set from the live wp.org APIs (WP 7.0.4 /
> WooCommerce 11.0.1 are current — note: the headers still need real testing on those versions
> before submission); popup mode now preserves the URL path; all Plugin Check
> superglobal/nonce errors fixed; and every SHOULD-FIX item resolved (version constant,
> `Requires Plugins` header, gated footer switcher, WP_DEBUG-gated test params, debug-gated
> logging, localized JS strings, text-node injection, `.distignore`, cache keyed on
> REMOTE_ADDR, inline script moved to `wp_add_inline_script`). Still outstanding for the human:
> real-world testing on current WP/WC, and creating the banner/icon/screenshot art for the SVN
> assets directory. The findings below are kept as the historical record of the pre-fix state.

Scope: the 3 commits `d40cc11`, `10eb625`, `e1e2434` vs `main`, reviewed by three independent
lenses (correctness, spec-adherence, security/guidelines); every finding below was re-verified
against the actual code before inclusion.

## Verdict on the submitted work

The three commits are **correct and non-breaking**. The PHP diff was proven string-only:
normalizing `main`'s copy of `geo-redirect-for-woocommerce.php` with the four intended literal
substitutions (display name, text domain header, two notice strings) and diffing against HEAD
yields an empty diff. That rules out logic changes, stored-key changes, and syntax breakage by
construction.

Verified clean:

- **Text domain**: all 74 translation calls use exactly `'geo-redirect-for-woocommerce'`; header
  matches; zero stragglers of `wc-geo-redirect` *as a domain*. Remaining `wc-geo-redirect`
  occurrences (`geo-redirect-for-woocommerce.php:679,899,1296`) are the admin page slug, which
  correctly stayed put, and all three sites agree with each other.
- **Stored keys preserved**: all 8 `wc_geo_redirect_*` option keys, the `wc_geo_store_choice`
  cookie, the `wc_geo_country_*` transient prefix, AJAX action names, nonce actions, and the
  `WC_GEO_CA_DOMAIN`/`WC_GEO_US_DOMAIN` constants are byte-identical to `main`.
- **Trademark (Guideline 17)**: no user-visible string begins with "WooCommerce"/"Woo" — plugin
  name, readme title, menu titles ("Geo-Redirect", "Geo-Redirect Settings"), notices, and popup
  defaults all clean. Remaining "WooCommerce" mentions are legitimate mid-sentence references.
- **readme.txt structure**: valid wp.org format — `=== Geo-Redirect for Dual Stores ===`, all
  required headers, 103-char short description, exactly 5 tags, all required sections in order,
  Stable tag 1.0.0 == header Version 1.0.0.
- **Behavioral claims** in the readme were code-verified (CDN header list, 30-day cookie, 302,
  bot list, skip lists, HPOS declaration, wp-config constants, popup logo, AJAX endpoint) — with
  the one exception in MUST-FIX 4 below.
- **Hygiene**: `defined('ABSPATH') || exit` present; no external HTTP calls/tracking; all admin
  option output escaped; Settings API handles settings nonces; only prefixed globals
  (`wc_geo_redirect()`, `WC_Geo_Redirect`, `WC_GEO_*`).
- **Hard limits respected**: nothing pushed (branch has no upstream; `origin/main` == local
  `main`), repo directory not renamed, no files outside the repo touched, slug unchanged.
- Bonus: the readme rewrite deleted docs for three filters
  (`wc_geo_redirect_should_redirect` etc.) that never existed in the code (zero
  `apply_filters`/`do_action` in the plugin) — a correctness improvement. `CLAUDE.md` still
  documents them, though (see SHOULD-FIX 11).

## MUST-FIX (submission would bounce or mislead)

### 1. License contradiction: headers say GPLv2, bundled license.txt is GPLv3
- `license.txt:2` — `Version 3, 29 June 2007` (full GPLv3 text)
- `geo-redirect-for-woocommerce.php:11-12` and `readme.txt:8-9` — `GPLv2 or later` / gpl-2.0 URI
- Pre-existing on `main`, but a first-submission reviewer will flag the mismatch.
- **Fix**: replace `license.txt` with the GPLv2 text (matches the declared license and the
  WordPress/WooCommerce norm), or change both declarations to GPLv3.

### 2. `Tested up to: 6.4` is ~3 years stale (today: Aug 2026)
- `readme.txt:5`. WP 6.4 shipped Nov 2023; wp.org shows the "untested with the last 3 major
  releases" warning and search demotes it — a first submission looks abandoned on day one.
  `WC tested up to: 9.0` (`readme.txt:11`, php header `:16`) is equally stale (June 2024).
- **Fix (human)**: actually test on the current WordPress major and current WooCommerce, then
  bump both headers. Do not just edit the number without testing.

### 3. Plugin name will not derive the intended slug — decide before submitting
- Name is `Geo-Redirect for Dual Stores` (php `:3`, `readme.txt:1`); text domain and main file
  are `geo-redirect-for-woocommerce`. wp.org pre-fills the slug from the submitted plugin name,
  which would suggest `geo-redirect-for-dual-stores`. The text domain MUST equal the final
  assigned slug or GlotPress translations never load (there is no `load_plugin_textdomain()`
  call — the plugin relies on WP's automatic loading, which keys off the directory slug).
- The brief mandated both this display name and this text domain, so the previous agent followed
  instructions; the tension is inherent in the brief, not an execution error.
- **Fix (human decision at submission time)**: when submitting, explicitly request the slug
  `geo-redirect-for-woocommerce` (the submission form allows stating the desired slug; review
  team confirms it), or rename the plugin to e.g. "Geo-Redirect for WooCommerce" so name, slug,
  and text domain all align (trademark as a *suffix* is permitted).

### 4. readme claims path preservation that the DEFAULT mode does not do
- `readme.txt:30` ("Preserves the current URL path…") and `readme.txt:71` (FAQ) are stated
  unconditionally, but popup mode — the default — builds `'https://' . $this->us_domain`
  host-only (`geo-redirect-for-woocommerce.php:622,628,635,641`) and the JS does
  `window.location.href = response.redirectUrl` (`assets/js/geo-popup.js:128`): the visitor
  lands on the other store's **homepage**. Path preservation is real only in redirect mode
  (`:381-393`) and the footer switcher.
- **Fix**: scope the readme claim ("Redirect mode and the footer switcher preserve the path;
  the popup sends visitors to the other store's home page"), or append the path in
  `ajax_check_location()`.

### 5. Plugin Check errors: raw superglobal reads (reviewers run Plugin Check on first submissions)
- `geo-redirect-for-woocommerce.php:546` — nonce verified raw:
  `wp_verify_nonce($_POST['nonce'], …)` with no `wp_unslash()`/sanitize (line 259 in the same
  file does it correctly, so this is an inconsistency).
- Raw `$_SERVER` reads: `:238`, `:367` (`REQUEST_URI`, feeds the redirect URL build), `:389`,
  `:405` (`HTTP_HOST`), `:450-469` (`get_client_ip()` returns header values raw), `:1258`
  (escaped on output, still unslashed input). Sanitized-but-unslashed `$_GET`/`$_POST`/
  `$_COOKIE` reads at `:481`, `:486`, `:508`, `:517`, `:560`, `:809`, `:1028`.
- All pre-existing on `main`, but each is a `WordPress.Security.ValidatedSanitizedInput` /
  nonce error in Plugin Check and a standard first-submission bounce reason.
- **Fix**: wrap every read in `sanitize_text_field( wp_unslash( … ) )` (or
  `esc_url_raw( wp_unslash( … ) )` for URIs).

## SHOULD-FIX (reviewer nitpicks / quality)

1. **Version constant drift** — header `Version: 1.0.0` (`:6`) and `Stable tag: 1.0.0` match,
   but `define('WC_GEO_REDIRECT_VERSION', '1.0.1')` (`:25`) disagrees and is the asset
   cache-buster (`:757`, `:765`). Pre-existing. Set the constant to `'1.0.0'`.
2. **Missing `Requires Plugins: woocommerce` header** (php header block `:1-19`) — the modern
   dependency mechanism (WP 6.5+) for a plugin that hard-depends on WooCommerce.
3. **Footer switcher renders unconditionally** — hooked at `:117` with no
   `wc_geo_redirect_enabled` or configured-domains check in `render_store_switcher()`
   (`:831-843`): a fresh activation injects a visible switcher bar pointing at the placeholder
   `yourstore.ca`/`.com` defaults on every front-end page, even with the plugin "disabled" in
   settings. Gate it on the enabled option and non-default domains.
4. **`test_popup` is open to any visitor** — `:559` accepts `$_POST['test_popup']` ungated
   (unlike `test_country`, which is `WP_DEBUG`-gated at `:480-486`) and `:662-668` returns a
   debug array (configured domains, detection internals). Low sensitivity, but gate it behind
   `WP_DEBUG`.
5. **Debug output in shipping code** — 7 `error_log()` sites (`:305-311,321,328,348,389`;
   WP_DEBUG-guarded but Plugin Check flags them) and ~20 `console.*` calls in
   `assets/js/geo-popup.js`, several unconditional — `geo-popup.js:82` dumps the whole
   localized config object to every visitor's console. Gate on `debug_mode`/remove.
6. **Untranslatable hardcoded strings in the popup JS** — `geo-popup.js:58-59` (benefit lists),
   `:92` `'Visit '`, `:94` `aria-label="Close"`, `:104` `'Stay Here'`. Pass them through the
   existing `wp_localize_script` array (`:786-795`).
7. **Popup builds HTML by string concatenation from server data** — `geo-popup.js:97`
   (`response.message`) and `:92,101` (`storeName`). Not currently exploitable (message is
   saved via `sanitize_textarea_field`), but one sanitize-callback change away from stored XSS.
   Use `.text()`/`textContent`.
8. **`Domain Path: /languages` but no `languages/` directory** (`:14`) — drop the header or
   ship a `.pot`.
9. **Screenshots/banner/icon assets don't exist anywhere** — `readme.txt:93-97` declares 3
   screenshots; no image files exist in the repo. wp.org banners (1544x500), icons (256x256),
   and `screenshot-N.png` live in the SVN `/assets` directory (separate from the plugin zip) —
   they still have to be **created** before/at submission or the listing shows placeholders and
   an empty Screenshots section. The repo's `assets/` directory correctly contains only frontend
   `css/geo-popup.css` and `js/geo-popup.js` and belongs in the zip.
10. **Country transient keyed on spoofable client IP** — `:490-491` keys
    `wc_geo_country_<md5(ip)>` on `get_client_ip()`, which trusts `X-Forwarded-For`/
    `Client-IP`, and detection trusts generic `X-Country-Code`/`X-Geo-Country` headers
    (`:502-503`). An attacker can poison another visitor's cached country (impact: wrong-store
    suggestion only). Also: a `set_transient` per unique IP per hour = unbounded `wp_options`
    growth on busy stores. Honor CDN headers only when that CDN is configured; key on
    `REMOTE_ADDR`.
11. **`CLAUDE.md` would ship in the zip** and documents three extension filters that don't
    exist in the code. Exclude it from the distribution zip (and fix its filter docs).
12. **Inline `<script>` echoed in `wp_footer`** (`:863-884`) — escaping is correct, but wp.org
    prefers `wp_add_inline_script()` on the enqueued handle.

## Info

- `Contributors: maikunari` is format-valid; confirm it is the actual wordpress.org username of
  the submitting account.
- Readme carries `WC requires at least`/`WC tested up to` headers (`readme.txt:10-11`) that
  wp.org ignores (WooCommerce reads them from the php header, which has them) — harmless noise.
- `@package WooCommerceGeoRedirect` remains in docblocks (php `:18`, css `:4`, js `:4`) —
  internal, not a trademark issue, cosmetic only.
- Tag choice: `canada`/`regional` are weak search terms; `woocommerce` IS allowed as a tag
  (only the name/slug prefix is restricted) — consider swapping.
- Footer switcher region sniff is substring-based (`strpos($current_host, '.ca')`) — a host
  like `shop.canada.com` misdetects as Canadian. Edge case; fine for the two-store use case.
