import { chromium, expect } from "@playwright/test";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApplication } from "../server/index.mjs";

mkdirSync("artifacts", { recursive: true });
const dataDir = mkdtempSync(join(tmpdir(), "portfolio-browser-"));
const application = await createApplication({ dataDir, production: true });
await new Promise((done) => application.server.listen(0, "127.0.0.1", done));
const base = `http://127.0.0.1:${application.server.address().port}`;
const browser = await chromium.launch({ args: ["--no-sandbox"] });
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
const pass = (message) => console.log(`PASS ${message}`);
try {
  await page.goto(base, { waitUntil: "networkidle" });
  await expect(page.locator(".page-loader")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Karan");
  await expect(page.locator(".contact-email")).toHaveCount(0);
  await expect(page.locator(".hero-location")).toHaveCount(0);
  for (const image of await page.locator(".hero-lanyard img").all()) {
    await expect
      .poll(() => image.evaluate((element) => element.naturalWidth))
      .toBeGreaterThan(0);
  }
  await expect(
    page.locator('.hero-socials a[aria-label="GitHub"]'),
  ).toHaveAttribute("href", "https://github.com/karan-panday");
  await expect(
    page.locator('.hero-socials a[aria-label="LinkedIn"]'),
  ).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/karan-panday-334562432/",
  );
  await expect(
    page.locator('.hero-socials a[aria-label="Figma"]'),
  ).toHaveAttribute(
    "href",
    "https://www.figma.com/design/CIw9vAsVboBD9N0mrNuctI/lab?node-id=0-1&p=f&t=9Bh5B9EO1XUXpESo-0",
  );
  await expect(
    page.locator('.footer-social a[href="https://github.com/karan-panday"]'),
  ).toHaveCount(1);
  await expect(
    page.locator(
      '.footer-social a[href="https://www.linkedin.com/in/karan-panday-334562432/"]',
    ),
  ).toHaveCount(1);
  await expect(
    page.locator(
      '.footer-social a[href="https://www.figma.com/design/CIw9vAsVboBD9N0mrNuctI/lab?node-id=0-1&p=f&t=9Bh5B9EO1XUXpESo-0"]',
    ),
  ).toHaveCount(1);
  await expect(
    page.getByRole("link", { name: "Explore My Designs" }),
  ).toHaveAttribute("target", "_blank");
  await expect(
    page.getByRole("link", { name: "Explore My Designs" }),
  ).toHaveAttribute("rel", "noopener noreferrer");
  await expect(
    page.locator('.hero-socials a[aria-label="Instagram"]'),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Explore my work" }).click();
  await expect(page.locator(".project-image img")).toHaveCount(0);
  await page.getByRole("tab", { name: "Cybersecurity Awareness" }).click();
  await expect(page.locator(".project-card")).toHaveCount(2);
  await page.getByRole("tab", { name: "All projects" }).click();
  await expect(page.locator(".project-card")).toHaveCount(4);
  await page.locator(".project-card").first().click();
  await expect(page).toHaveURL(/\/projects\/phishguard-academy$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "PhishGuard Academy",
  );
  await expect(page.locator(".detail-story")).toContainText(
    "interactive scenarios",
  );
  await expect(page.locator(".detail-cover")).toHaveCount(0);
  await page.getByRole("link", { name: "Back to selected work" }).click();
  await expect(page).toHaveURL(/\/#projects$/);
  for (const project of [
    {
      slug: "phishguard-academy",
      title: "PhishGuard Academy",
      detail: "progress tracking",
    },
    {
      slug: "phishingshield-ai",
      title: "PhishingShield AI",
      detail: "phishing threats",
    },
    {
      slug: "free-fire-intra-college-lan-tournament",
      title: "Free Fire Intra College LAN Tournament",
      detail: "192 players",
      role: "Main Organizer",
    },
    {
      slug: "personal-portfolio-website",
      title: "Personal Portfolio",
      detail: "design interests",
    },
  ]) {
    await page.goto(`${base}/projects/${project.slug}`, {
      waitUntil: "networkidle",
    });
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      project.title,
    );
    await expect(page.locator(".detail-story")).toContainText(project.detail);
    if (project.role)
      await expect(page.locator(".detail-facts")).toContainText(project.role);
    if (project.slug === "phishingshield-ai") {
      const liveLink = page.getByRole("link", { name: "Visit live project" });
      await expect(liveLink).toHaveAttribute(
        "href",
        "https://getphishingshield.vercel.app/",
      );
      await expect(liveLink).toHaveAttribute("target", "_blank");
    }
    if (project.slug === "personal-portfolio-website") {
      await expect(
        page.getByRole("link", { name: "Visit live project" }),
      ).toHaveAttribute("href", "https://www.karanpanday.com.np");
    }
  }
  await page.goto(base, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: "Explore my work" }).click();
  await page.waitForTimeout(700);
  await page.getByRole("button", { name: /Event Organization/ }).click();
  await expect(
    page.getByRole("button", { name: /Event Organization/ }),
  ).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  pass(
    "Navigation, project filters, all direct project routes, project details, and theme",
  );

  await page.locator('input[name="name"]').fill("Browser Test Visitor");
  await page.locator('input[name="email"]').fill("browser@example.com");
  await page
    .locator('textarea[name="message"]')
    .fill(
      "Hello from the browser integration test. I would like to discuss a project.",
    );
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Your message is on its way." }),
  ).toBeVisible();
  pass("Contact form stores a real message");

  await page.goto(`${base}/admin`, { waitUntil: "networkidle" });
  await page.getByLabel("Username", { exact: true }).fill("admin");
  await page.getByLabel("Password", { exact: true }).fill("admin");
  await page.getByRole("button", { name: "Enter the studio" }).click();
  await expect(
    page.getByRole("heading", { name: "Hello, Karan." }),
  ).toBeVisible();
  await page.screenshot({ path: "artifacts/admin-dashboard.png" });
  pass("Basic admin/admin login opens the dashboard directly");
  await page.getByRole("button", { name: "Security", exact: true }).click();
  await page.getByLabel("Current password", { exact: true }).fill("admin");
  await page
    .getByLabel("New password", { exact: true })
    .fill("StudioBrowser2026!");
  await page
    .getByLabel("Confirm new password", { exact: true })
    .fill("StudioBrowser2026!");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByRole("status")).toContainText("Password updated");
  pass("Password can still be changed securely from the Security settings");

  await page.getByRole("button", { name: "My profile", exact: true }).click();
  await page.getByLabel("Full name", { exact: true }).fill("Dimas Pratama");
  await page.getByLabel("First name", { exact: true }).fill("Dimas");
  await page.getByLabel("Wordmark / brand", { exact: false }).fill("dimas");
  await page
    .getByLabel("Upload profile photo", { exact: true })
    .setInputFiles("public/images/portrait.webp");
  await expect(
    page.getByLabel("Profile photo URL", { exact: true }),
  ).toHaveValue(/^\/uploads\/.+\.webp$/);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByRole("status")).toContainText("Changes saved");
  const visitor = await browser.newContext({
    viewport: { width: 1440, height: 1000 },
    reducedMotion: "reduce",
  });
  const publicPage = await visitor.newPage();
  await publicPage.goto(base, { waitUntil: "networkidle" });
  await expect(publicPage.getByRole("heading", { level: 1 })).toContainText(
    "Dimas",
  );
  await expect(
    publicPage.locator(".hero-lanyard .portrait-original"),
  ).toHaveAttribute("src", /^\/uploads\//);
  await visitor.close();
  pass(
    "Profile and optimized uploaded image are visible in a separate visitor session",
  );

  await page
    .getByRole("button", { name: "Skills & services", exact: true })
    .click();
  await page.getByRole("button", { name: "Add skill or interest" }).click();
  await page.getByLabel("Skill or interest").last().fill("Brand Systems");
  await page
    .getByLabel("Description", { exact: true })
    .last()
    .fill("A clear design system for your brand.");
  await page
    .getByLabel("Tools and technologies")
    .last()
    .fill("Figma, Strategy");
  await page.getByRole("button", { name: "Move Brand Systems up" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("button", { name: "Save changes" }),
  ).toBeDisabled();
  let latest = await (await fetch(`${base}/api/content`)).json();
  if (latest.skills[2].title !== "Brand Systems")
    throw new Error("Skill reordering was not persisted");
  await page.getByRole("button", { name: "Remove Brand Systems" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("button", { name: "Save changes" }),
  ).toBeDisabled();
  pass("Skills can be created, edited, reordered, deleted, and persisted");

  await page.getByRole("button", { name: "Page content", exact: true }).click();
  await page
    .getByLabel("Footer: short note", { exact: true })
    .fill("A thoughtful browser-tested portfolio.");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("button", { name: "Save changes" }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Contact & links", exact: true })
    .click();
  await page
    .getByLabel("Contact email", { exact: true })
    .fill("dimas@example.com");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(
    page.getByRole("button", { name: "Save changes" }),
  ).toBeDisabled();
  latest = await (await fetch(`${base}/api/content`)).json();
  if (
    latest.profile.email !== "dimas@example.com" ||
    latest.pages.footerNote !== "A thoughtful browser-tested portfolio."
  )
    throw new Error("Page and contact changes were not persisted");
  pass("Page copy and contact configuration are saved globally");

  await page.getByRole("button", { name: "Projects", exact: true }).click();
  await page.getByRole("button", { name: "Add project" }).click();
  let dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Project title", { exact: true })
    .fill("Browser Integration Project");
  await dialog
    .getByLabel("Short summary", { exact: true })
    .fill("A complete browser-tested project.");
  await dialog
    .getByLabel("Project description", { exact: true })
    .fill(
      "This project was created from the real admin interface and stored in SQLite.",
    );
  await dialog
    .getByLabel("Upload project cover", { exact: true })
    .setInputFiles("public/images/project-forma.webp");
  await expect(
    dialog.getByLabel("Cover image URL (optional)", { exact: true }),
  ).toHaveValue(/^\/uploads\/.+\.webp$/);
  await dialog
    .getByLabel("Project gallery (optional)", { exact: false })
    .fill("/images/interior.webp");
  await dialog.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  let tile = page
    .locator(".admin-project-tile")
    .filter({ hasText: "Browser Integration Project" });
  await expect(tile).toBeVisible();
  await tile.getByRole("button", { name: "Edit project" }).click();
  dialog = page.getByRole("dialog");
  await dialog
    .getByLabel("Project title", { exact: true })
    .fill("Browser Integration Project Edited");
  await dialog.getByRole("button", { name: "Save project" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  tile = page
    .locator(".admin-project-tile")
    .filter({ hasText: "Browser Integration Project Edited" });
  await expect(tile).toBeVisible();
  await tile
    .getByRole("button", {
      name: "Delete Browser Integration Project Edited",
      exact: true,
    })
    .click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Delete project", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".admin-project-tile")).toHaveCount(4);
  pass(
    "Projects can be created, given uploaded covers and galleries, edited, and deleted",
  );

  await page.getByRole("button", { name: /Inbox/ }).click();
  await page
    .locator(".inbox-message")
    .filter({ hasText: "Browser Test Visitor" })
    .click();
  await expect(page.locator(".inbox-detail")).toContainText(
    "Hello from the browser integration test.",
  );
  await expect(
    page.getByRole("link", { name: "Reply by email" }),
  ).toHaveAttribute("href", /^mailto:browser@example.com/);
  await page.screenshot({ path: "artifacts/admin-inbox.png" });
  pass(
    "The contact submission reaches the admin inbox and can be read and replied to",
  );

  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open studio navigation" }).click();
  await expect(page.locator(".admin-sidebar")).toHaveClass(/open/);
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Hello, Dimas." }),
  ).toBeVisible();
  await expect(page.locator(".admin-sidebar")).not.toHaveClass(/open/);
  await page.waitForTimeout(350);
  await page.screenshot({ path: "artifacts/admin-mobile.png" });
  await page.goto(base, { waitUntil: "networkidle" });
  await expect(page.locator(".page-loader")).toHaveCount(0);
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "02 About" })
    .click();
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await page.waitForTimeout(1200);
  if (
    await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)
  )
    throw new Error("Mobile layout overflows horizontally");
  pass("Mobile admin navigation, animated public menu, and responsive layout");

  const reduced = await browser.newContext({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const reducedPage = await reduced.newPage();
  await reducedPage.goto(base, { waitUntil: "networkidle" });
  await expect(reducedPage.locator(".page-loader")).toHaveCount(0);
  await expect(reducedPage.locator(".hero-words")).toHaveCSS("opacity", "1");
  await reducedPage.locator("#contact").scrollIntoViewIfNeeded();
  await expect(reducedPage.locator(".contact-copy")).toBeVisible();
  await reduced.close();
  pass("Reduced-motion visitors receive visible content and native scrolling");
  if (errors.length)
    throw new Error(`Browser runtime errors: ${errors.join("; ")}`);
  pass("No browser runtime errors in the complete production workflow");
} catch (error) {
  await page.screenshot({
    path: "artifacts/browser-test-failure.png",
    fullPage: true,
  });
  console.error(error);
  process.exitCode = 1;
} finally {
  await browser.close();
  await application.close();
  rmSync(dataDir, { recursive: true, force: true });
}
