import test from "node:test";
import assert from "node:assert/strict";
import { fullName, inLab } from "../site/assets/js/views/feed.js";

test("lab software needs both vendor and product", () => {
  assert.equal(inLab({ vendor: "Drupal", product: "Core" }), false);
  assert.equal(inLab({ vendor: "Microsoft", product: "Windows" }), true);
  assert.equal(inLab({ vendor: "Microsoft", product: "Edge" }), false);
});
test("a product that repeats its vendor is named once", () => {
  assert.equal(fullName({ vendor: "Acronis", product: "Acronis Backup" }), "Acronis Backup");
  assert.equal(fullName({ vendor: "Drupal", product: "Core" }), "Drupal Core");
});
