import assert from "node:assert/strict";
import { once } from "node:events";
import test from "node:test";
import { createDatabase } from "../server/database.js";
import { createApp } from "../server/server.js";

const fakeAccount = {
  name: "가상 로그인 테스트",
  email: "login-test@example.invalid",
  password: "FakePassphrase-42",
  passwordConfirm: "FakePassphrase-42",
  termsAccepted: true,
  privacyAccepted: true,
  marketingConsent: false,
};

async function startTestServer(t) {
  const database = createDatabase(":memory:");
  const server = createApp({ database }).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
    database.close();
  });

  const address = server.address();
  return {
    database,
    url: `http://127.0.0.1:${address.port}`,
  };
}

test("login creates a session, /api/me reads its current user, and logout ends it", async (t) => {
  const { database, url } = await startTestServer(t);
  const signupResponse = await fetch(`${url}/api/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fakeAccount),
  });
  assert.equal(signupResponse.status, 201);

  const invalidLoginResponse = await fetch(`${url}/api/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: "baram.sid=stale-session-id",
    },
    body: JSON.stringify({ email: fakeAccount.email, password: "WrongPassphrase-42" }),
  });
  assert.equal(invalidLoginResponse.status, 401);

  const loginResponse = await fetch(`${url}/api/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: "baram.sid=stale-session-id",
    },
    body: JSON.stringify({ email: fakeAccount.email, password: fakeAccount.password }),
  });
  assert.equal(loginResponse.status, 200);
  assert.deepEqual(await loginResponse.json(), { user: { name: fakeAccount.name } });

  const setCookie = loginResponse.headers.get("set-cookie");
  assert.ok(setCookie);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  const sessionCookie = setCookie.split(";")[0];
  assert.notEqual(sessionCookie, "baram.sid=stale-session-id");

  database.prepare("UPDATE users SET name = ? WHERE email = ?").run("변경된 테스트 이름", fakeAccount.email);
  const meResponse = await fetch(`${url}/api/me`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(meResponse.status, 200);
  assert.deepEqual(await meResponse.json(), { user: { name: "변경된 테스트 이름" } });

  const logoutResponse = await fetch(`${url}/api/logout`, {
    method: "POST",
    headers: { Cookie: sessionCookie },
  });
  assert.equal(logoutResponse.status, 204);

  const afterLogoutResponse = await fetch(`${url}/api/me`, {
    headers: { Cookie: sessionCookie },
  });
  assert.equal(afterLogoutResponse.status, 401);
});
