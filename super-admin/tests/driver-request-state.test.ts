import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { driverHasPendingRequest } from "../src/lib/delivery-status.ts";
import type { DriverDeliveryOrder } from "../src/types/index.ts";

const order = (requestStatus: DriverDeliveryOrder["request_status"]): DriverDeliveryOrder =>
  ({ request_status: requestStatus }) as DriverDeliveryOrder;

describe("driverHasPendingRequest (Available Orders request state from backend)", () => {
  it("is true only while the driver's request is pending", () => {
    assert.equal(driverHasPendingRequest(order("pending")), true);
  });

  it("is false after the owner rejects the request", () => {
    assert.equal(driverHasPendingRequest(order("rejected")), false);
  });

  it("is false after the driver cancels the request", () => {
    assert.equal(driverHasPendingRequest(order("cancelled")), false);
  });

  it("is false once the request is approved", () => {
    assert.equal(driverHasPendingRequest(order("approved")), false);
  });

  it("is false for an expired request", () => {
    assert.equal(driverHasPendingRequest(order("expired")), false);
  });

  it("is false when no request has been made yet", () => {
    assert.equal(driverHasPendingRequest(order(null)), false);
    assert.equal(driverHasPendingRequest({} as DriverDeliveryOrder), false);
  });
});
