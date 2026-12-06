import { afterEach, beforeEach, expect, test, vi } from "vitest";
import nodemailer from "nodemailer";
import { mailAvailable, processMail } from "../src/lib/mail";
import { collectsPublicRequests } from "../src/lib/release";

vi.mock("server-only", () => ({}));
vi.mock("../src/lib/db", () => ({
  db: () => ({ execute: async () => [] }),
}));
vi.mock("../src/lib/release", () => ({
  collectsPublicRequests: vi.fn(),
  isolatedRecette: () => false,
}));
vi.mock("nodemailer", () => ({
  default: { createTransport: vi.fn() },
}));

beforeEach(() => {
  vi.mocked(collectsPublicRequests).mockReturnValue(true);
  vi.stubEnv("SITE_URL", "https://arche.example.test");
  vi.stubEnv("SMTP_HOST", "smtp.example.test");
  vi.stubEnv("SMTP_USER", "compte-fictif");
  vi.stubEnv("SMTP_PASSWORD", "mot-de-passe-fictif");
  vi.stubEnv("MAIL_FROM", "arche@example.test");
});

afterEach(() => {
  vi.unstubAllEnvs();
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

test("laisse la messagerie inactive en aperçu et sur un port non autorisé", async () => {
  vi.stubEnv("SMTP_PORT", "25");
  expect(mailAvailable()).toBe(false);
  vi.stubEnv("SMTP_PORT", "2525");
  vi.mocked(collectsPublicRequests).mockReturnValue(false);
  await expect(processMail()).resolves.toBe(0);
  expect(nodemailer.createTransport).not.toHaveBeenCalled();
});
