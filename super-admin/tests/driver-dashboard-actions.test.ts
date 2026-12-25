import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DELIVERY_FLOW,
  nextDeliveryActions,
  deliveryActionLabel,
  DRIVER_STATUS_ERROR_KEY,
} from "../src/lib/delivery-status.ts";
import { isOrderBusy } from "../src/lib/order-cache.ts";
import type { CopyKey } from "../src/providers/display-provider.ts";

describe("dashboard delivery status flow (assigned -> picked_up -> out_for_delivery -> delivered)", () => {
  it("offers pick up as the only next step for an assigned order", () => {
    assert.deepEqual(nextDeliveryActions("assigned"), ["picked_up"]);
  });

  it("offers out for delivery as the only next step after pick up", () => {
    assert.deepEqual(nextDeliveryActions("picked_up"), ["out_for_delivery"]);
  });

  it("offers delivered (and failed) once out for delivery", () => {
    assert.deepEqual(nextDeliveryActions("out_for_delivery"), ["delivered", "failed"]);
  });

  it("offers no further steps once delivered", () => {
    assert.deepEqual(nextDeliveryActions("delivered"), []);
  });

  it("defines a deterministic single-path flow per active status", () => {
    assert.deepEqual(DELIVERY_FLOW.assigned, ["picked_up"]);
    assert.deepEqual(DELIVERY_FLOW.picked_up, ["out_for_delivery"]);
    assert.deepEqual(DELIVERY_FLOW.out_for_delivery, ["delivered", "failed"]);
  });
});

describe("per-order loading on driver cards (isOrderBusy)", () => {
  it("marks only the order being updated as busy", () => {
    const busy = new Set([7]);
    assert.equal(isOrderBusy(busy, 7), true);
    assert.equal(isOrderBusy(busy, 8), false);
    assert.equal(isOrderBusy(busy, 9), false);
  });

  it("keeps every other card interactive while one order is updating", () => {
    const busy = new Set([3]);
    for (const id of [1, 2, 4, 5]) {
      assert.equal(isOrderBusy(busy, id), false, `card ${id} must stay interactive`);
    }
  });

  it("is false for all cards when nothing is updating", () => {
    assert.equal(isOrderBusy(new Set(), 1), false);
    assert.equal(isOrderBusy(new Set(), 2), false);
  });

  it("supports multiple orders updating independently", () => {
    const busy = new Set([2, 5]);
    assert.equal(isOrderBusy(busy, 2), true);
    assert.equal(isOrderBusy(busy, 5), true);
    assert.equal(isOrderBusy(busy, 1), false);
  });
});

describe("dashboard status error handling", () => {
  it("exposes a valid translation key for status update failures", () => {
    const keys = ["error_driver_status"] as CopyKey[];
    assert.ok(keys.includes(DRIVER_STATUS_ERROR_KEY));
  });

  it("has an action label for every status the flow can produce", () => {
    const produced = new Set(Object.values(DELIVERY_FLOW).flat());
    for (const status of produced) {
      const t = (key: CopyKey) => String(key);
      assert.ok(deliveryActionLabel(t, status).length > 0, `expected a label for ${status}`);
    }
  });
});
