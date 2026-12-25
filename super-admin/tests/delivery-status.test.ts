import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  DELIVERY_ACTION_KEYS,
  DELIVERY_FLOW,
  deliveryActionLabel,
  deliveryStatusLabel,
  nextDeliveryActions,
  requestStatusLabel,
  availabilityLabel,
  isActiveDeliveryStatus,
  isCompletedDeliveryStatus,
  assignmentModeForOrder,
  driverOrderHasCustomerData,
  driverHasPendingRequest,
  activeDeliveriesDisplay,
} from "../src/lib/delivery-status.ts";
import type { CopyKey } from "../src/providers/display-provider.ts";
import type { DriverDeliveryOrder } from "../src/types/index.ts";

const t = (key: CopyKey) => key as string;

describe("deliveryStatusLabel", () => {
  it("maps every delivery status to its i18n key", () => {
    assert.equal(deliveryStatusLabel(t, "pending"), "delivery_status_pending");
    assert.equal(deliveryStatusLabel(t, "assigned"), "delivery_status_assigned");
    assert.equal(deliveryStatusLabel(t, "picked_up"), "delivery_status_picked_up");
    assert.equal(deliveryStatusLabel(t, "out_for_delivery"), "delivery_status_out_for_delivery");
    assert.equal(deliveryStatusLabel(t, "delivered"), "delivery_status_delivered");
    assert.equal(deliveryStatusLabel(t, "failed"), "delivery_status_failed");
    assert.equal(deliveryStatusLabel(t, "cancelled"), "delivery_status_cancelled");
  });

  it("falls back to pending for unknown statuses", () => {
    assert.equal(deliveryStatusLabel(t, "made_up" as never), "delivery_status_pending");
  });
});

describe("requestStatusLabel", () => {
  it("maps every request status to its i18n key", () => {
    assert.equal(requestStatusLabel(t, "pending"), "request_status_pending");
    assert.equal(requestStatusLabel(t, "approved"), "request_status_approved");
    assert.equal(requestStatusLabel(t, "rejected"), "request_status_rejected");
    assert.equal(requestStatusLabel(t, "cancelled"), "request_status_cancelled");
    assert.equal(requestStatusLabel(t, "expired"), "request_status_expired");
  });
});

describe("availabilityLabel", () => {
  it("maps every availability state to its i18n key", () => {
    assert.equal(availabilityLabel(t, "available"), "availability_available");
    assert.equal(availabilityLabel(t, "busy"), "availability_busy");
    assert.equal(availabilityLabel(t, "offline"), "availability_offline");
  });
});

describe("nextDeliveryActions", () => {
  it("follows the assigned -> picked up -> out for delivery -> delivered flow", () => {
    assert.deepEqual(nextDeliveryActions("assigned"), ["picked_up"]);
    assert.deepEqual(nextDeliveryActions("picked_up"), ["out_for_delivery"]);
    assert.deepEqual(nextDeliveryActions("out_for_delivery"), ["delivered", "failed"]);
  });

  it("returns no actions for pending and terminal statuses", () => {
    for (const status of ["pending", "delivered", "failed", "cancelled"] as const) {
      assert.deepEqual(nextDeliveryActions(status), [], `${status} must not offer next actions`);
    }
  });

  it("defines every delivery status in the flow map", () => {
    const expected = ["pending", "assigned", "picked_up", "out_for_delivery", "delivered", "failed", "cancelled"];
    assert.deepEqual(Object.keys(DELIVERY_FLOW).sort(), [...expected].sort());
  });
});

describe("deliveryActionLabel", () => {
  it("maps actionable statuses to their driver action keys", () => {
    assert.equal(deliveryActionLabel(t, "picked_up"), "driver_action_mark_picked_up");
    assert.equal(deliveryActionLabel(t, "out_for_delivery"), "driver_action_mark_out_for_delivery");
    assert.equal(deliveryActionLabel(t, "delivered"), "driver_action_mark_delivered");
    assert.equal(deliveryActionLabel(t, "failed"), "driver_action_mark_failed");
  });

  it("offers an action label for every status produced by the flow", () => {
    const produced = new Set(Object.values(DELIVERY_FLOW).flat());
    for (const status of produced) {
      assert.ok(DELIVERY_ACTION_KEYS[status], `expected an action label for ${status}`);
    }
  });
});

describe("isActiveDeliveryStatus", () => {
  it("treats assigned/picked_up/out_for_delivery as active", () => {
    for (const status of ["assigned", "picked_up", "out_for_delivery"] as const) {
      assert.equal(isActiveDeliveryStatus(status), true);
    }
  });

  it("treats pending and terminal statuses as not active", () => {
    for (const status of ["pending", "delivered", "failed", "cancelled"] as const) {
      assert.equal(isActiveDeliveryStatus(status), false);
    }
  });
});

describe("isCompletedDeliveryStatus", () => {
  it("treats delivered/failed/cancelled as completed", () => {
    for (const status of ["delivered", "failed", "cancelled"] as const) {
      assert.equal(isCompletedDeliveryStatus(status), true);
    }
  });

  it("treats every other status as not completed", () => {
    for (const status of ["pending", "assigned", "picked_up", "out_for_delivery"] as const) {
      assert.equal(isCompletedDeliveryStatus(status), false);
    }
  });
});

describe("assignmentModeForOrder", () => {
  it("prefers the order's assignment mode", () => {
    const order = { assignment_mode: "auto_claim" } as DriverDeliveryOrder;
    assert.equal(assignmentModeForOrder(order), "auto_claim");
  });

  it("defaults to approval when absent", () => {
    assert.equal(assignmentModeForOrder({} as DriverDeliveryOrder), "approval");
  });
});

describe("driverOrderHasCustomerData", () => {
  it("is true when customer data is present", () => {
    const order = { customer_name: "Jane Doe" } as DriverDeliveryOrder;
    assert.equal(driverOrderHasCustomerData(order), true);
  });

  it("is false when customer data is hidden", () => {
    const order = {} as DriverDeliveryOrder;
    assert.equal(driverOrderHasCustomerData(order), false);
    assert.equal(driverOrderHasCustomerData({ customer_name: null } as DriverDeliveryOrder), false);
  });
});

describe("activeDeliveriesDisplay (count-only, no capacity denominator)", () => {
  it("shows the active count alone", () => {
    assert.equal(activeDeliveriesDisplay(0), "0");
    assert.equal(activeDeliveriesDisplay(1), "1");
    assert.equal(activeDeliveriesDisplay(3), "3");
    assert.equal(activeDeliveriesDisplay(8), "8");
  });

  it("never renders a max-capacity denominator", () => {
    for (const count of [1, 2, 3, 8]) {
      assert.equal(activeDeliveriesDisplay(count).includes("/"), false, `no capacity fraction for ${count}`);
      assert.equal(activeDeliveriesDisplay(count).split(" ").length, 1, `single token for ${count}`);
    }
  });

  it("falls back to zero when the count is unknown", () => {
    assert.equal(activeDeliveriesDisplay(undefined), "0");
    assert.equal(activeDeliveriesDisplay(null), "0");
    assert.equal(activeDeliveriesDisplay(Number.NaN), "0");
  });

  it("a busy driver with active deliveries can still request more", () => {
    assert.equal(activeDeliveriesDisplay(4), "4");
    assert.equal(activeDeliveriesDisplay(4).includes("/"), false);
  });
});
