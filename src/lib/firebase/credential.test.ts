import { afterEach, describe, expect, test } from "bun:test";
import { createVerify, generateKeyPairSync } from "node:crypto";

import { serviceAccount } from "./credential";

const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
const account = serviceAccount({ clientEmail: "shop@example.iam.gserviceaccount.com", privateKey });

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});
let sent: { url: string; body: URLSearchParams };
function googleAnswers(status: number, answer: object) {
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    sent = { url, body: init.body as URLSearchParams };
    return Response.json(answer, { status });
  }) as unknown as typeof fetch;
}

describe("the service account", () => {
  test("trades a request signed with its key for an access token", async () => {
    googleAnswers(200, { access_token: "token", expires_in: 3599, token_type: "Bearer" });
    expect(await account.getAccessToken()).toEqual({ access_token: "token", expires_in: 3599 });

    expect(sent.url).toBe("https://oauth2.googleapis.com/token");
    expect(sent.body.get("grant_type")).toBe("urn:ietf:params:oauth:grant-type:jwt-bearer");
    const [header, claims, signature] = sent.body.get("assertion")!.split(".");
    expect(createVerify("RSA-SHA256").update(`${header}.${claims}`).verify(publicKey, signature, "base64url")).toBe(true);
    const { iss, aud, iat, exp } = JSON.parse(Buffer.from(claims, "base64url").toString());
    expect({ iss, aud, seconds: exp - iat }).toEqual({
      iss: "shop@example.iam.gserviceaccount.com",
      aud: "https://oauth2.googleapis.com/token",
      seconds: 3600,
    });
  });

  test("says why Google refused, without the key", async () => {
    googleAnswers(400, { error: "invalid_grant", error_description: "Invalid JWT Signature." });
    expect(account.getAccessToken()).rejects.toThrow("Google gave no access token (400): Invalid JWT Signature.");
  });

  test("an answer without a token is an error, not a sign-in", async () => {
    googleAnswers(200, {});
    expect(account.getAccessToken()).rejects.toThrow("Google gave no access token (200)");
  });
});
