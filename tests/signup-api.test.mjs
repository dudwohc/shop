import assert from "node:assert/strict";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { once } from "node:events";
import path from "node:path";
import test from "node:test";
import { tmpdir } from "node:os";
import argon2 from "argon2";
import { createDatabase } from "../server/database.js";
import { createApp } from "../server/server.js";

const fakeAccount = {
  name: "가상 테스트 회원",
  email: "signup-test@example.invalid",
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

function signup(url, account) {
  return fetch(`${url}/api/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(account),
  });
}

test("SQLite database directory, file, and users table are created automatically", () => {
  const temporaryDirectory = mkdtempSync(path.join(tmpdir(), "baram-shop-db-"));
  const databasePath = path.join(temporaryDirectory, "data", "shop.db");
  let database;

  try {
    database = createDatabase(databasePath);
    assert.equal(existsSync(databasePath), true);

    const columns = database.prepare("PRAGMA table_info(users)").all().map(({ name }) => name);
    assert.deepEqual(columns, [
      "id",
      "name",
      "email",
      "password_hash",
      "marketing_consent",
      "created_at",
    ]);
  } finally {
    database?.close();
    rmSync(temporaryDirectory, { recursive: true, force: true });
  }
});

test("valid signup stores an Argon2id hash and never returns credentials", async (t) => {
  const { database, url } = await startTestServer(t);
  const response = await signup(url, fakeAccount);
  const responseBody = await response.json();

  assert.equal(response.status, 201);
  assert.deepEqual(responseBody, { message: "회원가입이 완료되었습니다." });

  const user = database.prepare(`
    SELECT id, name, email, password_hash, marketing_consent, created_at
    FROM users
    WHERE email = ?
  `).get(fakeAccount.email);

  assert.ok(user.id > 0);
  assert.equal(user.name, fakeAccount.name);
  assert.equal(user.email, fakeAccount.email);
  assert.match(user.password_hash, /^\$argon2id\$/);
  assert.notEqual(user.password_hash, fakeAccount.password);
  assert.equal(await argon2.verify(user.password_hash, fakeAccount.password), true);
  assert.equal(user.marketing_consent, 0);
  assert.ok(user.created_at);
  assert.equal(JSON.stringify(responseBody).includes(fakeAccount.password), false);
  assert.equal(JSON.stringify(responseBody).includes(user.password_hash), false);
});

test("duplicate emails are rejected without regard to letter case", async (t) => {
  const { url } = await startTestServer(t);
  const firstResponse = await signup(url, fakeAccount);
  assert.equal(firstResponse.status, 201);

  const duplicateResponse = await signup(url, {
    ...fakeAccount,
    email: fakeAccount.email.toUpperCase(),
  });
  const result = await duplicateResponse.json();

  assert.equal(duplicateResponse.status, 409);
  assert.equal(result.code, "EMAIL_ALREADY_EXISTS");
  assert.equal(result.field, "email");
});

test("signup validates email, password, confirmation, required fields, and consents", async (t) => {
  const { database, url } = await startTestServer(t);
  const invalidCases = [
    {
      changes: { name: " " },
      code: "NAME_REQUIRED",
      field: "name",
    },
    {
      changes: { email: "" },
      code: "EMAIL_REQUIRED",
      field: "email",
    },
    {
      changes: { email: "not-an-email" },
      code: "EMAIL_INVALID",
      field: "email",
    },
    {
      changes: { password: "", passwordConfirm: "" },
      code: "PASSWORD_REQUIRED",
      field: "password",
    },
    {
      changes: { password: "short", passwordConfirm: "short" },
      code: "PASSWORD_TOO_SHORT",
      field: "password",
    },
    {
      changes: { passwordConfirm: "" },
      code: "PASSWORD_CONFIRM_REQUIRED",
      field: "passwordConfirm",
    },
    {
      changes: { passwordConfirm: "DifferentPassphrase-43" },
      code: "PASSWORD_MISMATCH",
      field: "passwordConfirm",
    },
    {
      changes: { termsAccepted: false },
      code: "TERMS_REQUIRED",
      field: "termsAccepted",
    },
    {
      changes: { privacyAccepted: false },
      code: "PRIVACY_REQUIRED",
      field: "privacyAccepted",
    },
  ];

  for (const invalidCase of invalidCases) {
    const response = await signup(url, { ...fakeAccount, ...invalidCase.changes });
    const result = await response.json();

    assert.equal(response.status, 400, invalidCase.code);
    assert.equal(result.code, invalidCase.code);
    assert.equal(result.field, invalidCase.field);
  }

  const userCount = database.prepare("SELECT COUNT(*) AS count FROM users").get().count;
  assert.equal(userCount, 0);
});

test("database files are not served as public static files", async (t) => {
  const { url } = await startTestServer(t);
  const response = await fetch(`${url}/data/shop.db`);

  assert.equal(response.status, 404);
});

test("existing pages and browser assets are served without exposing private project files", async (t) => {
  const { url } = await startTestServer(t);
  const publicPaths = [
    "/",
    "/index.html",
    "/login.html",
    "/signup.html",
    "/css/style.css",
    "/css/login.css",
    "/css/signup.css",
    "/js/app.js",
    "/js/cart.js",
    "/js/login.js",
    "/js/search.js",
    "/js/signup.js",
    "/js/storage.js",
    "/products.json",
    "/images/desk_scene.png",
    "/images/mug_photo.png",
    "/images/pouch_photo.png",
  ];

  for (const publicPath of publicPaths) {
    const response = await fetch(`${url}${publicPath}`);
    assert.equal(response.status, 200, publicPath);
  }

  const privatePaths = [
    "/.env",
    "/.env.example",
    "/data/shop.db",
    "/server/database.js",
    "/server/server.js",
    "/tests/login-api.test.mjs",
  ];
  for (const privatePath of privatePaths) {
    const response = await fetch(`${url}${privatePath}`);
    assert.equal(response.status, 404, privatePath);
  }
});
