import { describe, it, afterEach } from "node:test";
import assert from "node:assert/strict";
import axios from "axios";
import { api } from "../src/api/client.ts";
import { driverApi } from "../src/api/index.ts";

const ORDER_NUMBER = "ORD-20260807-W0ZL4A";
const ORDER_ID = 38;

interface CapturedRequest {
  url: string;
  method: string;
  data?: unknown;
}

const captured: CapturedRequest[] = [];

function installAdapter(): void {
  api.defaults.adapter = async (config) => {
    captured.push({ url: config.url ?? "", method: (config.method ?? "get").toUpperCase(), data: config.data });
    return {
      data: { message: "ok", data: { id: 1 } },
      status: 200,
      statusText: "OK",
      headers: {},
      config,
    };
  };
}

afterEach(() => {
  captured.length = 0;
});

describe("driverApi order route keys", () => {
  it("requestDelivery uses order_number, not the numeric order id", async () => {
    installAdapter();
    await driverApi.requestOrder(ORDER_NUMBER);
    assert.equal(captured.length, 1);
    assert.equal(captured[0].method, "POST");
    assert.equal(captured[0].url, `/driver/orders/${ORDER_NUMBER}/request`);
    assert.ok(!captured[0].url.includes(String(ORDER_ID)), "numeric order id must not appear in the URL");
  });

  it("cancelRequest uses order_number, not the numeric order id", async () => {
    installAdapter();
    await driverApi.cancelRequest(ORDER_NUMBER);
    assert.equal(captured.length, 1);
    assert.equal(captured[0].method, "POST");
    assert.equal(captured[0].url, `/driver/orders/${ORDER_NUMBER}/cancel-request`);
    assert.ok(!captured[0].url.includes(String(ORDER_ID)), "numeric order id must not appear in the URL");
  });

  it("updateDeliveryStatus uses order_number, not the numeric order id", async () => {
    installAdapter();
    await driverApi.updateDeliveryStatus(ORDER_NUMBER, "picked_up");
    assert.equal(captured.length, 1);
    assert.equal(captured[0].method, "PATCH");
    assert.equal(captured[0].url, `/driver/orders/${ORDER_NUMBER}/delivery-status`);
    assert.ok(!captured[0].url.includes(String(ORDER_ID)), "numeric order id must not appear in the URL");
  });

  it("never inserts a numeric order id into any driver order route URL", async () => {
    installAdapter();
    await driverApi.requestOrder(ORDER_NUMBER);
    await driverApi.cancelRequest(ORDER_NUMBER);
    await driverApi.updateDeliveryStatus(ORDER_NUMBER, "out_for_delivery");

    assert.equal(captured.length, 3);
    for (const request of captured) {
      assert.ok(
        !request.url.includes(String(ORDER_ID)),
        `numeric order id leaked into ${request.method} ${request.url}`,
      );
      assert.ok(
        request.url.includes(ORDER_NUMBER),
        `order_number missing from ${request.method} ${request.url}`,
      );
    }
  });

  it("sends the delivery status payload to the delivery-status endpoint", async () => {
    installAdapter();
    await driverApi.updateDeliveryStatus(ORDER_NUMBER, "delivered");
    const body = typeof captured[0].data === "string" ? JSON.parse(captured[0].data as string) : captured[0].data;
    assert.deepEqual(body, { status: "delivered" });
  });
});

describe("axios is the real installed client (not stubbed at module level)", () => {
  it("client has the API baseURL", () => {
    assert.equal(api.defaults.baseURL, "/api/v1");
    assert.equal(typeof axios.create, "function");
  });
});
