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
| `identity`     | Yes      | `name`, `machineName` (usually the domain), `owner`, and optionally `description`, `icon` (a square logo on the supplier's origin), `author`, `url`, `source` (its code), `terms`, `privacy`, `plans`, `keys` (see below).                     |
| `capabilities` | Yes      | What its Kits can do. See below.                                                                                                                                                                                                               |
| `cost`         | Yes      | `free`, `free-with-upgrades` or `paid`. Never a price.                                                                                                                                                                                         |
| `kits`         | Yes      | The Kits it offers: `id`, `name`, `kind` (`hosted` or `file`), `url` (where to start, or where the pack downloads), `includes`, and optionally `description`, `icon`, `screenshot`, `waypoints` (see [Waypoint defaults](#waypoint-defaults)). |

**Keys.** `identity.keys` optionally lists the supplier's public Ed25519 keys, spelled as in [trust list version 2](#trust-list-version-2) (raw 32 bytes, base64url, one spelling only), so a list publisher can find them. These keys are **never trusted on their own**: only a key pinned on a trust list the install trusts counts. A Workbench never shows a Kit as signed by its supplier, or certified, because of a key in the supplier's own file. Listing a new key here is how a supplier announces a rotation; it takes effect only once a list pins it. [`examples/suppliers/example-kits-with-keys.json`](examples/suppliers/example-kits-with-keys.json) lists two.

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

A **trust list** is a signed list of what its publisher certifies: suppliers of every kind, single Waypoints, and Kits HAX approved by their hash, with revocations. Each HAX install chooses which lists it trusts, and the receiver always decides: nothing is trusted because the sender says so. The hax.cloud list is approval-only. Anyone can run their own supplier, or their own list, and Kits from unlisted suppliers still work.

| What the Workbench finds                            | Shown as                                                                   |
| --------------------------------------------------- | -------------------------------------------------------------------------- |
| A file Kit whose exact hash HAX approved            | HAX approved                                                               |
| A Kit signed by a supplier a trusted list certifies | From a certified supplier: by hax.cloud, or for that organization's people |
| A certification taken back for policy               | A warning a super admin can override; each override is logged              |
| Anything signed by a key revoked for compromise     | Blocked, with no override                                                  |
| A file Kit whose hash is revoked as malicious       | Blocked, with no override                                                  |
| A supplier on no list the install trusts            | Not certified: shown with its address, no extra limits                     |

A supplier is trusted for its [Waypoint defaults](#waypoint-defaults) only when its Kits show as HAX approved or from a certified supplier. A revoked or blocked supplier isn't trusted for them.

### Trust list version 2

Version 2 is one format and one list for every kind of supplier. The Kit spec and the Waypoint spec carry it the same way: the same schema ([`schemas/trust-list-2.schema.json`](schemas/trust-list-2.schema.json)), the same reference check and the same test vectors. suppliers.hax.cloud publishes hax.cloud's list; HAX Commons (commons.hax.cloud) is one supplier on it. An organization can publish its own.

A list is one JSON file in signed parts. Each part is signed by a different role, so a leaked online key can be replaced without a HAXcms release.

| Part       | Signed by                            | Holds                                                                                                      |
| ---------- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------- |
| `root`     | the install's root keys              | `version`, `expires`, and the online `keys` with the `roles` each holds (`certify`, `revoke`, `timestamp`) |
| `certify`  | the `certify` role                   | `version` and `entries`: certified suppliers, single Waypoints and HAX approved Kit hashes                 |
| `revoke`   | the `revoke` role                    | `version` and `entries`: revocations                                                                       |
| the list   | the `timestamp` role                 | the list's `version`, `issued` and `expires`, over every part                                              |
| `takeover` | the root's next keys, and only those | optional: a new root for the install, when the current one has to be retired                               |

Each role has a `threshold`: how many different keys must sign. One online key may hold all three roles; the role names are in the format from the start, so splitting them later changes no format.

**Entries in `certify`:**

- **A supplier**, one entry per kind it serves: `type` is `kit-supplier`, `plugin-supplier`, `theme-supplier`, `waypoint-supplier`, `lab-supplier` or `cdn-supplier`. It names the supplier's `machineName`, its pinned public `keys`, and the `definition` address of its supplier file (required for Kit, Waypoint and lab suppliers, which have one: `/.well-known/kit-supplier.json`, `/.well-known/waypoint-supplier.json` or `/.well-known/lab-supplier.json`). A lab supplier is defined by the lab spec (https://github.com/haxtheweb/lab-schema). `sha256` optionally pins one exact version of that file. A Kit supplier may list other `origins` where its hosted Kits run.
- **A single Waypoint** (`type: "waypoint"`): its `machineName`, `definition` and the `sha256` of its definition, as in version 1.
- **A HAX approved Kit** (`type: "kit"`): the `supplier` whose key signs it, the Kit's `id`, and the `sha256` of the pack file's bytes exactly as downloaded.

**Entries in `revoke`:** a `key`, with `reason` `compromise` or `policy`; a supplier's certification for one kind (`type` as above, `machineName`), always `policy`; or a `kit` or `waypoint` hash, with `reason` `policy` or `malicious`. Each may carry a plain `note` for the admin.

**Signatures.** Each signature is `{ keyId, sig }`. `sig` is Ed25519, base64url, over the RFC 8785 canonical JSON of `{ "trustList": 2, "publisher": <publisher.machineName>, "role": <role>, "signed": <the part without its signatures> }`. For the timestamp the part is the whole list without `signatures` and `$schema`. Naming the role and the publisher keeps a signature from being moved to another part or another list. `keyId` is the SHA-256, in hex, of the raw 32-byte key. Keys and signatures are base64url with no padding and exactly one spelling: unused trailing bits are zero.

#### Rules a Workbench keeps

- **Trust comes from the install, never from the list.** The root keys are the install's own: HAXcms core ships hax.cloud's root key and its separately held next key, and an organization adds its own root. The list's publisher carries no key. The algorithm is always Ed25519, a key is used only from the role's own key set, and a `keyId` is worked out from the key, never taken on trust. Each different key counts once toward a threshold.
- **Check in this order, and refuse at the first failure:** the version (`unsupported-version`), the shape (`malformed`), a takeover (`bad-takeover`), the root's signatures (`bad-root-signature`) and expiry (`root-expired`), then the `revoke`, timestamp and `certify` signatures (`bad-signature`), the list's expiry (`expired`), versions (`rollback`, `version-reused`) and dropped hard blocks (`revocation-dropped`). The test vectors use these names.
- **Versions only go up.** A Workbench keeps, from the last list it accepted, each part's version and the hash of its contents. It refuses a lower version of the list or of any part, and the same version with different contents. So nobody can serve an older list that is missing a revocation, even with a fresh timestamp.
- **An expired list can't be checked.** Content still opens, and a custom theme is treated as untrusted. A Workbench keeps the last list it accepted, so a Kit checked against a list that hasn't expired keeps working until that list expires.
- **A takeover is signed only by the next keys.** The current root's keys never count on one, so a stolen root can't name its own successor. The takeover names a new root, with its own next keys; the install keeps it and checks the rest of the list with it. A takeover that names the root the install already holds needs nothing more.
- **Supplier keys are pinned.** A key in a supplier's own file (`identity.keys`) is never trusted on its own: it counts only if a list the install trusts pins it. A supplier whose key doesn't match is treated as untrusted. A supplier rotates by having its old key sign the new one and the list pin the new key.
- **Certifying a supplier means trusting its key.** Anything it signs, including a new Kit or version it publishes later, shows as "from a certified supplier". It is made available; the install or the person still turns on what they want, and nothing new turns on by itself. Updates to an installed Kit are accepted only from the key that signed it, or a key that key handed off to.
- **"HAX approved" is per hash, and a person decides it.** A pack shows "HAX approved" only when its exact `sha256` is a `kit` entry and it carries a good signature from that supplier's pinned key. The hash is checked before anything is unpacked or parsed. A person at HAX reviews the pack and approves it; automated checks run on everything as a backstop, and never approve on their own. A changed pack has a new hash, so it shows only as "from a certified supplier" until it is approved again.
- **Hosted Kits are trusted only through their supplier.** A hosted Kit is a running service with nothing fixed to hash. It shows at most "from a certified supplier", and only when it runs on its supplier's `definition` origin or one of its pinned `origins`, with the supplier's pinned key.
- **A key revoked for compromise is a hard block.** Anything it signed is refused on every install, with no override, including an install that trusts the same supplier through its own root. A compromise revocation is never taken back: a later list that leaves one out is refused. The supplier makes a new key and has it pinned again.
- **A hash revoked as malicious is a hard block too.** A `kit` or `waypoint` revocation with `reason` `malicious` blocks that exact pack or definition on every install, with no override, whoever signed or certified it, even when a list also approves it. It is never taken back: a later list that leaves it out, or makes it `policy`, is refused.
- **A policy revocation is a warning.** It takes back a certification or a "HAX approved" stamp. A super admin can override it, and each override is logged with who did it and when. A later list may take a policy revocation back.
- **Revocations reach across lists.** A revocation on any list the install trusts applies to everything the install trusts, whichever list certified it.
- **Built-in Kits** ship with HAXcms core and are certified because they ship. They need no entry.
- **Every published version of hax.cloud's list is kept in a public git repository,** so anyone can spot a version that shouldn't exist.

#### Test vectors

[`tests/trust-vectors/`](tests/trust-vectors/) holds valid and refused lists, each with the root, the kept state, the time and the expected answer, and for valid lists what each thing should show as. Both specs carry the same folder. The Node and PHP backends and Make must give the same answers. [`scripts/verify-trust-list.mjs`](scripts/verify-trust-list.mjs) is the reference check the vectors were made with; it is not a runtime library. [`scripts/sign-trust-list.mjs`](scripts/sign-trust-list.mjs) signs a list by role. `npm run trust-vectors` makes the vectors again with new throwaway keys. Their private halves are never written down, and nothing should ever trust them.

**Two copies, one manifest.** The files both specs share (this schema, the reference check, the signer, the vectors and the v2 example) are listed with their SHA-256 in [`tests/trust-shared.sha256`](tests/trust-shared.sha256), the same file in both repositories. `npm test` fails when a local copy doesn't match it. A change to a shared file lands in both repositories in step, with the same manifest (`npm run trust-shared` writes it).

### Trust list version 1

Version 1 ([`schemas/trust-list.schema.json`](schemas/trust-list.schema.json)) is unchanged and still read. It has one `publisher.key` and one `signature`, and its entries are Kit suppliers only: `machineName`, `definition`, and optionally `sha256`.

- A Workbench **must** verify a version 1 signature with the key it was configured with for that list, and treat a list past its `expires` time as untrusted.
- Version 1 has no list version, roles, pinned supplier keys, Kit hashes or revocations. So it can only certify; it can't stop an older copy of itself being served, and nothing on it shows as "HAX approved".
- Revocations on a version 2 list the install trusts still apply to suppliers a version 1 list certifies.
- `trustList` picks the rules. A Workbench never reads a list under the other version's rules. hax.cloud publishes version 2 only, and version 1 gets no new fields.

## Security invariants

- **The person decides.** Nothing from a Kit is imported until the person allows it in a dialog that names the sender's real origin.
- **Custom code is announced.** A Kit with `customCode` is named as carrying its own code before it is accepted.
- **Names can't be borrowed.** Supplier details are shown only from a definition on the sender's own origin.
- **Nothing is imported as it arrived.** Every site goes through the Workbench's own import, which checks it against the HAX site schema and sanitizes it.
- **Attribution travels with the site.** A Workbench keeps a remix's lineage with the site and publishes an attribution notice from it; NoDerivatives is refused and ShareAlike is communicated. A lineage is metadata only and never carries the original Kit or package.
- **Trust comes from the install.** A trust list is checked with the install's own root keys, never with a key the list or a supplier supplies, and its versions only go up.
- **A stolen key is blocked everywhere.** Anything signed by a key revoked for compromise is refused on every install, with no override. So is a pack whose hash is revoked as malicious.
- **A supplier's own keys prove nothing.** A key in `identity.keys` counts only when a trust list the install trusts pins it.
- **A Kit can only narrow what the install allows.** Its Waypoint defaults apply only from a trusted supplier, only to Waypoints the install allows, and never launch a site by themselves.
- **File Kits run no code at install.** A pack is declarative; plugins it asks for are only the ones the Workbench already offers or the person approves.

## Versioning

`kitSupplier` and the handoff `version` are major versions. Within a major version, changes only add optional fields or new enum values (`kit` and `lineage` in `offer` are two); a Workbench **must** ignore what it doesn't recognize. A change that would break existing senders or definitions is a new major version.

`trustList` is the trust list's major version. Version 2 is a new major version, not an addition to version 1, because it changes how a list is signed and checked (see [Trust](#trust)). Within version 2 the same rule holds: only optional fields or new enum values are added, and a Workbench ignores what it doesn't recognize.

## Becoming a Kit supplier

1. Build your Kit: a hosted service using Open in HAX (the `hax-site-generator` skill in https://github.com/haxtheweb/praw walks through one), or a pack.
2. Serve a definition that validates against [`schemas/kit-supplier.schema.json`](schemas/kit-supplier.schema.json) at `/.well-known/kit-supplier.json`, with a square logo.
3. Send `kit` in your `offer` (the `kit` option of `openInHax`).
4. To be certified, ask a list's publisher (hax.cloud through suppliers.hax.cloud, or your organization) to add you, with your supplier file's address and your public key. You can also list the key in `identity.keys`. Keep your private key to yourself.
