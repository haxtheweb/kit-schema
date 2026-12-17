// Checks everything in this repository against the Kit schemas:
//
// - every example under examples/ must be valid (examples/suppliers/ use
//   kit-supplier, examples/handoff/ use handoff-message, examples/trust-lists/
//   use trust-list or trust-list-2 by their trustList, examples/lineage/ use
//   lineage; under tests/invalid/ a
//   file's name before the first dot picks its schema);
// - supplier definitions also pass the rules a schema can't state: Kit ids
//   are unique, no Kit uses more than its supplier declares, and each key in
//   identity.keys is spelled one way only, as in trust list version 2;
// - lineage (on its own or in an offer) keeps its license rules: the first
//   entry is the unmodified original, and nothing follows a NoDerivatives
//   version (ShareAlike is communicated by a Workbench, not checked here);
// - trust lists must carry a good signature, and a pinned hash must match
//   the example definition it names (a version 2 list is checked against the
//   test-only example root in tests/trust-vectors/keys.json);
// - every file under tests/invalid/ must be rejected.
//
// Exits non-zero on any problem. `npm test` runs this.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020.js";
import addFormats from "ajv-formats";
import { definitionHash, verifyTrustList } from "./canonical.mjs";
import { isKey, verify as verifyTrustList2 } from "./verify-trust-list.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
const list = (dir) =>
  fs
    .readdirSync(path.join(root, dir))
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => ({ name, file: path.join(root, dir, name) }));

const ajv = new Ajv2020({
  allErrors: true,
  strict: true,
  strictTypes: false,
  strictRequired: false,
});
addFormats(ajv);
const schemas = {};
for (const { name, file } of list("schemas")) {
  const schema = read(file);
  ajv.addSchema(schema, name);
  schemas[name.replace(/\.schema\.json$/, "")] = schema.$id;
}

const suppliersByMachineName = new Map();
for (const { file } of list("examples/suppliers")) {
  const supplier = read(file);
  suppliersByMachineName.set(supplier.identity?.machineName, supplier);
}

// what a supplier definition must also keep, beyond its schema
function supplierRules(supplier) {
  const problems = [];
  // a key has one spelling: unused trailing bits are zero
  for (const key of supplier.identity.keys || []) {
    if (!isKey(key)) {
      problems.push(`/identity/keys ${key}: not one Ed25519 key's spelling`);
    }
  }
  const can = supplier.capabilities;
  const seen = new Set();
  for (const kit of supplier.kits) {
    if (seen.has(kit.id)) {
      problems.push(`/kits ${kit.id}: id is used twice`);
    }
    seen.add(kit.id);
    const waypoints = new Set();
    for (const { waypoint } of kit.waypoints || []) {
      if (waypoints.has(waypoint)) {
        problems.push(`/kits ${kit.id}: lists ${waypoint} twice`);
      }
      waypoints.add(waypoint);
    }
    const uses = kit.includes;
    if (uses.customCode && !can.customCode.available) {
      problems.push(
        `/kits ${kit.id}: carries custom code the supplier doesn't declare`,
      );
    }
    if ((uses.plugins || []).length && !can.plugins.available) {
      problems.push(
        `/kits ${kit.id}: needs plugins the supplier doesn't declare`,
      );
    }
    if (uses.choices && !can.choices.available) {
      problems.push(
        `/kits ${kit.id}: asks choices the supplier doesn't declare`,
      );
    }
  }
  return problems;
}

// what a lineage must also keep, beyond its schema (SPEC.md, Lineage)
const noDerivatives = (id) => /(^|-)ND(-|$)/i.test(id);
function lineageRules(lineage) {
  const problems = [];
  if (lineage[0].modified) {
    problems.push("/0 the first entry is the original, so modified is false");
  }
  for (let i = 1; i < lineage.length; i++) {
    const before = lineage[i - 1].license.id;
    if (noDerivatives(before)) {
      problems.push(`/${i} follows ${before}, which allows no derivatives`);
    }
  }
  return problems;
}

function check(value, schemaName) {
  const id = schemas[schemaName];
  if (!id) {
    return [`no schema named ${schemaName}`];
  }
  const validate = ajv.getSchema(id);
  const problems = validate(value)
    ? []
    : validate.errors.map(
        (error) => `${error.instancePath || "/"} ${error.message}`,
      );
  if (problems.length) {
    return problems;
  }
  if (schemaName === "kit-supplier") {
    return supplierRules(value);
  }
  if (schemaName === "lineage") {
    return lineageRules(value);
  }
  if (schemaName === "handoff-message" && value.lineage) {
    return lineageRules(value.lineage).map((problem) => `/lineage${problem}`);
  }
  if (schemaName === "trust-list-2") {
    const { exampleRoot } = read(
      path.join(root, "tests/trust-vectors/keys.json"),
    );
    const result = verifyTrustList2(value, {
      root: exampleRoot,
      now: value.issued,
    });
    if (!result.ok) {
      return [
        `refused: ${result.error}${result.role ? ` (${result.role})` : ""}`,
      ];
    }
    for (const entry of value.certify.entries) {
      const supplier = suppliersByMachineName.get(entry.machineName);
      if (
        entry.type === "kit-supplier" &&
        entry.sha256 &&
        supplier &&
        definitionHash(supplier) !== entry.sha256
      ) {
        problems.push(
          `${entry.machineName}: sha256 does not match the definition`,
        );
      }
    }
  }
  if (schemaName === "trust-list") {
    let good = false;
    try {
      good = verifyTrustList(value);
    } catch (error) {
      return [`signature could not be checked: ${error.message}`];
    }
    if (!good) {
      problems.push("signature does not match");
    }
    for (const entry of value.entries) {
      const supplier = suppliersByMachineName.get(entry.machineName);
      if (
        entry.sha256 &&
        supplier &&
        definitionHash(supplier) !== entry.sha256
      ) {
        problems.push(
          `${entry.machineName}: sha256 does not match the definition`,
        );
      }
    }
  }
  return problems;
}

const dirs = {
  "examples/suppliers": "kit-supplier",
  "examples/handoff": "handoff-message",
  "examples/trust-lists": "trust-list",
  "examples/lineage": "lineage",
};

let failed = 0;
let passed = 0;
for (const [dir, schemaName] of Object.entries(dirs)) {
  for (const { name, file } of list(dir)) {
    const value = read(file);
    const problems = check(
      value,
      schemaName === "trust-list" && value.trustList === 2
        ? "trust-list-2"
        : schemaName,
    );
    if (problems.length) {
      failed += 1;
      console.error(`FAIL ${dir}/${name} should be valid:`);
      for (const problem of problems) console.error(`  ${problem}`);
    } else {
      passed += 1;
      console.log(`ok   ${dir}/${name}`);
    }
  }
}
for (const { name, file } of list("tests/invalid")) {
  const problems = check(read(file), name.split(".")[0]);
  if (problems.length === 0) {
    failed += 1;
    console.error(`FAIL tests/invalid/${name} should be rejected`);
  } else {
    passed += 1;
    console.log(`ok   tests/invalid/${name} rejected (${problems[0]})`);
  }
}
console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
