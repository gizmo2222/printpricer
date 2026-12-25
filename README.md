# Print Pricer

A browser app for pricing 3D prints.

Live at **[metacrystal.com/printpricer/](https://metacrystal.com/printpricer/)**.

No server, no install, no build step. ES modules served directly from `printpricer/`. Settings and saved quotes persist via `localStorage`, with optional cloud sync (Firebase) and group sharing.

---

## Project layout

```
printpricer/
├── index.html         — page structure
├── css/styles.css     — all styles
└── js/
    ├── main.js        — entry point + DOM glue
    ├── state.js       — constants, defaults, mutable state
    ├── storage.js     — localStorage + cloud-push wrappers
    ├── firebase.js    — auth, group ops, Firestore listeners
    ├── auth-ui.js     — sign-in modal, account pill
    ├── parser.js      — gcode + .3mf + geometry estimator
    ├── spools.js      — Spools layer, weighing, history of changes
    ├── printers.js    — Printers layer + active picker
    ├── filaments.js   — filament rows + undo
    ├── calc.js        — recalc + cost breakdown
    ├── archive.js     — history, CSV export, clone, print
    ├── activity.js    — group activity feed
    ├── ui.js          — toast, picker overlay, tabs
    └── utils.js       — pure helpers (csv, format, etc.)
```

---

## What it does

Takes the inputs that determine the real cost of a 3D print and gives you a quote you can charge:

- **Filament** — one or more rows (type, grams, $/kg). Multi-color / multi-material prints get a row each.
- **Print time** — hours and minutes.
- **Electricity** — printer wattage × time × your $/kWh rate.
- **Machine time** — the printer's hourly rate × print time.
- **Labour** — minutes of hands-on work × your labour rate.
- **Packaging and bill of materials** — packaging cost plus Σ (qty × unit cost) for hardware, inserts and the like. A license fee for the design goes here too; for a monthly license, type the monthly fee divided by the pieces you expect to sell in a month.
- **Failure markup** — % of the subtotal added to cover failed prints.
- **Markup on cost** — % added on top of subtotal plus failure. It is not the share of the price: 30% on cost is 23% of the price, before fees. The sheet shows the profit in money and as a share of the price, and what a typed target price would earn.
- **Shipping** — added to the price after the markup.
- **Marketplace fees** — listing fee for every unit + transaction % + payment % + flat payment fee, taken off the price to show what you net. The presets are US rates, checked in December 2026 (eBay without a store: 13.6% + $0.40, or $0.30 on an order of $10 or less). For another country, type its rates under Custom.
- **Quantity** — units in the order. Filament, electricity, machine time, packaging and hardware count per unit; labour and shipping are setup costs counted once. The breakdown shows the per-unit price, and saved quotes carry a 1 / 5 / 10 / 25 price-break table. The printed estimate, spec sheet, quote, product card, product catalog, archive list and product CSV name the quantity. Where they show print time and filament, it is for the whole order.

The full formula is on the **05 Defaults** tab and in the help (?) panel.

Everything updates live as you type. Decimals take a point (1.5). If you type a comma and your browser does not accept it, a note at the field says so; the number itself is never changed for you.

---

## Auto-fill from a project file

Drop a `.gcode`, `.gco`, `.bgcode`, `.3mf`, or `.stl` file onto the upload zone, or click the zone to choose one, and it pulls out the print time and per-filament weights so you don't have to type them. From the keyboard, Tab to the zone and press Enter or Space.

| Slicer | Format | Notes |
|---|---|---|
| PrusaSlicer / OrcaSlicer / SuperSlicer | `.gcode` | Reads `; estimated printing time` and `; filament used [g]` |
| PrusaSlicer | `.bgcode`, `.bgc` (binary) | Reads the same time, grams and materials from the file's printer block, which PrusaSlicer 2.9 writes uncompressed. Compressed blocks are skipped. A file that gives no figures is refused with the way round: **File > Convert > Convert binary G-code to ASCII** in PrusaSlicer |
| Bambu Studio / QIDI Studio | `.gcode` (raw) | Reads `; total estimated time:` and `; total filament weight [g] :`, with the material from `; filament_type`. A Bambu Studio file for one of its own printers often holds no weight; the toast then asks for the grams and the last file's filament rows are cleared |
| Bambu Studio / OrcaSlicer | `.3mf` (sliced) | Reads `slice_info.config` and `plate_*.json` for prediction time and per-filament `used_g`. Several sliced plates (saved with *Export all plate sliced file*) are added up; a tick per plate leaves one out, and the quantity then counts sets |
| Bambu Studio / PrusaSlicer | `.gcode.3mf` | Reads the embedded gcode |
| Cura | `.gcode` | Reads `;TIME:` and `;Filament used: 1.23m` (per extruder), converted to grams. Uses `material_diameter` and the material type if the file states them, else 1.75 mm and the **Density** from Defaults (a known material uses its own density: PLA 1.24, PETG 1.27, ABS 1.04, ASA 1.07, TPU 1.21, PC 1.20, nylon 1.14) |
| **Any slicer** | `.3mf` (model-only) | Falls back to **geometry-based estimation** — see below |
| **Any CAD tool** | `.stl` (binary or ASCII, mm) | Same geometry estimate from mesh volume, one filament row |

Multi-material prints split into separate filament rows automatically. Extruders that used 0 g are left out.

After loading, the values are checked. The toast turns red and says what looks off when the print time is over 500 h, the filament is over 10 kg, the grams per hour are outside 0.3 to 250, the weight disagrees with the slicer's own `[cm3]` or `[mm]` line, or the sheet's filament cost is more than a third away from the slicer's `filament cost` line (usually a different cost per kg in the slicer). Nothing is blocked.

### Geometry-based estimation (model-only 3MFs)

If you drop a 3MF that has no slicing data — a Bambu/Orca project saved before slicing, or a model downloaded from MakerWorld / Printables — Print Pricer falls back to a rough estimate:

1. Parses the meshes from `3D/3dmodel.model` and any `3D/Objects/*.model` files (vertices + triangles; triangles that point at a missing vertex are skipped)
2. Computes the mesh **volume** via the divergence theorem, then counts it once per `<build><item>` on the plate, scaled by the item's `transform` and any `<component transform>`s on the way down (mirrored copies count as positive volume). Objects used only as components are not counted on their own. A file with no `<build>` counts each mesh object once
3. Mass ≈ `volume × density × fill fraction`
4. Time ≈ `mass ÷ throughput`

The toast says "Estimated from geometry — review values" and pre-fills a single filament row labeled "Estimated · adjust if needed". The defaults assume PLA on a typical FDM printer; tune them in **Defaults → Estimate factors**:

| Factor | Default | What it represents |
|---|---|---|
| **Density** | 1.24 g/cm³ | PLA. Use 1.27 for PETG, 1.04 for ABS, 1.21 for TPU |
| **Fill fraction** | 30% | What share of the model's bounding volume is actual plastic (perimeters + infill combined). Lower for hollow prints, higher for solid |
| **Throughput** | 18 g/hr | Filament extrusion rate during a typical print on your printer. Watch a real print, divide grams by hours |

This is an approximation, not a real slicer — accuracy ±30% is normal. For paying customers always slice first. For ballpark personal quoting, it's plenty.

---

## Printer presets

Settings has a printer dropdown that auto-fills typical printing wattage for common models:

- **Bambu Lab** — X1 Carbon, X1E, P1S, P1P, A1, A1 Mini, H2D
- **Prusa** — MK4 / MK4S, MK3S+, Mini+, XL, Core One
- **Creality** — Ender 3 V2, Ender 3 S1, K1 / K1C, K1 Max, K2 Plus
- **Anycubic** — Kobra 2, Kobra 3
- **Elegoo** — Neptune 4, Centauri Carbon
- **Other** — Voron 2.4 / Trident, Sovol SV06 / SV07

Wattage is editable after picking a preset.

---

## How costs are calculated

```
filament    = Σ (grams ÷ 1000 × $/kg)
electricity = (watts ÷ 1000) × hours × $/kWh
time cost   = hours × $/hr
subtotal    = filament + electricity + time cost
failure     = subtotal × failure %
markup      = (subtotal + failure) × markup %
total       = subtotal + failure + markup
```

---

## Spool inventory

The **Spools** layer is a filament library you maintain — each spool tracks:

- Name (e.g. "Polymaker PLA Pro Black")
- Material (PLA / PLA+ / PLA-CF / Silk / Wood / PETG / PETG-CF / ABS / ASA / TPU / PC / Nylon / Other)
- Color (color picker → swatch)
- Cost per kg
- Filament when full (defaults to 1000 g, without the empty spool)
- Remaining grams (with low-stock flag below 50 g)
- Optional notes, vendor, storage location, purchase date and last-dried date

To correct the count, put the spool on a scale and fill in **On the scale** and **Empty spool**. Remaining is worked out from them, and the empty weight is remembered for the next time. A reading below the empty weight is refused; more than a full spool holds brings a warning. **History** in the spool's edit form lists the last 200 changes of its count: refills, weighings, typed corrections, stamped prints and grams put back.

It links into the **Estimate** sheet: type a spool name in the type/color field (or click **Pick from spools**) and the cost auto-fills. When you **Stamp & Archive** the estimate, grams used are deducted from each linked spool's remaining stock; spools that drop below 50 g get a low-stock toast. When you delete the archived estimate, the app says what it took and offers **Put it back**; it never does so on its own, because a printed job really used the filament.

A **Refill** button on the edit form resets a spool's remaining to its full weight when you load a fresh roll.

Each card shows what the filament left on it is worth (remaining kg × cost per kg), and the count line totals the stock value.

---

## Multiple printers

The **Printers** layer holds your workshop's fleet — one entry per machine, each with its own:

- Name and optional preset (Bambu, Prusa, Creality, Anycubic, Elegoo, Voron, Sovol)
- **Wattage** — drives the electricity cost on this estimate
- **Hourly rate** — drives the time/labor cost on this estimate
- **Throughput** — used by the geometry estimator (g/hr) when a model-only 3MF is dropped
- **Multi-color overhead** — % added per extra filament beyond the first (AMS / MMU swap + purge)
- **Service every** (optional) — a maintenance reminder in print hours. Hours are summed from the Archive (time × quantity for quotes on this printer). The card shows the hours left, then **Service due**, and the Estimate sheet's printer line says so too. **Mark serviced** starts the count again.

On the **Estimate** sheet, the **Pick printer** button selects which printer this quote is for. That printer's rates drive the calculation; the printer name is recorded in the **Archive** entry. The active selection is per-device, so different members of a group can default to different machines. The **list** of printers is shared across the group.

If you used Print Pricer before this layer existed, your old single-printer settings (wattage / hourly rate / throughput) auto-migrate into a "My Printer" entry on first load — nothing is lost.

---

## Layers

The app has five numbered layers (tabs):

- **01 — Estimate** — drop file, edit values, see live breakdown, stamp & archive the quote
- **02 — Spools** — filament inventory: track what you have, what's low, what each cost
- **03 — Printers** — workshop fleet: per-machine wattage, hourly rate, throughput, multi-color overhead
- **04 — Defaults** — workspace-wide values: filament cost, electricity rate, failure %, markup %, geometry density / fill fraction
- **05 — Archive** — saved estimates; click Load to bring one back into the calculator. The totals count every estimate until you mark one accepted, printed or paid; from then on they count only those and list the rest as not won yet. In the CSV, hours, grams, filaments and parts are for one unit and the quantity has its own column. The amounts of money, `order_hours` and `order_grams` are for the whole order

---

## What customers see

The printed quote, the quote link and the printed product catalog leave out the printer, the grams and the print time.
The description shows as typed, so a slicer's file name in it can still tell the printer and the print time.
To show them, tick **Show printer, grams and print time to customers** in Defaults, under Business Info, and save the
defaults. The choice stays on this device: it is not shared with a group and not in the backup. Links already sent stay as
they are.

Notes never go on these three. They print on the estimate and the spec sheet, which also show your cost and markup.

## Backup and restore

Defaults (tab 05) has a Backup block. **Download backup** saves one JSON file with your defaults, spools,
printers, products and archive. **Restore from file** reads such a file, asks first, then replaces those
collections; an Undo toast puts the old data back for five seconds. A backup that does not fit into the
browser's storage changes nothing. In a group the restore goes through the normal sync, so it changes the
data for every member (archive edits by non-owners may be refused).

## Spool CSV import

Spools has an **Import CSV** button. The first row is a header; upper or lower case does not matter and a unit such as
`[g]` is ignored. `name` (also spool, filament) is required. Optional: `material` (type), `color` (colour, hex),
`cost/kg` (price, cost per kg), `remaining` (grams, weight), `used weight` (read when nothing says what is left),
`spool weight` (net weight, initial weight: the filament on a full spool), `vendor` (brand) and `location`. The import
asks first, appends to your spools (unknown materials become Other) and has an Undo toast. Limits: 1 MB, 1000 rows.

The spool exports of two other tools can be imported as they are:

- **Spoolman**: open `/api/v1/export/spools?fmt=csv` on the address of your Spoolman and save the file.
- **SpoolManager**, the OctoPrint plugin: use its CSV export.

Their price is for a full spool, so it is turned into a price per kg. What is left is the full weight less the used
weight; the weight of the empty spool is not read.

## Cloud sync & groups

The app runs in **local mode** by default — everything stays in `localStorage`. To sync across devices and share with family/coworkers using the same printer, set up a Firebase backend (one-time, ~5 min).

### One-time Firebase setup

1. **Create a Firebase project**
   - Go to https://console.firebase.google.com → **Add project**
   - Name it (e.g. `printpricer`), skip Google Analytics, finish.

2. **Enable authentication providers**
   - In the project: **Build → Authentication → Get started**
   - Enable **Email/Password**
   - Enable **Anonymous** (used as the local-mode fallback)

3. **Create the Firestore database**
   - **Build → Firestore Database → Create database**
   - Pick **Production mode** and a region near you, finish.

4. **Apply security rules**
   - Firestore → **Rules** tab → paste the contents of `firestore.rules` (in this repo) → **Publish**.

5. **Register a web app and copy the config**
   - Project settings (gear icon) → **Your apps** → **Web** (`</>` icon)
   - Name it (e.g. `printpricer-web`), register, **copy the `firebaseConfig` object**.

6. **Paste the config into the app**
   - Open `printpricer/js/state.js` and find `export const FIREBASE_CONFIG = { ... }`.
   - Replace its contents with your copied config.
   - Commit and push — deploys automatically.

Whenever `firestore.rules` changes, publish it again (step 4) — the app and the rules must match. For example, products and the activity feed only sync once their rules are published. When an app change and a rules change ship together, deploy the app first, then publish the rules; members on an old cached copy just need to reload. `docs/RULES-REVIEW.md` lists Rules Playground checks to run before publishing.

That's it. The account pill in the top-right will switch from "Local only" to "Local mode" (signed-out cloud) and clicking it opens sign-in.

### How groups work

- Sign in (or create an account) with email + password.
- In **Defaults → Account & Group**, **Create group** (give it a name) — you'll get an 8-char join code like `PR4K-9XMT`. Groups made before codes grew keep their 6-char `PR4-9XK` codes, which still work.
- Share the code with anyone you want in the group. They sign in, paste the code into **Join with code** (dashes and spaces optional), and they're in.
- The code really is the key: only members can see a group, and joining needs the group's *current* code. Codes can't be listed or browsed.
- The group's creator is its owner. Only the owner can **Change join code**: the old code stops working at once, and everyone already in stays in. Do this after removing someone (the owner can remove a member's uid from `members` and `memberEmails` in the Firebase console), or if the code leaked.
- The member list shows each member's email, which is the email of the account they signed in with.
- Once in a group, **spools, printers, products, archive, and defaults are all shared** — everyone sees real-time updates as anyone uses up filament or stamps an estimate. An activity feed records who did what.
- **Leave group** removes you from the group; your local cache stays in your browser. The owner can't leave, since there is no way to hand a group over yet.

### What's shared vs personal

| | Local mode | Signed in (no group) | In a group |
|---|---|---|---|
| Spool inventory | this browser only | this browser only | shared with group, real-time |
| Archive (estimates) | this browser only | this browser only | shared with group, real-time |
| Defaults (printer, $/kWh, rates) | this browser only | this browser only | shared with group, real-time |

Anonymous / signed-out usage works exactly like before — pure `localStorage`.

---

## Tests

The tests use Node's built-in runner (Node 22.15 or later, for `module.registerHooks`) and need no install. The root `package.json` exists only for the test script; the site itself is still plain ES modules with no build step, and the deploy uploads only `printpricer/`.

Run the whole suite from the repo root:

```powershell
npm test
```

Or without npm:

```powershell
node --import ./tests/setup.js --test "tests/**/*.test.js"
```

Run one file:

```powershell
node --import ./tests/setup.js --test tests\parser.test.js
```

Rebuild the `.3mf` fixtures after editing `tests\fixtures\make-3mf.js`:

```powershell
node tests\fixtures\make-3mf.js
```

How it works:

- `tests/setup.js` maps the Firebase CDN imports to `tests/stubs/firebase.js`, drops the `?v=N` query from app imports so tests and app modules share one instance, and provides `JSZip` from `tests/stubs/jszip.js`.
- `tests/helpers/env.js` provides stub DOM elements, `document` and an in-memory `localStorage`. `tests/helpers/reset.js` resets settings and state between tests.
- Known bugs are marked `{ todo: 'BUG: ...' }`. They show as `todo` in the summary and do not fail the run (Node still prints them under "failing tests"). When you fix one, remove its `todo`.
- `checkProductSize`, `computeProductTotals`, `computeProductBreakdown` (products.js) and `forecastSpoolDays` (spools.js) are exported for the tests. Nothing else changed in those files.

### Firestore rules tests

`rules-tests/rules.test.js` checks `firestore.rules` in the local Firestore emulator, using the `demo-printpricer` project ID. A `demo-` project can't reach a real Firebase project, so these tests never touch live data and never deploy rules. `rules-tests/` has its own `package.json` and `node_modules` (git-ignored). The deploy uploads only `printpricer/`, so none of this reaches the site.

You need Java 21 or later and the Firebase CLI:

```powershell
winget install --id EclipseAdoptium.Temurin.21.JDK --exact
```

```powershell
npm install -g firebase-tools
```

Install the test dependencies once:

```powershell
npm install --prefix rules-tests
```

Run the suite from the repo root. It starts the emulator on `127.0.0.1:8085` (set in `firebase.json`), runs the tests and stops the emulator:

```powershell
npm run test:rules
```

The tests cover each collection and role (allowed, another user, anonymous, a forged field), plus one regression test per hole in `docs/RULES-REVIEW.md`.

`npm run test:rules-api` runs the older `tests/rules-api.mjs`, which sends the rules to Google's Rules test API without the emulator. It needs an access token: `$env:TOKEN = (gcloud auth print-access-token)`.

---

## Deploy

`.github/workflows/deploy.yml` uploads the `printpricer/` directory to `/home/nstrupp/metacrystal.com/printpricer/` via SFTP on every push to `main` (or from **Run workflow** on the Actions tab). Requires repo secrets `SFTP_USER` and `SFTP_PASSWORD`. The server's SSH host keys are pinned in `.github/known_hosts`; if the host ever changes them, refresh the file with `ssh-keyscan metacrystal.com`.

Module URLs carry a cache-busting `?v=N` query. When you change any JS or CSS file, bump `N` everywhere (`index.html` and every `import` line) so browsers fetch the new files.

The Firebase config is committed in `js/state.js`. Note that Firebase web config is **not secret** — security comes from Firestore rules, which are enforced server-side.

---

## License

Do whatever you want with it.
