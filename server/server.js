import argon2 from "argon2";
import express from "express";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { rateLimit } from "express-rate-limit";
import session from "express-session";
import { createDatabase } from "./database.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_NAME_LENGTH = 120;
const MAX_EMAIL_LENGTH = 254;
const MIN_PASSWORD_LENGTH = 8;
const SESSION_COOKIE_NAME = "baram.sid";
const SESSION_MAX_AGE = 8 * 60 * 60 * 1000;

function validationError(response, field, code, error) {
  return response.status(400).json({ code, error, field });
}

function regenerateSession(sessionData) {
  return new Promise((resolve, reject) => {
    sessionData.regenerate((error) => (error ? reject(error) : resolve()));
  });
}

function saveSession(sessionData) {
  return new Promise((resolve, reject) => {
    sessionData.save((error) => (error ? reject(error) : resolve()));
  });
}

export function createApp({ database, sessionSecret, sessionStore } = {}) {
  if (!database) {
    throw new TypeError("createApp requires a database connection.");
  }

  const isProduction = process.env.NODE_ENV === "production";
  const secret = sessionSecret
    ?? process.env.SESSION_SECRET
    ?? (isProduction ? undefined : randomBytes(32).toString("hex"));
  if (!secret) {
    throw new Error("SESSION_SECRET must be configured outside local development.");
  }
  if (isProduction && !sessionStore) {
    throw new Error("A persistent session store must be configured outside local development.");
  }

  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "16kb" }));
  app.use(session({
    name: SESSION_COOKIE_NAME,
    secret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
      maxAge: SESSION_MAX_AGE,
    },
  }));

  const findUserByEmail = database.prepare("SELECT id FROM users WHERE email = ?");
  const findUserCredentials = database.prepare(`
    SELECT id, name, password_hash
    FROM users
    WHERE email = ?
  `);
  const findUserById = database.prepare("SELECT id, name FROM users WHERE id = ?");
  const insertUser = database.prepare(`
    INSERT INTO users (name, email, password_hash, marketing_consent)
    VALUES (?, ?, ?, ?)
  `);
  const loginRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      code: "LOGIN_RATE_LIMIT",
      error: "로그인 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.",
    },
  });

  const clearSessionCookie = (response) => {
    response.clearCookie(SESSION_COOKIE_NAME, {
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: isProduction,
    });
  };

  app.post("/api/login", loginRateLimiter, async (request, response, next) => {
    try {
      const body = request.body;
      if (!body || Array.isArray(body) || typeof body !== "object") {
        return validationError(
          response,
          "form",
          "INVALID_REQUEST",
          "로그인 정보를 확인해 주세요.",
        );
      }

      if (typeof body.email !== "string" || !body.email.trim()) {
        return validationError(response, "email", "EMAIL_REQUIRED", "이메일을 입력해 주세요.");
      }
      const email = body.email.trim().toLowerCase();
      if (email.length > MAX_EMAIL_LENGTH || !emailPattern.test(email)) {
        return validationError(response, "email", "EMAIL_INVALID", "이메일 형식을 확인해 주세요.");
      }
      if (typeof body.password !== "string" || !body.password) {
        return validationError(response, "password", "PASSWORD_REQUIRED", "비밀번호를 입력해 주세요.");
      }

      const user = findUserCredentials.get(email);
      if (!user || !(await argon2.verify(user.password_hash, body.password))) {
        return response.status(401).json({
          code: "INVALID_CREDENTIALS",
          error: "이메일 또는 비밀번호를 확인해 주세요.",
        });
      }

      await regenerateSession(request.session);
      request.session.userId = user.id;
      await saveSession(request.session);

      return response.json({ user: { name: user.name } });
    } catch (error) {
      return next(error);
    }
  });

  app.get("/api/me", (request, response, next) => {
    const userId = request.session.userId;
    if (!Number.isSafeInteger(userId)) {
      return response.status(401).json({
        code: "UNAUTHENTICATED",
        error: "로그인이 필요합니다.",
      });
    }

    const user = findUserById.get(userId);
    if (!user) {
      return request.session.destroy((error) => {
        if (error) {
          return next(error);
        }
        clearSessionCookie(response);
        return response.status(401).json({
          code: "UNAUTHENTICATED",
          error: "로그인이 필요합니다.",
        });
      });
    }

    return response.json({ user: { name: user.name } });
  });

  app.post("/api/logout", (request, response, next) => {
    request.session.destroy((error) => {
      if (error) {
        return next(error);
      }
      clearSessionCookie(response);
      return response.status(204).end();
    });
  });

  app.post("/api/signup", async (request, response, next) => {
    try {
      const body = request.body;
      if (!body || Array.isArray(body) || typeof body !== "object") {
        return validationError(
          response,
          "form",
          "INVALID_REQUEST",
          "회원가입 정보를 확인해 주세요.",
        );
      }

      if (typeof body.name !== "string" || !body.name.trim()) {
        return validationError(response, "name", "NAME_REQUIRED", "이름을 입력해 주세요.");
      }
      const name = body.name.trim();
      if (Array.from(name).length > MAX_NAME_LENGTH) {
        return validationError(response, "name", "NAME_TOO_LONG", "이름은 120자 이하로 입력해 주세요.");
      }

      if (typeof body.email !== "string" || !body.email.trim()) {
        return validationError(response, "email", "EMAIL_REQUIRED", "이메일을 입력해 주세요.");
      }
      const email = body.email.trim().toLowerCase();
      if (email.length > MAX_EMAIL_LENGTH || !emailPattern.test(email)) {
        return validationError(response, "email", "EMAIL_INVALID", "이메일 형식을 확인해 주세요.");
      }

      if (typeof body.password !== "string" || !body.password) {
        return validationError(
          response,
          "password",
          "PASSWORD_REQUIRED",
          "비밀번호를 입력해 주세요.",
        );
      }
      if (Array.from(body.password).length < MIN_PASSWORD_LENGTH) {
        return validationError(
          response,
          "password",
          "PASSWORD_TOO_SHORT",
          "비밀번호는 8자 이상 입력해 주세요.",
        );
      }

      if (typeof body.passwordConfirm !== "string" || !body.passwordConfirm) {
        return validationError(
          response,
          "passwordConfirm",
          "PASSWORD_CONFIRM_REQUIRED",
          "비밀번호 확인을 입력해 주세요.",
        );
      }
      if (body.passwordConfirm !== body.password) {
        return validationError(
          response,
          "passwordConfirm",
          "PASSWORD_MISMATCH",
          "비밀번호 확인이 일치하지 않습니다.",
        );
      }

      if (body.termsAccepted !== true) {
        return validationError(
          response,
          "termsAccepted",
          "TERMS_REQUIRED",
          "이용약관에 동의해 주세요.",
        );
      }
      if (body.privacyAccepted !== true) {
        return validationError(
          response,
          "privacyAccepted",
          "PRIVACY_REQUIRED",
          "개인정보 수집·이용에 동의해 주세요.",
        );
      }

      const marketingConsent = body.marketingConsent === undefined
        ? false
        : body.marketingConsent;
      if (typeof marketingConsent !== "boolean") {
        return validationError(
          response,
          "marketingConsent",
          "MARKETING_CONSENT_INVALID",
          "마케팅 수신 동의 값을 확인해 주세요.",
        );
      }

      if (findUserByEmail.get(email)) {
        return response.status(409).json({
          code: "EMAIL_ALREADY_EXISTS",
          error: "이미 가입된 이메일입니다.",
          field: "email",
        });
      }

      const passwordHash = await argon2.hash(body.password, {
        type: argon2.argon2id,
        memoryCost: 19456,
        timeCost: 2,
        parallelism: 1,
      });

      try {
        insertUser.run(name, email, passwordHash, Number(marketingConsent));
      } catch (error) {
        if (error.errcode === 2067) {
          return response.status(409).json({
            code: "EMAIL_ALREADY_EXISTS",
            error: "이미 가입된 이메일입니다.",
            field: "email",
          });
        }
        throw error;
      }

      return response.status(201).json({ message: "회원가입이 완료되었습니다." });
    } catch (error) {
      return next(error);
    }
  });

  app.use("/api", (_request, response) => {
    response.status(404).json({ code: "API_NOT_FOUND", error: "요청한 API를 찾을 수 없습니다." });
  });

  app.use("/data", (_request, response) => {
    response.sendStatus(404);
  });
  app.use(express.static(path.join(projectRoot, "public")));

  app.use((error, _request, response, next) => {
    if (response.headersSent) {
      return next(error);
    }
    if (error.type === "entity.parse.failed") {
      return response.status(400).json({
        code: "INVALID_JSON",
        error: "요청 형식이 올바르지 않습니다.",
      });
    }
    if (error.type === "entity.too.large") {
      return response.status(413).json({
        code: "REQUEST_TOO_LARGE",
        error: "요청 내용이 너무 큽니다.",
      });
    }

    console.error("Unexpected server error", { name: error.name, code: error.code });
    return response.status(500).json({
      code: "INTERNAL_ERROR",
      error: "서버에서 요청을 처리하지 못했습니다.",
    });
  });

  return app;
}

export function startServer() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("This server is configured for local development only.");
  }

  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST || "127.0.0.1";
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new RangeError("PORT must be an integer between 1 and 65535.");
  }

  const database = createDatabase();
  const server = createApp({ database }).listen(port, host, () => {
    console.log(`바람상점 개발 서버가 http://${host}:${port} 에서 실행 중입니다.`);
  });

  server.on("error", (error) => {
    database.close();
    console.error("서버 시작 오류", { name: error.name, code: error.code });
    process.exitCode = 1;
  });

  const shutdown = () => {
    server.close(() => database.close());
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
  return server;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  startServer();
}
