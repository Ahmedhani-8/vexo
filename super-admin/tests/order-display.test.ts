import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isPickupOrder, isValidPickupAt } from "../src/lib/order-display.ts";

describe("isValidPickupAt", () => {
  it("accepts a valid ISO timestamp", () => {
    assert.equal(isValidPickupAt("2026-08-06T15:30:00.000000Z"), true);
  });

  it("rejects null", () => {
    assert.equal(isValidPickupAt(null), false);
  });

  it("rejects undefined", () => {
    assert.equal(isValidPickupAt(undefined), false);
  });

  it("rejects an empty string", () => {
    assert.equal(isValidPickupAt(""), false);
  });

  it("rejects invalid date text", () => {
    assert.equal(isValidPickupAt("not-a-date"), false);
  });
});

describe("isPickupOrder (Pickup Information visibility)", () => {
  it("shows pickup info for a takeaway order with pickup_at", () => {
    assert.equal(
      isPickupOrder({ order_type: "takeaway", pickup_at: "2026-08-06T15:30:00.000000Z" }),
      true,
    );
  });

  it("hides pickup info for a takeaway order without pickup_at", () => {
    assert.equal(isPickupOrder({ order_type: "takeaway", pickup_at: null }), false);
    assert.equal(isPickupOrder({ order_type: "takeaway", pickup_at: undefined }), false);
    assert.equal(isPickupOrder({ order_type: "takeaway", pickup_at: "" }), false);
    assert.equal(isPickupOrder({ order_type: "takeaway", pickup_at: "invalid" }), false);
  });

  it("hides pickup info for delivery orders", () => {
    assert.equal(
      isPickupOrder({ order_type: "delivery", pickup_at: "2026-08-06T15:30:00.000000Z" }),
      false,
    );
  });

  it("hides pickup info for dine-in orders", () => {
    assert.equal(
      isPickupOrder({ order_type: "dine_in", pickup_at: "2026-08-06T15:30:00.000000Z" }),
      false,
    );
  });

  it("hides pickup info when order_type is missing", () => {
    assert.equal(isPickupOrder({ pickup_at: "2026-08-06T15:30:00.000000Z" }), false);
  });
});
