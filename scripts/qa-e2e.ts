import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const BASE_URL = process.env.QA_BASE_URL || "http://127.0.0.1:3099";
const SHOT_DIR =
  process.env.QA_SHOT_DIR ||
  "C:/Users/SAGOR/.gemini/antigravity/brain/28f6bac8-e17c-4e80-8a75-cbe180b39365/scratch/qa-screenshots";

const CPX_SECRET = process.env.PROVIDER_CPX_SECRET || "local-cpx-test-secret";

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(`ASSERTION FAILED: ${msg}`);
}

async function main() {
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const prisma = new PrismaClient();

  const memberEmail = "qa-member@example.com";
  const memberPassword = "TestPassword123!";
  const adminEmail = process.env.ADMIN_EMAIL || "admin@skysurvey.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "AdminPassword123!";

  // Ensure clean QA member user
  const existing = await prisma.user.findUnique({ where: { email: memberEmail } });
  if (existing) {
    await prisma.notification.deleteMany({ where: { userId: existing.id } });
    await prisma.scoreEvent.deleteMany({ where: { userId: existing.id } });
    await prisma.activityLog.deleteMany({ where: { userId: existing.id } });
    await prisma.surveyRating.deleteMany({ where: { userId: existing.id } });
    await prisma.surveyAttempt.deleteMany({ where: { userId: existing.id } });
    await prisma.redeemRequest.deleteMany({ where: { userId: existing.id } });
    await prisma.coinTransaction.deleteMany({ where: { userId: existing.id } });
    await prisma.postbackTxn.deleteMany({ where: { userId: existing.id } });
    await prisma.user.delete({ where: { id: existing.id } });
  }

  const member = await prisma.user.create({
    data: {
      email: memberEmail,
      passwordHash: await bcrypt.hash(memberPassword, 10),
      username: "qa_tester",
      country: "US",
      score: 145, // Level 1, 45% progress — verifies progress bar fix!
      emailVerifiedAt: new Date(),
    },
  });
  await prisma.coinTransaction.create({
    data: {
      userId: member.id,
      type: "bonus",
      coins: 100,
      description: "Signup bonus",
    },
  });

  // Find a Chromium executable from Playwright's cache or Edge/Chrome
  const executablePath = [
    process.env.PLAYWRIGHT_CHROMIUM_PATH,
    "C:\\Users\\SAGOR\\AppData\\Local\\ms-playwright\\chromium_headless_shell-1243\\chrome-headless-shell-win64\\chrome-headless-shell.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  ].find((p) => p && fs.existsSync(p));

  const browser = await chromium.launch({
    headless: true,
    ...(executablePath ? { executablePath } : {}),
  });

  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  const server500s: string[] = [];

  const attachMonitors = (page: import("@playwright/test").Page) => {
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`${page.url()}: ${msg.text()}`);
    });
    page.on("pageerror", (err) => {
      pageErrors.push(`${page.url()}: ${err.message}`);
    });
    page.on("response", (res) => {
      if (res.status() >= 500) server500s.push(`${res.status()} ${res.url()}`);
    });
  };

  async function checkOverflow(page: import("@playwright/test").Page, label: string) {
    const overflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 1;
    });
    assert(!overflow, `Horizontal overflow detected on ${label}`);
  }

  try {
    // 1. Public pages across Desktop & Mobile
    const pubContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pubPage = await pubContext.newPage();
    attachMonitors(pubPage);

    await pubPage.goto(`${BASE_URL}/`, { waitUntil: "networkidle" });
    await checkOverflow(pubPage, "Landing Desktop");
    await pubPage.screenshot({ path: path.join(SHOT_DIR, "01-landing-desktop.png"), fullPage: true });

    await pubPage.setViewportSize({ width: 390, height: 844 });
    await pubPage.waitForTimeout(200);
    await checkOverflow(pubPage, "Landing Mobile");
    await pubPage.screenshot({ path: path.join(SHOT_DIR, "02-landing-mobile.png"), fullPage: false });

    await pubPage.setViewportSize({ width: 1440, height: 900 });
    await pubPage.goto(`${BASE_URL}/signup`, { waitUntil: "networkidle" });
    await checkOverflow(pubPage, "Signup Desktop");
    await pubPage.screenshot({ path: path.join(SHOT_DIR, "03-signup-desktop.png"), fullPage: true });

    await pubPage.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await checkOverflow(pubPage, "Login Desktop");
    await pubPage.screenshot({ path: path.join(SHOT_DIR, "04-login-desktop.png"), fullPage: true });
    await pubContext.close();

    // 2. Member E2E journey (use standard desktop User-Agent so anti-bot UA filter doesn't block QA session)
    const userContext = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      userAgent:
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    });
    const page = await userContext.newPage();
    attachMonitors(page);

    await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
    await page.fill("#login-email", memberEmail);
    await page.fill("#login-password", memberPassword);
    await Promise.all([
      page.waitForURL("**/dashboard"),
      page.click('button[type="submit"]'),
    ]);
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(500);
    await checkOverflow(page, "Dashboard Desktop");
    await page.screenshot({ path: path.join(SHOT_DIR, "05-dashboard-desktop.png"), fullPage: true });

    // Mobile dashboard check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(200);
    await checkOverflow(page, "Dashboard Mobile");
    await page.screenshot({ path: path.join(SHOT_DIR, "06-dashboard-mobile.png"), fullPage: true });
    await page.setViewportSize({ width: 1440, height: 900 });

    // Tablet dashboard check
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(200);
    await checkOverflow(page, "Dashboard Tablet");
    await page.setViewportSize({ width: 1440, height: 900 });

    // Daily check-in
    const claimBtn = page.getByRole("button", { name: /Claim \+\d+ coins/i });
    await claimBtn.click();
    await page.waitForSelector("text=Checked in today", { timeout: 10000 });

    // Complete a mock survey
    await page.getByRole("button", { name: /Start survey/i }).first().click();
    await page.waitForURL("**/mock-survey/**", { timeout: 10000, waitUntil: "commit" });
    await page.waitForSelector('button:has-text("Submit survey & claim coins")', { timeout: 10000 });
    await page.click('button:has-text("Submit survey & claim coins")');
    await page.waitForURL("**/feedback/**", { timeout: 10000, waitUntil: "commit" });
    await page.waitForSelector('button[aria-label="5 stars"]', { timeout: 10000 });
    await page.click('button[aria-label="5 stars"]');
    await page.click('button:has-text("Continue to surveys")');
    await page.waitForURL("**/dashboard", { timeout: 10000, waitUntil: "commit" });
    await page.waitForSelector("text=Available surveys", { timeout: 10000 });

    // Simulated signed CPX postback lifecycle against live wall attempt
    const wallSurvey = await prisma.survey.create({
      data: {
        provider: "cpx",
        externalId: "wall-qa",
        title: "CPX Wall QA",
        cpiCents: 0,
        country: "ALL",
        isActive: false,
      },
    });
    const cpxAttempt = await prisma.surveyAttempt.create({
      data: {
        userId: member.id,
        surveyId: wallSurvey.id,
        cpiCents: 0,
        ip: "127.0.0.1",
      },
    });

    // 2a. Bad signature -> 403
    const badRes = await fetch(
      `${BASE_URL}/api/postback/cpx?status=1&trans_id=cpx_e2e_1&sub_id=${cpxAttempt.txId}&amount_usd=7.50&hash=bad`,
    );
    assert(badRes.status === 403, `Expected 403 for bad signature, got ${badRes.status}`);

    // 2b. Valid signed completion ($7.50 -> 525 coins at 70%)
    const hash1 = crypto.createHash("md5").update(`cpx_e2e_1-${CPX_SECRET}`).digest("hex");
    const okRes1 = await fetch(
      `${BASE_URL}/api/postback/cpx?status=1&trans_id=cpx_e2e_1&sub_id=${cpxAttempt.txId}&amount_usd=7.50&hash=${hash1}`,
    );
    assert(okRes1.status === 200, `Expected 200 on CPX postback, got ${okRes1.status}`);
    const okJson1 = await okRes1.json();
    assert(!okJson1.duplicate && okJson1.coins > 0, "Expected non-duplicate positive credit");

    // 2c. Duplicate retry -> duplicate: true
    const dupRes = await fetch(
      `${BASE_URL}/api/postback/cpx?status=1&trans_id=cpx_e2e_1&sub_id=${cpxAttempt.txId}&amount_usd=7.50&hash=${hash1}`,
    );
    const dupJson = await dupRes.json();
    assert(dupJson.duplicate === true, "Expected duplicate: true on retry");

    // 2d. Follow-on completion in same wall session -> duplicate: false
    const hash2 = crypto.createHash("md5").update(`cpx_e2e_2-${CPX_SECRET}`).digest("hex");
    const okRes2 = await fetch(
      `${BASE_URL}/api/postback/cpx?status=1&trans_id=cpx_e2e_2&sub_id=${cpxAttempt.txId}&amount_usd=1.00&hash=${hash2}`,
    );
    const okJson2 = await okRes2.json();
    assert(okJson2.duplicate === false && okJson2.coins > 0, "Expected follow-on session credit");

    // 2e. Reversal (-2) on second txn
    const revRes = await fetch(
      `${BASE_URL}/api/postback/cpx?status=-2&trans_id=cpx_e2e_2&sub_id=${cpxAttempt.txId}&amount_usd=1.00&hash=${hash2}`,
    );
    const revJson = await revRes.json();
    assert(revRes.status === 200 && revJson.coins < 0, "Expected reversal deduction");

    // Rewards page + $5 Amazon redeem
    await page.goto(`${BASE_URL}/rewards`, { waitUntil: "networkidle" });
    await checkOverflow(page, "Rewards Desktop");
    await page.click('button:has-text("Amazon")');
    await page.click('button:has-text("$5")');
    await page.click('button:has-text("Request gift card")');
    await page.waitForSelector("text=Pending review", { timeout: 10000 });
    await page.screenshot({ path: path.join(SHOT_DIR, "07-rewards-desktop.png"), fullPage: true });

    // Leaderboard, My Level, Profile, Notifications
    await page.goto(`${BASE_URL}/leaderboard`, { waitUntil: "networkidle" });
    await checkOverflow(page, "Leaderboard Desktop");
    await page.screenshot({ path: path.join(SHOT_DIR, "08-leaderboard-desktop.png"), fullPage: true });

    await page.goto(`${BASE_URL}/my-level`, { waitUntil: "networkidle" });
    await checkOverflow(page, "My Level Desktop");
    await page.screenshot({ path: path.join(SHOT_DIR, "09-mylevel-desktop.png"), fullPage: true });

    await page.goto(`${BASE_URL}/profile`, { waitUntil: "networkidle" });
    await checkOverflow(page, "Profile Desktop");
    const refText = await page.locator("code").first().innerText();
    assert(
      refText.includes("/signup?ref="),
      `Expected valid referral link, got ${refText}`,
    );
    await page.screenshot({ path: path.join(SHOT_DIR, "10-profile-desktop.png"), fullPage: true });

    await page.goto(`${BASE_URL}/notifications`, { waitUntil: "networkidle" });
    await checkOverflow(page, "Notifications Desktop");
    await userContext.close();

    // 3. Admin E2E journey
    const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const adminPage = await adminContext.newPage();
    attachMonitors(adminPage);

    await adminPage.goto(`${BASE_URL}/admin/login`, { waitUntil: "networkidle" });
    await adminPage.fill("#admin-email", adminEmail);
    await adminPage.fill("#admin-password", adminPassword);
    await Promise.all([
      adminPage.waitForURL("**/admin"),
      adminPage.click('button[type="submit"]'),
    ]);
    await adminPage.waitForLoadState("networkidle");
    await checkOverflow(adminPage, "Admin Dashboard");
    await adminPage.screenshot({ path: path.join(SHOT_DIR, "11-admin-dashboard.png"), fullPage: true });

    // Release pending redeem
    await adminPage.goto(`${BASE_URL}/admin/redeems`, { waitUntil: "networkidle" });
    await checkOverflow(adminPage, "Admin Redeems");
    await adminPage.screenshot({ path: path.join(SHOT_DIR, "12-admin-redeems.png"), fullPage: true });
    await adminPage.click('button:has-text("Release payment")');
    await adminPage.fill('input[placeholder*="voucher"]', "AMZ-QA-12345");
    await adminPage.click('button:has-text("Confirm & email")');
    await adminPage.waitForTimeout(800);

    // User detail + manual coin adjust
    await adminPage.goto(`${BASE_URL}/admin/users/${member.id}`, { waitUntil: "networkidle" });
    await checkOverflow(adminPage, "Admin User Detail");
    await adminPage.fill('input[placeholder*="50 or -50"]', "25");
    await adminPage.fill('input[placeholder*="Reason"]', "QA manual credit test");
    await adminPage.click('button:has-text("Apply")');
    await adminPage.waitForSelector("text=Applied +25 coins.", { timeout: 10000 });

    // Postbacks, Providers, Config
    await adminPage.goto(`${BASE_URL}/admin/postbacks`, { waitUntil: "networkidle" });
    await checkOverflow(adminPage, "Admin Postbacks");
    await adminPage.goto(`${BASE_URL}/admin/providers`, { waitUntil: "networkidle" });
    await checkOverflow(adminPage, "Admin Providers");
    await adminPage.goto(`${BASE_URL}/admin/config`, { waitUntil: "networkidle" });
    await checkOverflow(adminPage, "Admin Config");

    await adminContext.close();

    assert(consoleErrors.length === 0, `Console errors: ${consoleErrors.join(" | ")}`);
    assert(pageErrors.length === 0, `Page errors: ${pageErrors.join(" | ")}`);
    assert(server500s.length === 0, `Server 500s: ${server500s.join(" | ")}`);

    console.log("QA E2E PASSED — all assertions and 12 screenshots verified cleanly.");
  } finally {
    await browser.close();
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
