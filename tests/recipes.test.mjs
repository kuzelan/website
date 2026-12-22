import test from "node:test";
import assert from "node:assert/strict";
import { apps, services, check } from "../src/recipes.js";

test("a shared notebook depends on identity even when the photo setup works", () => {
  const connected = ["storage", "reply"];
  assert.equal(check(apps.photo, connected).issue, undefined);
  assert.equal(check(apps.notes, connected).issue, "identity");
  assert.equal(check(apps.photo, [...connected, "network"]).issue, "network");
});

for (const [name, app] of Object.entries(apps)) {
  test(name + " checks every service combination and offers a converging fix", () => {
    const ids = Object.keys(services);
    for (let mask = 0; mask < 2 ** ids.length; mask++) {
      const selected = new Set(ids.filter((_, i) => mask & (1 << i)));
      for(let step=0; step <= ids.length; step++) {
        const mismatch = ids.filter(id => selected.has(id) !== app.needs.includes(id));
        const {issue} = check(app, [...selected]);
        if(mismatch.length === 0) {
          assert.equal(issue, undefined);
          break;
        }
        assert.ok(mismatch.includes(issue));
        if (!selected.delete(issue)) selected.add(issue);
      }
      assert.deepEqual(selected, new Set(app.needs));
    }
  });
}
