import assert from "node:assert/strict";
import test from "node:test";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { createAccessVerifier } from "../src/lib/cloudflare-access.ts";

const config = { ACCESS_ISSUER: "https://example.cloudflareaccess.com", ACCESS_AUD: "private-app" };
const { publicKey, privateKey } = await generateKeyPair("RS256");
const jwk = { ...(await exportJWK(publicKey)), kid: "local", alg: "RS256" };

function token(claims = {}, key = privateKey) {
  return new SignJWT({
    type: "app",
    iss: config.ACCESS_ISSUER,
    aud: [config.ACCESS_AUD],
    sub: "person-1",
    email: "private@example.org",
    exp: Math.floor(Date.now() / 1000) + 60,
    ...claims,
  })
    .setProtectedHeader({ alg: "RS256", kid: "local" })
    .sign(key);
}

function request(jwt) {
  const headers = { "Cf-Access-Authenticated-User-Email": "untrusted@example.org" };
  if (jwt) headers["Cf-Access-Jwt-Assertion"] = jwt;
  return new Request("https://app.example.org", { headers });
}

function mockKeys(t) {
  return t.mock.method(globalThis, "fetch", async () => Response.json({ keys: [jwk] }));
}

test("returns only issuer and subject, reusing public keys across different users", async (t) => {
  const keys = mockKeys(t);
  const verify = createAccessVerifier(config);
  for (const subject of ["first", "second"]) {
    assert.deepEqual(await verify(request(await token({ sub: subject }))), { issuer: config.ACCESS_ISSUER, subject });
  }
  assert.equal(keys.mock.callCount(), 1);
  assert.equal(String(keys.mock.calls[0].arguments[0]), "https://example.cloudflareaccess.com/cdn-cgi/access/certs");
});

test("rejects unsigned identity, invalid configuration and missing assertions without network access", async (t) => {
  const keys = mockKeys(t);
  assert.equal(await createAccessVerifier(config)(request()), null);
  const signed = request(await token());
  for (const issuer of [
    "",
    "http://example.cloudflareaccess.com",
    "https://evil.example.com",
    "https://example.cloudflareaccess.com/extra",
    "https://evil@example.cloudflareaccess.com",
  ]) {
    assert.equal(await createAccessVerifier({ ...config, ACCESS_ISSUER: issuer })(signed), null);
  }
  assert.equal(await createAccessVerifier({ ...config, ACCESS_AUD: "" })(signed), null);
  assert.equal(keys.mock.callCount(), 0);
});

test("denies invalid or unrelated tokens even with a valid application email header", async (t) => {
  mockKeys(t);
  const verify = createAccessVerifier(config);
  for (const claims of [
    { iss: "https://other.cloudflareaccess.com" },
    { aud: "other" },
    { aud: [config.ACCESS_AUD, "other"] },
    { exp: undefined },
    { exp: 1 },
    { nbf: 4000000000 },
    { type: "org" },
    { type: undefined },
    { sub: "" },
    { sub: "  " },
    { sub: 50 },
    { sub: undefined },
  ]) {
    assert.equal(await verify(request(await token(claims))), null, JSON.stringify(claims));
  }
  const other = await generateKeyPair("RS256");
  assert.equal(await verify(request(await token({}, other.privateKey))), null);
  assert.equal(await verify(request("invalid")), null);
});

test("fails closed when the issuer is unavailable and can recover", async (t) => {
  const keys = mockKeys(t);
  keys.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  const verify = createAccessVerifier(config);
  const signed = request(await token({ aud: config.ACCESS_AUD }));
  assert.equal(await verify(signed), null);
  assert.equal((await verify(signed))?.subject, "person-1");
});
