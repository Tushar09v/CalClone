import {
  createHmac,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

const AUTH_COOKIE_NAME = "cal_auth";
const AUTH_SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000;
const DEV_FALLBACK_AUTH_SECRET = "dev-insecure-auth-secret-change-me";

function getAuthSecret() {
  const configuredSecret = process.env.AUTH_SECRET?.trim();

  if (configuredSecret) {
    return configuredSecret;
  }

  if (process.env.NODE_ENV === "production") {
    throw new Error("AUTH_SECRET must be set in production.");
  }

  return DEV_FALLBACK_AUTH_SECRET;
}

function signValue(value) {
  return createHmac("sha256", getAuthSecret())
    .update(value)
    .digest("base64url");
}

function serializeCookie(name, value, options = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`];

  if (options.maxAge !== undefined) {
    parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge / 1000))}`);
  }

  if (options.path) {
    parts.push(`Path=${options.path}`);
  }

  if (options.httpOnly) {
    parts.push("HttpOnly");
  }

  if (options.sameSite) {
    parts.push(`SameSite=${options.sameSite}`);
  }

  if (options.secure) {
    parts.push("Secure");
  }

  return parts.join("; ");
}

function parseCookies(cookieHeader) {
  if (typeof cookieHeader !== "string" || cookieHeader.trim() === "") {
    return {};
  }

  return cookieHeader.split(";").reduce((cookies, part) => {
    const [name, ...rest] = part.trim().split("=");

    if (!name) {
      return cookies;
    }

    cookies[name] = decodeURIComponent(rest.join("="));
    return cookies;
  }, {});
}

function getCookieOptions() {
  const isProduction = process.env.NODE_ENV === "production";

  return {
    httpOnly: true,
    maxAge: AUTH_SESSION_DURATION_MS,
    path: "/",
    sameSite: isProduction ? "None" : "Lax",
    secure: isProduction,
  };
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, 64).toString("hex");

  return `${salt}:${derivedKey}`;
}

export function verifyPassword(password, passwordHash) {
  if (typeof passwordHash !== "string" || !passwordHash.includes(":")) {
    return false;
  }

  const [salt, storedHash] = passwordHash.split(":");

  if (!salt || !storedHash) {
    return false;
  }

  const derivedKey = scryptSync(password, salt, 64).toString("hex");
  const storedBuffer = Buffer.from(storedHash, "hex");
  const derivedBuffer = Buffer.from(derivedKey, "hex");

  if (storedBuffer.length !== derivedBuffer.length) {
    return false;
  }

  return timingSafeEqual(storedBuffer, derivedBuffer);
}

export function createAuthToken(userId) {
  const payload = Buffer.from(
    JSON.stringify({
      sub: userId,
      exp: Date.now() + AUTH_SESSION_DURATION_MS,
    })
  ).toString("base64url");
  const signature = signValue(payload);

  return `${payload}.${signature}`;
}

export function verifyAuthToken(token) {
  if (typeof token !== "string" || token.trim() === "") {
    return null;
  }

  const [payload, signature] = token.split(".");

  if (!payload || !signature) {
    return null;
  }

  const expectedSignature = signValue(payload);
  const signatureBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (
    signatureBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(signatureBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const parsedPayload = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    );
    const userId = Number.parseInt(parsedPayload?.sub, 10);
    const expiresAt = Number(parsedPayload?.exp);

    if (
      !Number.isInteger(userId) ||
      userId <= 0 ||
      !Number.isFinite(expiresAt) ||
      expiresAt <= Date.now()
    ) {
      return null;
    }

    return {
      userId,
      expiresAt,
    };
  } catch (_error) {
    return null;
  }
}

export function getAuthTokenFromRequest(req) {
  const cookies = parseCookies(req.headers.cookie);

  return cookies[AUTH_COOKIE_NAME] || null;
}

export function setAuthCookie(res, token) {
  res.setHeader("Set-Cookie", serializeCookie(AUTH_COOKIE_NAME, token, getCookieOptions()));
}

export function clearAuthCookie(res) {
  res.setHeader(
    "Set-Cookie",
    serializeCookie(AUTH_COOKIE_NAME, "", {
      ...getCookieOptions(),
      maxAge: 0,
    })
  );
}

export default {
  hashPassword,
  verifyPassword,
  createAuthToken,
  verifyAuthToken,
  getAuthTokenFromRequest,
  setAuthCookie,
  clearAuthCookie,
};
