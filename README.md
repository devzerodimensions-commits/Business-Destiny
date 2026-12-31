# Business Destiny

Homepage for Tejas Parikh, Industrial & Business Astrology Consultant. Built with React, CSS and a JavaScript backend. Includes a Node.js + SQLite deployment and a Sites-hosted deployment using Cloudflare Workers, D1 and R2.

## Run the Node.js website

Requires Node.js 24 or newer.

```sh
npm install
npm run setup:admin
npm run dev:node
```

Open http://127.0.0.1:3000. Admin: http://127.0.0.1:3000/admin.

The initial account details are in the private `.credentials.txt` file. Change your password in **Account settings**. Passwords are hashed; session cookies are HttpOnly, SameSite=Strict, and Secure on HTTPS. The environment files and credentials are excluded from Git.

For a production Node build:

```sh
npm run build:node
npm run start:node
```

The Node server binds to 127.0.0.1. Use an HTTPS reverse proxy for public hosting, and preserve the original request origin. Keep `.env` private. The Node app uses `data/business-destiny.sqlite` and `data/media/`; back up the data directory while the app is stopped. Hosted Sites and the Node app have separate databases: content changes are not synchronized between them.

## Update the homepage

1. Sign in at `/admin`.
2. Choose **Brand, colours & settings**, or a homepage section.
3. Edit text, images, service cards, prices, FAQs, navigation and form labels. Upload PNG/JPEG/WebP images up to 5 MB.
4. Use arrows to move sections and items. Turn **Visible** off to hide a section. The hero and contact section remain required so the main navigation and enquiry buttons work.
5. Use **Add custom section** for another content block. Hide a custom block to remove it from the live page.
6. **Save draft**, then **Preview saved draft**. **Publish changes** updates the live homepage.

Theme settings include background, accent and highlight colours, ready-made palettes, corner roundness and standard/compact section spacing. This is a focused homepage CMS, not a full WordPress installation or an unrestricted visual page builder.

Consultation enquiries appear under **Consultation enquiries**. No email notification or confirmed calendar booking is configured. Add the real email, telephone and WhatsApp number under Contact settings to display those contact options.

## Content and assets

The supplied Business_Destiny_HD_Logo.pdf is the current brand reference; its embedded HD logo is preserved in public/media/business-destiny-hd.png.

Content is adapted from the supplied Industrial Astrology PDF. The latest logo update sets the local site palette to navy, gold and white. The homepage structure and indicative package starting points were informed by https://sohinisastri.com and https://vaselvedic.com. Competitor credentials, testimonials and claims were not copied. Consultation cards show no prices. To show one again, fill in **Price** for that item in the Consultation pricing section.

The hero shows a **Round Gochar**: a zodiac wheel with all nine grahas at their current sidereal degrees. Visitors can tap a planet or pause the rotation, and it starts paused for people who prefer reduced motion. The earlier palm and 3D visuals remain available under **Website design → Visual style**.

The palette is ink navy (`#0b2341`), antique gold (`#c39a4f`, `#e6ca8c`) and warm ivory (`#faf7f0`), taken from the logo and the zodiac artwork.

## Instant Results: packages, prices and orders

- `/packages`, called **Instant Results** on the website, shows every service on one page, built from the `catalogue` in the website content. Edit names, prices, features, order and visibility under **Instant Results & prices** in the admin. The homepage overview and order forms follow the same list.
- An item with a fixed price is paid online. With price 0, or when **Enquiry form first** is chosen, clients send an enquiry instead. Price 0 shows the premium range for premium tools and "On request" elsewhere.
- The admin lists every package by section, with its price and whether it is paid online.
- `/order/<id>` collects the client's details and saves them through `POST /api/orders`. The server takes the name and price from the published list, never from the browser.
- Requests appear under **Orders** in the admin with a status and a private note. They share the `enquiries` table (`kind: "order"`), so no database migration is needed.
- The rules are in `lib/catalogue.mjs`.

## Terms, privacy and refund pages

`/pages/terms-and-conditions`, `/pages/privacy-policy` and `/pages/refund-policy` are ordinary pages in the admin (**Pages**). In their text, a line starting with `- ` is a list item, `**words**` are bold and `[words](/path)` is a link. The contact box at the end uses **Contact settings**, so a new email or address appears on all of them. Published ones are linked in the footer and beside the consent box on order forms.

## Online payment (Razorpay)

Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in the server's environment. Never commit them: this repository is public. Without them the order pages only send requests.

- **Test keys** (`rzp_test_`): only someone signed in to `/admin` sees the payment step, so visitors cannot make a test payment by mistake. **Live keys** (`rzp_live_`) turn it on for everyone.
- Packages with a fixed price are paid online. Starting prices ("₹1,499+") and "On request" stay requests.
- `POST /api/orders` saves the order and registers the amount with Razorpay. The browser opens Razorpay Checkout, then `POST /api/orders/payment` checks the signature, asks Razorpay for the payment, captures it if needed and marks the order **Paid**.
- If a client closes the page too early, use **Check payment** on that order in the admin. Refunds are made in the Razorpay Dashboard.
- The code is in `server/razorpay.mjs` and `app/razorpay.ts`.

## Transit, Horoscope and calculators

- `/transit` and `/transit/<planet>`: live positions, the year's sign changes and retrogrades, and effects for each Moon sign.
- `/horoscope`: daily, weekly, monthly, yearly, half-yearly, love, Sun sign, Lal Kitab, career, finance, health, education, numerology, tarot and Chinese. The wording is in `lib/horoscope-texts.mjs` and the rules in `lib/horoscope.mjs`. The sign pictures in `public/media/zodiac` are cut from `service-astrology.png`.
- `/calculators/<name>`: 31 calculators, listed on `/calculators`, that run in the visitor's browser. Birth details are not sent to the server or saved. The explanations are in `lib/calculator-texts.mjs` and the pictures in `public/media/calc`.
- `/pages/about-us` (also `/about-us`): a normal page in the admin with its own design in `app/about-page.tsx`. Edit the text and photos of its sections there. The discipline cards and consultation steps come from the homepage sections.

Dates and positions are calculated with `@grahan/core` and `@grahan/vedic` (Lahiri ayanamsa), so they stay current without editing. Wording lives in `lib/transit-texts.mjs`, `lib/numerology.mjs`, `lib/birth-data.mjs` and `lib/yearly-traditions.mjs`. Menu names live in `lib/site-menus.mjs`. The method was informed by the menus on astroarunpandit.org; no text was copied.

The three menus are ordinary **Header menu** items, so they can be renamed, reordered or removed in the admin.

## Languages: English, Gujarati and Hindi

English is the site's own language. The language dropdown at the right end of the menu bar
(next to the ☰ button on phones; `app/language-switcher.tsx`) remembers the choice in the `googtrans` cookie and reloads the page.
Gujarati and Hindi are machine translated by Google Translate in the visitor's browser, so every
page, calculator result and admin edit is covered without extra typing. Google's script is loaded
only after a visitor picks Gujarati or Hindi.

Google gets some astrology words wrong (for example Cancer as the disease, Transit as transport).
`lib/translation-glossary.mjs` holds our own Gujarati and Hindi for those words: `glossary` for
a label that is exactly the English word, `fixes` for wrong words inside Google's sentences.
Add to it when a word reads wrongly. Text that must stay in English gets `translate="no"`.

## WhatsApp button

A round WhatsApp button floats at the bottom-right of every public page
(`app/whatsapp-button.tsx`). It appears once a number is saved in the admin under
Contact → WhatsApp, with the country code (for example +91 …). It opens a chat with a short
greeting already typed.

## Panchang and Muhurat

`/panchang-janmakshar` has three tabs. **Panchang** shows the day in plain words: good times to
start work, times to avoid, the five limbs with what they mean, Choghadiya, Hora, Udaya Lagna,
Sun and Moon details, the Hindu calendar and a personal Chandrabalam/Tarabalam check. **Muhurat**
(`#muhurat`) lists the dates and times in a month for a business opening, property or vehicle
purchase or griha pravesh. **Janmakshar** creates a birth chart.

The calculations are in `lib/panchang-details.mjs` and run in the browser. The test
`server/panchang-details.test.mjs` compares a week of timings for Ahmedabad with a published
Panchang; they agree within a minute.

## One-time upgrade of a saved website

`applyClientChanges` in `server/cms.mjs` brings an existing database up to this design the first time it loads: navy palette, Round Gochar, new menus, English labels and no prices. It sets `clientChangesRevision` to 2, after which the owner's own edits are kept. A site saved at revision 1 only gets the newer palette. `addCatalogue` adds the packages, one Instant Results menu link and the homepage overview once (`catalogueRevision`). `updateMenu` hid **Free Calculators** in the header and renamed the Packages link once (`menuRevision`).

To show or hide a header link, use its **Visible** box under **Header menu** in the admin. Hidden links only leave the header; their pages keep working.

## Verification

```sh
node --test server/*.test.mjs
npx tsc --noEmit
npm run build:node
npm run build
```

The shared API is tested for authentication, CSRF rejection, draft isolation, publishing, content validation, enquiry storage, image type validation, password rotation, session revocation and rate limits.

## Sites build

`npm run build` creates the hosted Worker build. The schema is defined in `db/schema.ts`; Drizzle migrations are stored in `drizzle`. Node applies these migrations on startup; Sites applies them at deployment. The generated runtime configuration uses `DB` and `MEDIA` bindings. Set `ADMIN_USERNAME`, `ADMIN_SALT`, and `ADMIN_PASSWORD_HASH` as private runtime secrets before deploying. The hosted site is private to its owner until access is explicitly changed.


The app lint overrides allow native links/images for the shared standalone React and hosted frontend, dynamic JSON types inside the schema-validated editor, and ARIA live-region status elements.

The latest logo and 3D chakra revision is available on localhost for review; the previously published private website has not been redeployed.

## Free GitHub + Render + Neon deployment

The default render.yaml now uses Render's Free web service, with no paid disk. Neon stores the database and small website image uploads. See [FREE_SETUP.md](FREE_SETUP.md) for the setup steps. Do not deploy until DATABASE_URL are configured; the server deliberately refuses an ephemeral-database fallback.

Local development continues to use SQLite and files in data/. Render uses Postgres in the private business_destiny schema, including small uploaded images. Database content, enquiries, sessions, and password hashes are not exposed via the browser. Only the Node backend holds the database connection.

Run node --test server/*.test.mjs to check both SQLite and PostgreSQL backends, publication transactions, private-schema permissions and the mocked Supabase Storage integration. A live Neon connection still needs verification after the owner's project is connected. Uploads count toward database storage limits; see the setup guide.

For an existing Render service, update/sync its Blueprint after pushing. Confirm that the plan is Free and there is no disk before deploying. Data already held in a previous local or paid deployment is not automatically migrated. The current default homepage is used on a new database.


## Pages, posts and media

The light admin panel includes Pages, Posts / Blog and Media modules. Pages support text, image-and-text, cards and call-to-action sections; sections can be hidden, reordered or removed. Each page has a unique `/pages/slug` URL and an Add to header menu action. Posts have `/blog/slug` URLs and the homepage displays the three newest published posts. Blog settings control the homepage heading and visibility.

Save draft before opening a page/post preview. Mark an entry for publication, then use Publish changes to update the public website. Entries left as drafts are filtered out of the public content API. Publication applies the whole website draft. Existing saved homepage data is extended with the new modules without replacing owner edits.

Media uploads can be saved in a reusable library; copy a library URL into an image field. Removing a library entry does not delete the underlying file or break existing uses. Footer columns, links and contact text are editable under Contact & footer. The three starter posts are editable under Posts / Blog.
