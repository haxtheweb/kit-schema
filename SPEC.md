# Kit spec, version 1

A **Kit** is a starting point for a HAX site: all the parts and the instructions, not yet assembled. A **Kit supplier** is whoever makes Kits: a generator service like the GeoCities Generator (https://geocities-generator.net/), or an organization handing out brand-approved starters. This spec is the contract between suppliers and a HAX Workbench (the site dashboard in Make at browser.hax.cloud, HAXcms desktop, HAXiam or any HAXcms install). It lets a Workbench show where a Kit comes from, what it can do and whether it's certified before anyone accepts it.

The words **must**, **must not**, **should** and **may** are used as in RFC 2119.

## Where Kits fit

You pick a **Kit**, assemble it on your **Workbench**, **beam** copies wherever you need them, and **launch** when you want people to see it. Kits are where a site starts. Waypoints are where it goes, and they have their own spec: https://github.com/haxtheweb/waypoint-schema.

"Kit" is the word people see for any starting point. A **pack** is the developer word for a file Kit, the same way "Waypoint" is.

## Two kinds of Kit

- **Hosted Kit.** A service with its own experience that builds the site itself, usually in the person's browser, and hands it to a Workbench with **Open in HAX** (below). The GeoCities Generator is a hosted Kit.
- **File Kit.** A plugin of `kind: pack` that a Workbench installs: skeletons, the questions they ask (`choices`), and optionally a theme and plugins. The Workbench asks the questions itself and the backend's `createSite` fills in the answers. The pack and `choices` formats belong to the plugin spec (https://github.com/haxtheweb/haxcms-plugins, `schema/skeleton-choices.schema.json`), not this one.

Both kinds are listed the same way, in a supplier definition.

## The supplier definition

A supplier serves one definition at `https://<supplier>/.well-known/kit-supplier.json`, validated by [`schemas/kit-supplier.schema.json`](schemas/kit-supplier.schema.json), as `application/json` with `Access-Control-Allow-Origin: *`. The `.json` on the address is deliberate: static hosts such as GitHub Pages pick the content type from the extension and can't set headers, so a definition with no extension would be served as a download. Examples are in [`examples/suppliers/`](examples/suppliers/).

| Field          | Required | What it holds                                                                                                                                                                                                                                  |
| -------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `kitSupplier`  | Yes      | The spec's major version, `1`.                                                                                                                                                                                                                 |
| `identity`     | Yes      | `name`, `machineName` (usually the domain), `owner`, and optionally `description`, `icon` (a square logo on the supplier's origin), `author`, `url`, `source` (its code), `terms`, `privacy`, `plans`.                                         |
| `capabilities` | Yes      | What its Kits can do. See below.                                                                                                                                                                                                               |
| `cost`         | Yes      | `free`, `free-with-upgrades` or `paid`. Never a price.                                                                                                                                                                                         |
| `kits`         | Yes      | The Kits it offers: `id`, `name`, `kind` (`hosted` or `file`), `url` (where to start, or where the pack downloads), `includes`, and optionally `description`, `icon`, `screenshot`, `waypoints` (see [Waypoint defaults](#waypoint-defaults)). |

### Capabilities

Each capability is an object with `available`. A Workbench shows them as a row of icons wherever a Kit or its supplier appears.

| Capability        | Meaning                                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------------------------- |
| `buildsInBrowser` | Sites are made in the person's browser, and nothing they type is sent to a server.                          |
| `customCode`      | Kits can carry the site's own JavaScript, such as a custom theme. A Workbench says so before accepting one. |
| `plugins`         | Kits can ask HAX to enable plugins, named by id in `includes.plugins`.                                      |
| `choices`         | Kits ask questions before the site is made.                                                                 |

A Kit's `includes` says what that Kit actually uses: `theme` (a theme HAX ships, by element name, or `custom`), `customCode`, `plugins` and `choices`. A Kit **must not** use more than its supplier declares, and a `custom` theme is always custom code.

### Waypoint defaults

A Kit **may** say where sites made from it go by default, for example "back up to our storage". `waypoints` lists them, each as:

- `waypoint`: the Waypoint, named `<supplier machineName>#<id>` as in the Waypoint spec, for example `sites.example.edu#archive`.
- `default`: `locked` (set up for every site from this Kit; the owner can't untick it) or `on` (ticked to start with; the owner can untick it).

A Workbench shows these as "Set by this Kit". Rules:

- **The install decides.** A Workbench honours a Kit's defaults only when it trusts the Kit's supplier (see [Trust](#trust)) and the Waypoint is one the install allows. Otherwise it ignores them, and the site starts with the install's own defaults. A Kit **can** lock a Waypoint the install left optional, or tick it to start with. The limits run only the other way: a Kit can't add a Waypoint the install turned off, or unlock one the install locked.
- **Locked never launches by itself.** A locked default is a beam set up for you, such as every site backed up to the campus archive. On a Waypoint that launches, a locked default sets the site up there but doesn't launch it; a person still does.
- **One entry per Waypoint.** A Kit lists each Waypoint once.
- **Only defaults.** `waypoints` names Waypoints; it doesn't carry their definitions, addresses or sign-in. The Workbench reads those from the Waypoint's supplier as usual.

## Open in HAX

A hosted Kit hands the finished site to a Workbench tab with `postMessage`. Nothing passes through a server. This is the `hax-handoff` protocol, version 1, first shipped in https://github.com/haxtheweb/issues/issues/3405. Each message is validated by [`schemas/handoff-message.schema.json`](schemas/handoff-message.schema.json); examples are in [`examples/handoff/`](examples/handoff/).

Every message is `{ "protocol": "hax-handoff", "version": 1, "type": …, … }`:

| Type      | From               | Carries                                                                                                          |
| --------- | ------------------ | ---------------------------------------------------------------------------------------------------------------- |
| `ready`   | Workbench → opener | `versions: [1]`                                                                                                  |
| `offer`   | Kit                | `generator: { name, url }`, `title`, `format: "haxcms-zip"`, `size` in bytes, and optionally `kit` and `lineage` |
| `consent` | Workbench          | `allowed: true` or `false`                                                                                       |
| `payload` | Kit                | `data`: the site zip as a Blob or ArrayBuffer                                                                    |
| `result`  | Workbench          | `ok: true` and `name`, or `ok: false` and `error`                                                                |

`error` is one of `declined`, `too-large`, `not-a-zip`, `invalid-site`, `timeout`, `import-failed`, `license-forbids-remix`. The sender's helper adds `popup-blocked` and `closed` locally.

The site zip is what a HAXcms Download site gives: `site.json` (JSON Outline Schema), `pages/…` and `files/…`, and optionally the site's own theme in `custom/build/custom.es6.js`. Check it with the Workbench's own checker (`hax-site-check.js`, served beside `open-in-hax.js`) before offering it.

### Saying which Kit a site came from

An `offer` **may** carry `kit: { "supplier": "<address of the supplier definition>", "id": "<the Kit's id>" }`. With it, the Workbench fetches the supplier definition and shows, in the dialog that asks the person before anything is accepted: the supplier's logo and name, the Kit's name, its capability icons, its cost, and whether it is certified. Without `kit`, or when the definition can't be read, the Workbench shows only the sending site's address, as it always has.

Rules for `kit`:

- `kit.supplier` **must** be on the sender's own origin, the one the browser reports for the message. A Workbench ignores a `kit` that points anywhere else, so one site can't borrow another's name or logo.
- The Workbench fetches the definition without credentials, with a short time limit and a size cap, and validates it before showing anything from it. The Kit `id` must be in its `kits`.
- What the dialog shows from a definition is text and an image from the supplier's origin; nothing in it runs.

### Rules a sender keeps

- Post only to the Workbench's origin, never `"*"`.
- Send the payload only after `consent` with `allowed: true`.
- Make `size` the payload's real size or larger.
- Don't set `Cross-Origin-Opener-Policy: same-origin` on the page that opens the Workbench; it cuts the link between the tabs.
- If you say `buildsInBrowser`, keep it: send nothing people type anywhere except by their choice.

### Rules a Workbench keeps

- It asks the person first, naming the sender by the origin the browser reports, whatever the offer claims.
- It takes messages only from the window that opened it and, after the offer, only from that origin. One handoff per tab.
- It checks and sanitizes the site on import, like any other import, and refuses a payload larger than its offer.
- It ignores unknown versions and types, and every wait has a time limit.

## Lineage

Any site can be offered as a Kit for others to remix, like a "Remix this site" button in its footer. A remix carries its **lineage**: where each version came from, when, from whom, how it was made and under which license. That's what Creative Commons attribution asks for (title, author, source, license, and whether it was changed), so a Workbench can show it and credit it without anyone writing it by hand.

A lineage is validated by [`schemas/lineage.schema.json`](schemas/lineage.schema.json); an example is in [`examples/lineage/`](examples/lineage/). It is a list of entries, oldest first, one for each published version the site was built on:

| Field         | Required | What it holds                                                                         |
| ------------- | -------- | ------------------------------------------------------------------------------------- |
| `title`       | Yes      | The title of that version.                                                            |
| `source`      | Yes      | Where that version was published.                                                     |
| `author`      | Yes      | Who owns it and is credited: `name`, and optionally `url`.                            |
| `license`     | Yes      | `id`, an SPDX identifier such as `CC-BY-SA-4.0`, and `url`, the license itself.       |
| `modified`    | Yes      | Whether it changed the version before it. `false` for the first entry.                |
| `date`        | Yes      | When that version was offered.                                                        |
| `assembledBy` | No       | Who made it into a Kit, when that isn't the author: `name`, optionally `url`.         |
| `kit`         | No       | The Kit it was offered as, the same shape as `kit` in an `offer`.                     |
| `generator`   | No       | How it was offered: the tool or service, the same shape as `generator` in an `offer`. |

### Rules a lineage keeps

- The first entry is the original, so its `modified` is `false`.
- Nothing follows an entry whose license allows no derivatives (an `ND` license).

`npm test` checks these for every lineage in this repository. ShareAlike (`SA`) isn't a lineage rule: a Workbench communicates it instead (below).

A lineage is **metadata only**: addresses, names, ids and dates. It never carries the original Kit, its skeleton or any package, and nothing in it is fetched or run when it's read.

### Offering a site for remixing

- A sender **may** put `lineage` in its `offer`. It is the lineage the site arrived with, if any, plus a last entry for the site being offered.
- The last entry's `source` **must** be on the sender's own origin. A Workbench ignores a `lineage` whose last entry points anywhere else, the same way it ignores a borrowed `kit`.
- A sender **should not** offer a site for remixing unless its license allows derivatives. A site with no license, or all rights reserved, isn't offered.

### Rules a Workbench keeps for lineage

- It shows the last entry's author and license in the dialog that asks the person, beside the sender's origin.
- It refuses an offer whose lineage breaks a rule above, or whose last license allows no derivatives, with `license-forbids-remix`, before taking the payload.
- It keeps the lineage with the new site, so it survives export, import and later remixes. When that site is offered for remixing in turn, the sender adds its own entry to the end. HAXcms keeps it in the site's public `_config` folder, which is published with the site and comes along when it's cloned (https://github.com/haxtheweb/issues/issues/3447).
- When any entry's license is ShareAlike, it tells the person that the remix must be shared under the same license, with attribution: in the dialog that asks them, and again when they change the site's license or publish it.
- It shows the lineage wherever the site is managed, and every published copy of the site carries an attribution notice built from it.
- Keeping the lineage and the notice is part of every Workbench, not of the plugin that offers sites for remixing, so attribution isn't lost when a remix lands somewhere without that plugin.

The lineage is what the sender says. It honors the terms the sender declares; it is not a security control, and the site still goes through the Workbench's own import.

## Trust

A **trust list** ([`schemas/trust-list.schema.json`](schemas/trust-list.schema.json)) is a signed list of Kit suppliers its publisher certifies. It uses the same format and signature as Waypoint trust lists (Ed25519 over RFC 8785 canonical JSON, see https://github.com/haxtheweb/waypoint-schema), and each HAX install chooses which lists it trusts.

| Where the supplier is listed  | Shown as                                               |
| ----------------------------- | ------------------------------------------------------ |
| On the hax.cloud list         | Certified by hax.cloud                                 |
| On an organization's list     | Certified for that organization's people               |
| On no list the install trusts | Not certified: shown with its address, no extra limits |

- An entry names the supplier's `machineName` and the address of its `definition`. Certification covers that origin: suppliers add Kits often, so an entry pins the definition's `sha256` only when the publisher wants to certify one exact version.
- A Workbench **must** verify the signature with the key it was configured with for that list, and treat a list past its `expires` time as untrusted.
- The hax.cloud list is approval-only. Anyone can run their own supplier, or their own list, and Kits from unlisted suppliers still work.

`scripts/sign-trust-list.mjs` signs a list.

## Security invariants

- **The person decides.** Nothing from a Kit is imported until the person allows it in a dialog that names the sender's real origin.
- **Custom code is announced.** A Kit with `customCode` is named as carrying its own code before it is accepted.
- **Names can't be borrowed.** Supplier details are shown only from a definition on the sender's own origin.
- **Nothing is imported as it arrived.** Every site goes through the Workbench's own import, which checks it against the HAX site schema and sanitizes it.
- **Attribution travels with the site.** A Workbench keeps a remix's lineage with the site and publishes an attribution notice from it; NoDerivatives is refused and ShareAlike is communicated. A lineage is metadata only and never carries the original Kit or package.
- **A Kit can only narrow what the install allows.** Its Waypoint defaults apply only from a trusted supplier, only to Waypoints the install allows, and never launch a site by themselves.
- **File Kits run no code at install.** A pack is declarative; plugins it asks for are only the ones the Workbench already offers or the person approves.

## Versioning

`kitSupplier` and the handoff `version` are major versions. Within a major version, changes only add optional fields or new enum values (`kit` and `lineage` in `offer` are two); a Workbench **must** ignore what it doesn't recognize. A change that would break existing senders or definitions is a new major version.

## Becoming a Kit supplier

1. Build your Kit: a hosted service using Open in HAX (the `hax-site-generator` skill in https://github.com/haxtheweb/praw walks through one), or a pack.
2. Serve a definition that validates against [`schemas/kit-supplier.schema.json`](schemas/kit-supplier.schema.json) at `/.well-known/kit-supplier.json`, with a square logo.
3. Send `kit` in your `offer` (the `kit` option of `openInHax`).
4. To be certified, ask a list's publisher (hax.cloud, or your organization) to add you.
