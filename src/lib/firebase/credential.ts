import { createSign } from "node:crypto";

import type { Credential } from "firebase-admin/app";

const TOKEN_URL = "https://oauth2.googleapis.com/token";
/** What the Admin SDK's own credential asks for that signing people in needs. */
const SCOPE = [
  "https://www.googleapis.com/auth/cloud-platform",
  "https://www.googleapis.com/auth/identitytoolkit",
  "https://www.googleapis.com/auth/userinfo.email",
].join(" ");
const TOKEN_SECONDS = 60 * 60;
const TIMEOUT_MS = 10_000;

const encoded = (part: object) => Buffer.from(JSON.stringify(part)).toString("base64url");

/** The signed request a service account trades for an access token. */
function assertion({ clientEmail, privateKey }: ServiceAccountKey, now: number): string {
  const unsigned = `${encoded({ alg: "RS256", typ: "JWT" })}.${encoded({
    iss: clientEmail,
    scope: SCOPE,
    aud: TOKEN_URL,
    iat: now,
    exp: now + TOKEN_SECONDS,
  })}`;
  return `${unsigned}.${createSign("RSA-SHA256").update(unsigned).sign(privateKey, "base64url")}`;
}

export interface ServiceAccountKey {
  clientEmail: string;
  privateKey: string;
}

/**
 * A service account for the Admin SDK that asks Google for its access token
 * with `fetch`. The SDK's own `cert()` does it through google-auth-library,
 * which finds no token in Google's answer in the build for Cloudflare, so
 * nobody could sign in. The SDK keeps the token until it is about to expire.
 */
export function serviceAccount(key: ServiceAccountKey): Credential {
  return {
    async getAccessToken() {
      const response = await fetch(TOKEN_URL, {
        method: "POST",
        body: new URLSearchParams({
          grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
          assertion: assertion(key, Math.floor(Date.now() / 1000)),
        }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      const answer = (await response.json()) as {
        access_token?: string;
        expires_in?: number;
        error?: string;
        error_description?: string;
      };
      if (!response.ok || !answer.access_token || !answer.expires_in) {
        throw new Error(
          `Google gave no access token (${response.status}): ${answer.error_description ?? answer.error ?? "no reason given"}`
        );
      }
      return { access_token: answer.access_token, expires_in: answer.expires_in };
    },
  };
}
