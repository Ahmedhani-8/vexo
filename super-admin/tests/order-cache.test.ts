import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isOrderUpdating, mergeUpdatedOrder } from "../src/lib/order-cache.ts";

interface OrderLike {
  id: number;
  order_number: string;
  order_status: string;
}

const order = (id: number, order_number: string, order_status: string): OrderLike => ({
  id,
  order_number,
  order_status,
});

describe("mergeUpdatedOrder", () => {
  it("replaces only the matching order by id", () => {
    const orders = [
      order(1, "A", "pending"),
      order(2, "B", "pending"),
      order(3, "C", "completed"),
    ];
    const updated = order(1, "A", "confirmed");

    const result = mergeUpdatedOrder(orders, updated);

    assert.deepEqual(
      result.map((o) => o.order_status),
      ["confirmed", "pending", "completed"],
    );
  });

  it("leaves every other cached order untouched (same references)", () => {
    const orders = [
      order(1, "A", "pending"),
      order(2, "B", "pending"),
      order(3, "C", "completed"),
    ];
    const updated = order(2, "B", "preparing");

    const result = mergeUpdatedOrder(orders, updated);

    assert.equal(result[0], orders[0]);
    assert.equal(result[2], orders[2]);
    assert.equal(result[1].order_status, "preparing");
  });

  it("matches by order_number when the id differs", () => {
    const orders = [
      order(1, "A", "pending"),
      order(2, "B", "pending"),
      order(3, "C", "completed"),
    ];
    const updated = order(99, "B", "ready");

    const result = mergeUpdatedOrder(orders, updated);

    assert.deepEqual(
      result.map((o) => o.order_status),
      ["pending", "ready", "completed"],
    );
  });

  it("returns the same array when no order matches", () => {
    const orders = [
      order(1, "A", "pending"),
      order(2, "B", "pending"),
      order(3, "C", "completed"),
    ];
    const updated = order(99, "ZZZ", "confirmed");

    const result = mergeUpdatedOrder(orders, updated);

    assert.equal(result, orders);
  });

  it("handles an empty cached list", () => {
    const updated = order(1, "A", "confirmed");
    assert.deepEqual(mergeUpdatedOrder([], updated), []);
  });
});

describe("isOrderUpdating", () => {
  it("is true only for the clicked order id", () => {
    assert.equal(isOrderUpdating(1, 1), true);
    assert.equal(isOrderUpdating(2, 1), false);
    assert.equal(isOrderUpdating(3, 1), false);
  });

  it("is false while nothing is updating", () => {
    assert.equal(isOrderUpdating(1, null), false);
  });
});
