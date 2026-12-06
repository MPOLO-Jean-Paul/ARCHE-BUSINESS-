import { afterEach, beforeEach, expect, test, vi } from "vitest";
import nodemailer from "nodemailer";
import { mailAvailable, processMail, sendMailTest } from "../src/lib/mail";
import { collectsPublicRequests } from "../src/lib/release";

const { execute } = vi.hoisted(() => ({ execute: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("../src/lib/db", () => ({ db: () => ({ execute }) }));
vi.mock("../src/lib/release", () => ({
  collectsPublicRequests: vi.fn(),
  isolatedRecette: () => false,
}));
vi.mock("nodemailer", () => ({
  default: { createTransport: vi.fn() },
}));

beforeEach(() => {
  execute.mockReset().mockResolvedValue([]);
  vi.mocked(collectsPublicRequests).mockReturnValue(true);
  vi.stubEnv("RESEND_API_KEY", "");
  vi.stubEnv("SITE_URL", "https://arche.example.test");
  vi.stubEnv("SMTP_HOST", "smtp.example.test");
  vi.stubEnv("SMTP_USER", "compte-fictif");
  vi.stubEnv("SMTP_PASSWORD", "mot-de-passe-fictif");
  vi.stubEnv("MAIL_FROM", "arche@example.test");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test.each([
  { port: 465, secure: true, requireTLS: false },
  { port: 587, secure: false, requireTLS: true },
  { port: 2525, secure: false, requireTLS: true },
])("configure le chiffrement SMTP sur le port $port", async options => {
  vi.stubEnv("SMTP_PORT", String(options.port));
  expect(mailAvailable()).toBe(true);
  await expect(processMail()).resolves.toBe(0);
  expect(nodemailer.createTransport).toHaveBeenCalledWith(expect.objectContaining({
    ...options,
    auth: { user: "compte-fictif", pass: "mot-de-passe-fictif" },
  }));
});

test("en aperçu le test HTTPS n’envoie qu’à l’adresse configurée", async () => {
  vi.stubEnv("RESEND_API_KEY", "cle-fictive");
  vi.mocked(collectsPublicRequests).mockReturnValue(false);
  const fetchMail = vi.fn().mockResolvedValue(Response.json({ id: "test-fictif" }));
  vi.stubGlobal("fetch", fetchMail);

  expect(mailAvailable()).toBe(false);
  await expect(sendMailTest()).resolves.toBe(true);
  expect(fetchMail).toHaveBeenCalledTimes(1);
  const [, request] = fetchMail.mock.calls[0];
  expect(JSON.parse(request.body)).toMatchObject({
    from: "Arche Business <arche@example.test>",
    to: ["arche@example.test"],
    subject: "Test de messagerie Arche Business",
  });
  expect(execute).not.toHaveBeenCalled();
});

test("laisse la messagerie inactive en aperçu et sur un port non autorisé", async () => {
  vi.stubEnv("SMTP_PORT", "25");
  expect(mailAvailable()).toBe(false);
  vi.stubEnv("SMTP_PORT", "2525");
  vi.mocked(collectsPublicRequests).mockReturnValue(false);
  await expect(processMail()).resolves.toBe(0);
  expect(nodemailer.createTransport).not.toHaveBeenCalled();
});

test.each([
  { response: { id: "message-fictif" }, status: 200, sent: 1 },
  { response: { error: "cle invalide" }, status: 403, sent: 0 },
  { response: {}, status: 200, sent: 0 },
])("traite la réponse HTTPS $status, messages confirmés $sent", async example => {
  vi.stubEnv("RESEND_API_KEY", "cle-fictive");
  const fetchMail = vi.fn().mockResolvedValue(Response.json(example.response, { status: example.status }));
  vi.stubGlobal("fetch", fetchMail);
  execute.mockResolvedValueOnce([{
    id: "00000000-0000-4000-8000-000000000001",
    recipient: "destinataire@example.test",
    subject: "Confirmation fictive",
    body: "Message de recette",
    kind: "accuse",
  }]);

  await expect(processMail()).resolves.toBe(example.sent);
  expect(nodemailer.createTransport).not.toHaveBeenCalled();
  expect(fetchMail).toHaveBeenCalledWith("https://api.resend.com/emails", expect.objectContaining({
    method: "POST",
    redirect: "error",
    headers: {
      Authorization: "Bearer cle-fictive",
      "Content-Type": "application/json",
      "Idempotency-Key": "arche/00000000-0000-4000-8000-000000000001",
    },
    body: JSON.stringify({
      from: "Arche Business <arche@example.test>",
      to: ["destinataire@example.test"],
      subject: "Confirmation fictive",
      text: "Message de recette",
    }),
  }));
});
