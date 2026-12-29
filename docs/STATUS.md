# Status

Musterpraxis is the demo of a website with an editor. The practice, its people, prices and texts are invented. This repository is public: no client names, no private addresses, no passwords.

## Addresses
| What | Where |
|---|---|
| Demo | https://demo.manuellunz.com/ |
| Editor | https://demo.manuellunz.com/admin/ |
| Publishing runs | https://github.com/ManuelsAIStore/editor-demo/actions |

## How it works
- The content lives in `content/*.json`, the pictures in `src/assets/photos/`. The editor (Sveltia CMS 5.19.0) changes both; every save is a commit to `main`.
- `.github/workflows/publish.yml` checks, builds and publishes after every push. If a check fails, the site that is online stays.
- The limits stand in `src/lib/limits.ts`, the build checks them (`src/lib/schema.ts`), the editor shows them (`public/admin/config.yml`). `npm test` fails if the two differ.
- The first and last day of the notice bar are checked in the visitor's browser with the date in Germany (`public/notice.js`), so it comes and goes without a new publish.
- 35 German lines (demo practice, editor hints and messages, footer, 404 page, click plan) were reworded on 30 December 2026. The start state in `scripts/demo-start/` has the same texts, so a reset keeps them.
- The demo is hidden from search engines (noindex on every page and on the editor).
- The address is a CNAME `demo` to `manuelsaistore.github.io` (DNS only) at Cloudflare and the custom domain in the Pages settings of this repository. If the demo is ever taken down, delete the DNS entry first, so nobody else can use the name.
- For another server, build with its address: `SITE_URL=https://demo.example.de/ npm run build`.

## Reset
- In the browser: Actions, "Website veröffentlichen", "Run workflow", tick the reset box.
- On the computer: `npm run reset-demo`.
- The start state is in `scripts/demo-start/`. Reload an open editor after a reset.

## Commands
- `npm run build`, `npm test`, `npm run types`
- `node scripts/serve.mjs dist 4330` shows the built site at http://localhost:4330/
- `node scripts/variant.mjs longest` (also shortest, one, ten, none, notice), then `node scripts/check-layout.mjs longest ...`: extreme content at 390, 768 and 1440 px in Chromium and WebKit
- `node scripts/check-editor.mjs`: wrong entries and a 5 MB photo in the real editor, on a copy in the test browser. Also that the note after a save shows only when something was saved
- `node scripts/check-page.mjs [address]`: accessibility, menu, mouse and finger, requests to other servers
- `node scripts/check-notice.mjs`: the notice bar around midnight
- `node scripts/lighthouse.mjs <address> <phone|computer>`: median of 3
- `node scripts/measure-save.mjs`: time from save to page, a refused save, the reset

## Licences
| Package | Version | Licence | Use |
|---|---|---|---|
| Astro | 7.5.3 | MIT | builds the site |
| sharp | 0.35.6 | Apache 2.0 (its libvips: LGPL 3.0) | makes the picture sizes, not part of the site |
| Zod | 4 | MIT | checks the content |
| Sveltia CMS | 5.19.0 | MIT | the editor, loaded from unpkg.com on `/admin/` only |
| Figtree | | SIL OFL 1.1, text in `src/assets/fonts/OFL.txt` | font, on our own address |
| Playwright, TypeScript | | Apache 2.0 | tests only |
| axe-core/playwright | | MPL 2.0 | tests only |
| @astrojs/check | | MIT | tests only |
| yaml | | ISC | tests only |

### Pictures
All eight are CC0 1.0 (free to use, no credit needed). No people in them.

| File | Source |
|---|---|
| see-mit-bergen | Wikimedia Commons, "Austrian mountains over a lake (Unsplash)" |
| wartezimmer | Kristin Hardwick, stocksnap.io/photo/interior-design-HIH67XC5G0 |
| besprechungsraum | Breather, stocksnap.io/photo/approvedinterior-design-XNKIHJBIQD |
| pflanze-auf-dem-tisch | Kristin Hardwick, stocksnap.io/photo/house-plant-MUNCW5ZFUZ |
| gruenlilie-am-fenster | Kristin Hardwick, stocksnap.io/photo/potted-plant-03RGWASUK1 |
| wasserpflanzen-am-ufer | Matt Moloney, stocksnap.io/photo/pond-reeds-FVI3AHTCKF |
| graeser-am-ufer | rawpixel.com/image/3283503 |
| stuhl-mit-pflanze | rawpixel.com/image/5965002 |

The seven besides the lake are at most 1024 px wide. That is enough for their places, not for the large picture at the top.

## Sign-in
- The editor signs in through a Worker (Sveltia CMS Additions 1.5.1). The demo is a site of its own there, with the ID `editor-demo`: own admin, own users, own GitHub App that may only reach this repository.
- The admin secret and all passwords are in a password manager, never in this repository.
- Sites are added to and deleted from the Worker on a small page of its own, which only needs the admin secret. It is linked nowhere, so its address is not written here either. Tested on 28 December 2026 with a test site, added and deleted again. It replaces the button "Andere Websites verwalten" of the first editor demo, which was removed on 29 December 2026.
- Leave the email of every user empty: name and email of a save are public here.
- Real saves in the signed-in editor on 28 December 2026 (German time): the first as `demo-admin` at 21:03, visible after 59 seconds (measured on the page). The second as `demo-redaktion` (shown as Praxis-Team) at 21:07, online after about 65 seconds (worked out from GitHub's publishing times). The note about the 2 minutes appeared.
- The ruleset "main schützen" blocks force pushes and the deletion of `main`, for everyone and without exceptions. Normal saves and the reset still work, because they only add commits. Active since 28 December 2026, 21:05 German time, so before the second save.

## Upload to a German server (switched off)
The code stays for a client site at ALL-INKL. The demo itself is only on GitHub Pages. The test account ended on 28 December 2026.

- The job `hosting` in the workflow uploads the same site by FTPS. It only runs while the variable `HOSTING` is `on`; it is `off`.
- It needs the secrets `FTP_HOST`, `FTP_USER`, `FTP_PASSWORD` and, for the form test, `TEST_MAILBOX`.
- For a real domain, change `SITE_URL` in the job `hosting` to that address. It is written for `https://<FTP_HOST>/editor-demo/`.
- `scripts/upload.sh` sends new pictures first, then the pages, and deletes old files last. It compares every file size and never touches a folder that holds something else.
- `node scripts/check-hosting.mjs <address>` checks certificate, HTTP/2, compression, cache rules and the 404 page.

### Tested on 28 December 2026 with the plan PrivatPlus
| Point | Result |
|---|---|
| An extra FTP user for one folder can upload | Passed, the whole site arrived, all sizes compared |
| The connection is encrypted | Passed, TLS 1.3 with a valid certificate |
| This user stays in its folder | Passed, it sees only the website, and none of the mail and system folders tried |
| The technical address (`w0....kasserver.com/<folder>/`) shows the files | Failed, still 404 after 30 minutes. A real domain is needed |

### Still untested: do this on the client's own account before launch
1. **The host shows the pages** at the real domain: HTTPS with the certificate of the plan, HTTP/2, compression, cache rules, own 404 page. `node scripts/check-hosting.mjs <address>`
2. **Save times:** three saves, from saving to visible, and one refused save. `node scripts/measure-save.mjs <address>` (written for this repository; change `REPO` and the texts it looks for)
3. **Broken-off upload:** run the workflow with the check `abbruch`. The pages online must be the same before and after, and the next save must repair everything. It worked against a trial server.
4. **Contact form:** run the workflow with the check `formular`, send one message, look in the mailbox and in spam. The sender must be an address of the domain. The next normal upload takes the form offline. So far tested on this computer only, without sending.
5. **DNS:** the TXT records for mail (SPF, DKIM, DMARC) can be edited.

## Open
- The tests of the German hosting listed above, on the client's own account
