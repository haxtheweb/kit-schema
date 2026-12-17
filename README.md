# kit-schema

[![Project Status: Active – The project has reached a stable, usable state and is being actively developed.](https://www.repostatus.org/badges/latest/active.svg)](https://www.repostatus.org/#active)
[![CI](https://github.com/haxtheweb/kit-schema/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/haxtheweb/kit-schema/actions/workflows/ci.yml?query=branch%3Amain)
[![Published on npm](https://img.shields.io/npm/v/@haxtheweb/kit-schema?style=flat)](https://www.npmjs.com/package/@haxtheweb/kit-schema)
[![License](https://img.shields.io/github/license/haxtheweb/kit-schema)](https://github.com/haxtheweb/kit-schema/blob/main/LICENSE)

The Kit spec, its JSON schemas and examples. A **Kit** is a starting point for a HAX site; a **Kit supplier** makes them, like the [GeoCities Generator](https://geocities-generator.net/). With this spec a supplier can tell HAX who it is, what its Kits do and where they're certified, so HAX can show that before anyone accepts a Kit.

- **[SPEC.md](SPEC.md)**: the spec, version 1: hosted and file Kits, the supplier definition, capabilities, the Open in HAX handoff protocol, lineage for remixed sites, and trust (trust list version 2, shared with the Waypoint spec).
- **[schemas/](schemas/)**: JSON Schema (2020-12) for the supplier definition served at `/.well-known/kit-supplier.json`, every handoff message, lineage, and trust lists (versions 1 and 2).
- **[examples/](examples/)**: the GeoCities Generator and a campus that hands out brand Kits, every handoff message, and signed trust lists (versions 1 and 2, signed with throwaway keys).
- **[tests/invalid/](tests/invalid/)**: definitions and messages that must be rejected.
- **[tests/trust-vectors/](tests/trust-vectors/)**: trust list version 2 test vectors, the same in kit-schema and waypoint-schema, for the Node and PHP backends and Make to check against. [`tests/trust-shared.sha256`](tests/trust-shared.sha256) lists every shared file with its SHA-256, and `npm test` fails when a copy drifts.

## The short version

A supplier serves a definition at `/.well-known/kit-supplier.json` and names it when it hands a site to HAX:

```js
import { openInHax } from "https://browser.hax.cloud/open-in-hax.js";
await openInHax({
  getSite,
  title: "My homepage",
  generator: { name: "My generator", url: location.href },
  kit: {
    supplier: location.origin + "/.well-known/kit-supplier.json",
    id: "homepage",
  },
});
```

HAX then shows the supplier's logo, name and Kit, and a row of capability icons, in the dialog that asks the person before anything is taken:

| Icon              | Means                                                |
| ----------------- | ---------------------------------------------------- |
| Builds in browser | Nothing you type leaves your browser                 |
| Custom code       | The site carries its own JavaScript (a custom theme) |
| Plugins           | The Kit turns on plugins                             |
| Asks questions    | You answer a few questions first                     |

It also shows whether the supplier is certified by hax.cloud, by your organization, or not at all. Where sites go afterwards (GitHub, Surge, a campus host) is the Waypoint spec: https://github.com/haxtheweb/waypoint-schema.

## Check a definition

```bash
npm install
npm test
```

## Install and releases

```bash
npm install @haxtheweb/kit-schema
```

The package carries the schemas in `schemas/`, the examples in `examples/`, SPEC.md, and `scripts/canonical.mjs` for checking a definition's hash against a trust list. It is versioned with the rest of the HAX ecosystem and published by the ubiquity release (`scripts/ubiquity-push.sh` in [haxtheweb/webcomponents](https://github.com/haxtheweb/webcomponents)), which runs `commit-and-tag-version --release-as <ecosystem version>`, pushes the tag and runs `npm publish`. To cut a release of just this package, run `npm run release`.

## Related

- Open in HAX handoff: https://github.com/haxtheweb/issues/issues/3405
- Kits replace templates; skeleton `choices`: https://github.com/haxtheweb/issues/issues/3434 and https://github.com/haxtheweb/haxcms-plugins
- Kit suppliers and secure channels: https://github.com/haxtheweb/issues/issues/3449
- Remix a site as a Kit, with lineage and attribution: https://github.com/haxtheweb/issues/issues/2743
- Building a generator: the `hax-site-generator` skill in https://github.com/haxtheweb/praw

## License

Apache-2.0. See [LICENSE](LICENSE).
