# Veena Flexible Pack website

B2B website for Veena Flexible Pack (Veena Group): rotogravure printing and flexible packaging.

```
client/   React + Vite + TypeScript: public site, and the admin panel at /admin
server/   Node + Express: enquiry API, email, admin API, and the built site in production
shared/   Enquiry rules, the site's starting content and page SEO, used by both, so the form and the API check the same things
deploy/   Caddy and systemd files for the live server (Dockerfile and docker-compose.yml are at the top level)
```

## Run the site locally

Needs Node 22.18 or newer (the server runs its TypeScript directly, without a build step). Use two terminals.

```powershell
cd client
npm install
npm run dev        # http://localhost:5180, sends /api to the server
npm run build      # type-check, then build the site (client/dist) and the page renderer (client/dist-ssr)
```

```powershell
cd server
npm install
copy .env.example .env
npm run dev        # http://localhost:5181, restarts on changes
npm run typecheck
```

In development, emails are not sent. Each one is written to `server/data/outbox` as an `.eml` file you can open in any mail program. Set `SALES_EMAIL` in `.env` to any address to see the sales copy.

For the admin panel, set `DEV_ADMIN_EMAIL` and `DEV_ADMIN_PASSWORD` in `server/.env`: that account is created when the server starts with no users. Then open http://localhost:5180/admin.

## Quotation enquiries

`POST /api/enquiries` (multipart form, optional `artwork` file). For each accepted enquiry the server:

1. Saves it in SQLite (`DATA_DIR/veena.db`) with a reference such as `VFP-20261203-7H8B`.
2. Saves the attachment, if any, in `DATA_DIR/enquiry-files` under a generated name. The files are never served publicly.
3. Replies to the visitor with the reference, then emails the sales team: all details, the attachment, and Reply-To set to the customer. The result (`sent`, `failed` with the reason, or `skipped` when `SALES_EMAIL` is empty) is recorded against the enquiry for the admin panel.
4. Sends the visitor an acknowledgement (`SEND_ACKNOWLEDGEMENT`). It repeats only fields chosen from fixed lists, never anything the visitor typed, so the form cannot be used to send someone else's text to an inbox.

Protections:

- The same validation as the form (`shared/enquiry.ts`), including the minimum order band.
- Attachments: PDF, AI, EPS, JPG or PNG up to 10 MB, checked by their contents, not just the file name.
- Spam: a hidden honeypot field and a minimum time to fill the form. Suspected bots get an ordinary-looking reply and nothing is stored or sent.
- Limits: 5 accepted enquiries per visitor per hour and 200 site-wide per day (adjustable). Visitor IPs are stored only as a keyed hash.
- In production: enquiries from any other origin are refused, and pages are served with a Content Security Policy and HSTS.

## Admin panel

`/admin`, for the company's own staff. It is a separate download, so visitors to the public site never load it, and it is hidden from search engines.

- **Enquiries:** every quotation request, newest first, filtered by status (New, Contacted, Quoted, Won, Lost, Spam) or searched by company, name, email or reference. Each enquiry shows the full requirement, the artwork download, whether the sales email went out (with a resend button if it failed), internal notes, and a history of who changed what. "Download spreadsheet" exports the current view as CSV for Excel. Marking an enquiry Spam hides it from All; deleting it also deletes its attachment.
- **Website content:** company details (name, MOQ, contact, map, supply countries), products, industries, Insights articles and the process. Changes stay as a draft until saved; leaving with unsaved changes asks first. If two people edit the same section, the second save is refused rather than overwriting the first. Saved changes show on the site from the next page load.
- **Users and your account:** any signed-in user can add a colleague, reset someone's password or remove them. New and reset accounts get a temporary password that must be changed at first sign-in.

What is fixed in code, on purpose: the seven product formats (each has its own drawing), the eight process stages (the diagram draws eight), and the quotation form's lists (`shared/enquiry.ts`), because the API validates against them.

### Where content lives

On first start the server copies the starting content from `shared/` into the database. From then on the database is the source: editing the files in `shared/` does not change a running site. The server places the content in each page it sends, so the site never waits on a second request for it; in development, Vite fetches it from the API server.

### Accounts

- Production has no default account. Create the first one on the server:

  ```powershell
  cd server
  npm run admin -- create sales@example.com "Sales team"
  ```

  It asks for a temporary password at a hidden prompt (where there is no terminal, such as a deploy script, it reads `ADMIN_PASSWORD` instead). `npm run admin -- reset-password <email>` recovers a locked-out account, and `npm run admin -- list` shows who has access.
- Passwords: at least 12 characters, stored as scrypt hashes.
- Sessions last 7 days, renewed while in use. The cookie is HttpOnly and SameSite=Strict, and only sent to `/api/admin`. Changing a password signs out every other device; resetting or removing a user signs them out everywhere.
- Sign-in locks for 15 minutes after 5 failed attempts on one account or 10 from one address.

## Production

```powershell
cd client
npm run build
```

```powershell
cd server
npm start          # with NODE_ENV=production in .env
```

The server then serves the built site and the API from one port. The server will not start in production until `ORIGIN`, `IP_HASH_SECRET`, `MAIL_TRANSPORT=smtp` and `SMTP_HOST` are set (see `server/.env.example`). Behind nginx or Caddy, set `TRUST_PROXY=1` so the rate limit sees real visitor addresses. `DATA_DIR` holds every enquiry and attachment, the website content as edited in the admin panel, and the admin accounts (see Backups).

### How pages are served

The server renders each public page to finished HTML before sending it, so the text, headings and links are there for search engines and link previews, and the page shows before any script has run. The browser then takes over, and moving between pages works without reloading.

- The build makes two things, and the server needs both: the site in `client/dist`, and the page renderer in `client/dist-ssr` (a single file).
- Pages are rendered with the content from the database, so admin edits are in the HTML. Rendered pages are kept in memory and redone after the next content save.
- If rendering a page fails, the server logs the error and sends the plain page, which the browser builds itself. A rendering bug never takes the site down.
- `/admin` is not rendered on the server. It gets the plain page, hidden from search engines.
- Each page downloads only its own code. React, Motion and GSAP are separate files the browser keeps between pages, and visitors never download the admin panel.
- To try server rendering locally, run `npm run build` in `client/`, then open http://localhost:5181 (the API server picks up each new build). The Vite server on 5180 builds pages in the browser only.

### Search engines

- Every page's title, description, canonical address, link-preview tags (Open Graph and Twitter) and structured data (organisation, breadcrumbs, articles) come from `shared/seo.ts`. Product and article pages take theirs from the content, so a product added in the admin panel gets its own.
- The link-preview picture is `client/public/media/share.jpg` (1200 × 630).
- `/sitemap.xml` lists every page, product and article from the current content; `/robots.txt` points to it. Both use `ORIGIN` for the domain.
- Unknown addresses get a real 404. Addresses with capitals or a trailing slash redirect (301) to the plain form.
- On a staging copy, set `NOINDEX=true`: every response then tells search engines not to index it, and robots.txt disallows everything.

### Images and compression

Photos are served as AVIF, with WebP and JPEG fallbacks, at three widths each, and the browser picks the smallest that stays sharp. After adding or replacing a photo, remake them (needs Python 3 and Pillow 11.2 or newer):

```powershell
cd client
pip install pillow
python scripts/optimise_images.py
```

A new photo must be added to the list at the top of the script and to `PHOTOS` in `client/src/components/ui/Photo.tsx`. The script also makes the header logo, the home-screen icon, and `share.jpg` from `scripts/share-image.html` (it uses Edge or Chrome to draw it).

`client/unused-photos/` holds stock photos from the earlier build that the site does not use. They are kept for reference only; files there are never published.

The build saves Brotli and gzip copies of scripts and styles, and the server sends them to browsers that accept them; rendered pages are compressed as they are sent. Files in `/assets/` have a fingerprint in their names, so browsers keep them for a year and a new build changes the names.

### Deployment

Both options put [Caddy](https://caddyserver.com) in front of Node. Caddy gets and renews the HTTPS certificate itself. Any small Linux server works. Point the domain's DNS (A, and AAAA if the server has IPv6) at the server first, or Caddy cannot get the certificate.

**With Docker (recommended).** On the server, from the project folder:

```sh
cp server/.env.example server/.env     # fill in the production values (see the launch checklist)
echo "SITE_DOMAIN=www.example.com" > .env
docker compose up -d --build
docker compose exec app npm run admin -- create sales@example.com "Sales team"
```

- The database, attachments and backups are in the `site-data` volume. Never run `docker compose down -v`: it deletes that volume.
- To update: copy in the new code, then `docker compose up -d --build`.
- Logs: `docker compose logs -f app`.
- To send the bare domain to `www` (or the other way), uncomment the redirect in `deploy/Caddyfile`.

**Without Docker.** Install Node 24 (22.18 or newer works) and Caddy, then, with the project at `/srv/veena-site`:

```sh
sudo useradd --system --home /srv/veena-site veena
cd /srv/veena-site/client && npm ci && npm run build
cd /srv/veena-site/server && npm ci --omit=dev
cp .env.example .env                   # fill in; also NODE_ENV=production and TRUST_PROXY=1
sudo chown root:veena .env && sudo chmod 640 .env
sudo mkdir -p data && sudo chown -R veena: data
sudo cp ../deploy/veena-site.service /etc/systemd/system/
sudo systemctl enable --now veena-site
sudo -u veena node --env-file=.env src/cli.ts create sales@example.com "Sales team"
```

For Caddy, copy `deploy/Caddyfile` to `/etc/caddy/Caddyfile`, replace `{$SITE_DOMAIN}` with the domain and `{$UPSTREAM:app:8080}` with `localhost:5181` (the `PORT` in `.env`), and run `sudo systemctl reload caddy`. Logs: `journalctl -u veena-site -f`.

### Backups

In production the server backs itself up about once a day, while it keeps running:

- a snapshot of the database in `DATA_DIR/backups/database/` (the latest 14 are kept, `BACKUP_KEEP`);
- a copy of the attachments in `DATA_DIR/backups/enquiry-files/`. A deleted enquiry's attachment is removed from it once no kept snapshot includes that enquiry (after 14 more backups by default), so any kept snapshot can be restored with its files.

Take one at any time with `npm run backup` in `server/` (Docker: `docker compose exec app npm run backup`). `BACKUPS`, `BACKUP_DIR` and `BACKUP_KEEP` are in `server/.env.example`.

These backups are on the same disk as the site. They cover mistakes (a deleted enquiry, a bad content edit) but not losing the server, so also copy the backups folder somewhere else every day: the hosting provider's snapshots, or `rclone` to cloud storage.

To restore:

1. Stop the site: `docker compose stop app`, or `sudo systemctl stop veena-site`.
2. Copy the chosen snapshot over `DATA_DIR/veena.db`, and delete `veena.db-wal` and `veena.db-shm` next to it if they exist.
3. Copy `backups/enquiry-files` back into `DATA_DIR/enquiry-files`.
4. Start the site again.

With Docker, do steps 2 and 3 in a one-off container (replace the snapshot name):

```sh
docker compose run --rm --no-deps app sh -c 'cp /data/backups/database/veena-2026-12-03-10-00.db /data/veena.db && rm -f /data/veena.db-wal /data/veena.db-shm && cp -r /data/backups/enquiry-files/. /data/enquiry-files/'
```

### Launch checklist

From the client:

- [ ] The answers under "Content still needed from the client", above all the minimum order and the quantity bands: the placeholder band blocks the quotation form.
- [ ] Sales email address(es) for new enquiries.
- [ ] An SMTP account to send from (Google Workspace, Zoho, or a transactional service such as Brevo or Postmark), and access to the domain's DNS.
- [ ] The domain to use, and whether the address is `www.` or the bare domain.

On the server:

- [ ] DNS points at the server, and the other form of the domain redirects to the main one.
- [ ] `server/.env`: `NODE_ENV=production`, `ORIGIN` exactly as visitors type it (`https://www.…`), `TRUST_PROXY=1`, and `IP_HASH_SECRET` set to a long random value (for example the output of `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`).
- [ ] Email: `MAIL_TRANSPORT=smtp`, the SMTP details, `MAIL_FROM` on the client's own domain, and `SALES_EMAIL`. Add SPF and DKIM records (and ideally DMARC) for that domain.
- [ ] `NOINDEX` is `false`, and `/robots.txt` does not say `Disallow: /`.
- [ ] First admin account created; the client signs in and changes the temporary password.
- [ ] Off-server backup copy running, and one restore tried.

After launch:

- [ ] Send a test enquiry with an attachment. Check the sales email arrives in the inbox (not spam) with the file, and the acknowledgement reaches the visitor.
- [ ] Paste the address into WhatsApp or LinkedIn and check the preview.
- [ ] Add the site to Google Search Console and submit `https://<domain>/sitemap.xml`.
- [ ] If the old site was live, redirect its addresses that changed (a `redir` line each in the Caddyfile), so existing search results don't lead to 404s.

## Design system

Tokens live in `client/src/styles/index.css` (`@theme`).

| Token | Use |
| --- | --- |
| `ink` #0E1433 | Press navy, dark surfaces and text |
| `indigo` #2E3192 | Exact Veena Group logo blue |
| `signal` #E31E26 | Logo red, the single accent (buttons, active states) |
| `film` #EEF0F3 | Cool substrate white, page background |
| `steel` #586074 | Secondary text |
| `plate-c/m/y` | Process colours, reserved for the registration signature |

- **Display type:** Bodoni Moda, a Didone with roots in copperplate engraving (the same lineage as gravure).
- **Body type:** Archivo. Labels use its 125% width (`label` utility).
- **Signature:** `RegisteredHeading`. The hero headline arrives as cyan, magenta and yellow plates that slide into register before the navy key plate lands, the way a gravure press prints. Use it once per page at most; the home hero is its intended home.
- **Control strip:** the bar at the top of every page, styled like the colour bar on a print web. It carries the B2B / bulk-only message.
- **Motion:** Lenis smooth scrolling on GSAP's ticker, GSAP for scroll scenes, Motion for page transitions and menus. Everything respects `prefers-reduced-motion`.

## Content still needed from the client

Most of these can be filled in from the admin panel once the client answers; the quantity bands and customer types are in code (`shared/enquiry.ts`).

- Minimum order quantity (Company details). The site says "Minimum order quantities apply" until it is set.
- Brand name to publish: Veena Flexible Pack or Veena Gravures.
- Address, phone and email.
- Confirmation of shopping-bag sub-types (non-woven, BOPP-laminated non-woven, D-cut, loop handle, box).
- Whether lamination, slitting and pouch making are done in-house (needed for the process section).
- Whether cylinders are kept for repeat orders (claimed generally in the home page "Why gravure" section).
- The customer types listed under "Who we supply" on the home page.
- The quantity bands on the quotation form (`quantityBands`). "Below 10,000 pieces" is a placeholder minimum that blocks the form.
- Supply destinations on the About page (carried over from the earlier build).
- Year established, location and certifications for the About page facts (shown as dashed "awaiting details" boxes in development only).
- Approval of the four Insights articles (sample content from the earlier build).
- Real factory, press and product photography. Current images are licensed stock and are tagged "Illustrative image".
- Sales email address(es) for new enquiries, and the SMTP account to send from (see the launch checklist).
