import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

// Load the shipped source without relying on the repository's package.json
// module setting. Every network call in this suite is mocked.
async function loadSource(relativePath) {
  const code = await readFile(new URL(relativePath, import.meta.url), "utf8");
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}
const { submitReaderSignup } = await loadSource("../components/klaviyo-client.js");
const { POST } = await loadSource("../app/api/subscribe/route.js");
const valid = { firstName: "Pat", lastName: "Reader", email: "pat@example.com", source: "sales" };

test("sends the existing list a correctly scoped consent request and handles empty 202", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url, options });
    return { status: 202, json: () => { throw new Error("A 202 body must not be parsed"); } };
  });
  const result = await submitReaderSignup({
    ...valid, firstName: "  Pat ", lastName: " Reader ", email: " pat@example.com ",
    orderNumber: " D01-1234567-1234567 ",
  });
  assert.deepEqual(result, { ok: true, status: "accepted" });
  assert.equal(calls.length, 1);
  const { url, options } = calls[0];
  assert.equal(url, "https://a.klaviyo.com/client/subscriptions/?company_id=XMvydf");
  assert.equal(options.method, "POST");
  assert.equal(options.mode, "cors");
  assert.equal(options.credentials, "omit");
  assert.deepEqual(options.headers, {
    accept: "application/vnd.api+json", "content-type": "application/vnd.api+json", revision: "2026-10-15",
  });
  assert.ok(options.signal instanceof AbortSignal);
  const { data } = JSON.parse(options.body);
  assert.equal(data.type, "subscription");
  assert.deepEqual(data.relationships, { list: { data: { type: "list", id: "ViqaYh" } } });
  assert.equal(data.attributes.custom_source, "Peace Over Comfort sales signup");
  assert.deepEqual(data.attributes.profile, {
    data: { type: "profile", attributes: {
      email: "pat@example.com", first_name: "Pat", last_name: "Reader",
      properties: { poc_signup_source: "sales", poc_amazon_order_number: "D01-1234567-1234567" },
      subscriptions: { email: { marketing: { consent: "SUBSCRIBED" } } },
    } },
  });
  assert.equal(JSON.stringify(data).includes("historical_import"), false);
  assert.equal(JSON.stringify(data).includes("consented_at"), false);
});

test("does not require an order number or erase one when the new form leaves it empty", async (t) => {
  const bodies = [];
  t.mock.method(globalThis, "fetch", async (_, options) => {
    bodies.push(JSON.parse(options.body));
    return { status: 202 };
  });
  for (const orderNumber of [undefined, "", "   "]) {
    assert.equal((await submitReaderSignup({ ...valid, source: "bookresources", orderNumber })).ok, true);
  }
  for (const body of bodies) {
    assert.equal(body.data.attributes.custom_source, "Peace Over Comfort reader resources signup");
    assert.deepEqual(body.data.attributes.profile.data.attributes.properties, { poc_signup_source: "bookresources" });
  }
});

test("preserves the optional order as supplied without pretending to verify a purchase", async (t) => {
  let properties;
  t.mock.method(globalThis, "fetch", async (_, options) => {
    properties = JSON.parse(options.body).data.attributes.profile.data.attributes.properties;
    return { status: 202 };
  });
  const result = await submitReaderSignup({ ...valid, orderNumber: "publisher-reference-42" });
  assert.equal(result.ok, true);
  assert.equal(properties.poc_amazon_order_number, "publisher-reference-42");
  assert.equal(Object.hasOwn(properties, "verified"), false);
});

test("rejects missing required names, malformed email and excessive fields before sending", async (t) => {
  const fakeFetch = t.mock.method(globalThis, "fetch", async () => { throw new Error("Unexpected network request"); });
  const inputs = [
    null, [], { ...valid, firstName: " " }, { ...valid, lastName: "" },
    { ...valid, firstName: {} }, { ...valid, email: "pat@" },
    { ...valid, email: "p at@example.com" }, { ...valid, email: `${"a".repeat(250)}@example.com` },
    { ...valid, firstName: "a".repeat(101) }, { ...valid, lastName: "a".repeat(101) },
    { ...valid, orderNumber: "a".repeat(129) },
  ];
  for (const input of inputs) {
    assert.equal((await submitReaderSignup(input)).ok, false);
  }
  assert.equal(fakeFetch.mock.callCount(), 0);
});

test("provider rejection never becomes a successful signup and is not retried", async (t) => {
  for (const status of [200, 204, 400, 401, 403, 422, 429, 500, 503]) {
    const fakeFetch = t.mock.method(globalThis, "fetch", async () => ({ status }));
    const result = await submitReaderSignup(valid);
    assert.equal(result.ok, false, `HTTP ${status}`);
    assert.equal(fakeFetch.mock.callCount(), 1, `HTTP ${status} should not be retried`);
    if (status === 429) assert.equal(result.code, "rate_limited");
    t.mock.restoreAll();
  }
});

test("reports a blocked/network request without leaking its error contents", async (t) => {
  t.mock.method(globalThis, "fetch", async () => { throw new Error("Private upstream detail: pat@example.com"); });
  const result = await submitReaderSignup(valid);
  assert.equal(result.ok, false);
  assert.equal(result.code, "connection_failed");
  assert.equal(JSON.stringify(result).includes(valid.email), false);
  assert.equal(JSON.stringify(result).includes("Private upstream"), false);
});

test("the 20-second timeout aborts the actual fetch signal and clears its timer", async (t) => {
  let abort;
  let cleared;
  t.mock.method(globalThis, "setTimeout", (fn, ms) => {
    assert.equal(ms, 20000);
    abort = fn;
    return 12345;
  });
  t.mock.method(globalThis, "clearTimeout", (timer) => { cleared = timer; });
  t.mock.method(globalThis, "fetch", async (_, options) => {
    assert.equal(options.signal.aborted, false);
    abort();
    assert.equal(options.signal.aborted, true);
    throw new DOMException("Aborted", "AbortError");
  });
  const result = await submitReaderSignup(valid);
  assert.equal(result.ok, false);
  assert.equal(result.code, "timeout");
  assert.match(result.message, /Check your inbox/);
  assert.equal(cleared, 12345);
});

test("the retired server endpoint cannot report that it saved a signup", async (t) => {
  const fakeFetch = t.mock.method(globalThis, "fetch", async () => { throw new Error("Unexpected network request"); });
  const response = await POST(new Request("https://example.com/api/subscribe", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(valid),
  }));
  assert.equal(response.status, 410);
  assert.equal(response.headers.get("cache-control"), "no-store");
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.code, "endpoint_retired");
  assert.equal(fakeFetch.mock.callCount(), 0);
});
