import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";
import path from "node:path";

const SCREENSHOT_DIR =
  process.env.SS_SCREENSHOT_DIR ??
  "/home/scientistshield/.gemini/antigravity/brain/6dd52fab-0c7c-4431-bea9-b017135a06b9/screenshots";

function attachRuntimeErrorMonitor(page: Page): { errors: string[] } {
  const errors: string[] = [];
  page.on("pageerror", (err) => {
    errors.push(`PageError: ${err.message}`);
  });
  page.on("console", (msg) => {
    if (msg.type() === "error") {
      const text = msg.text();
      // Expected 401/403 network boundary checks during RBAC & unauthenticated redirect tests are intentional
      if (
        text.includes("status of 401") ||
        text.includes("status of 403") ||
        text.includes("Failed to load resource: the server responded with a status of 40")
      ) {
        return;
      }
      errors.push(`ConsoleError: ${text}`);
    }
  });
  return { errors };
}

async function runWcag22AaAudit(page: Page, contextName: string) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    // Exclude embedded cross-origin YouTube iframe internals if present
    .exclude("iframe")
    .analyze();

  const summary = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.slice(0, 3).map((n) => n.html),
  }));

  expect(
    summary,
    `WCAG 2.2 AA violations on ${contextName}: ${JSON.stringify(summary, null, 2)}`,
  ).toEqual([]);
}

async function loginAs(page: Page, role: "admin" | "member") {
  await page.goto("/login");
  const btnTestId = role === "admin" ? "demo-admin-fill-btn" : "demo-member-fill-btn";
  await page.getByTestId(btnTestId).click();
  await page.getByTestId("login-submit-btn").click();
  await page.waitForURL("**/dashboard");
}

test.describe("Scientist Shield Complete Platform Redesign & QA Suite", () => {
  test("1. Landing Page visual elements, Theme engine persistence, Command Palette, SEO, and WCAG 2.2 AA", async ({
    page,
    request,
  }) => {
    const monitor = attachRuntimeErrorMonitor(page);

    // Check SEO robots.txt & sitemap.xml
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.ok()).toBeTruthy();
    const robotsText = await robotsRes.text();
    expect(robotsText).toContain("Disallow: /dashboard");

    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.ok()).toBeTruthy();
    const sitemapText = await sitemapRes.text();
    expect(sitemapText).toContain("https://scientistshield.com/");

    // Force Dark Mode on initial load only (via sessionStorage guard so reload tests real localStorage persistence)
    await page.addInitScript(() => {
      if (!window.sessionStorage.getItem("ss_e2e_seeded_theme")) {
        window.sessionStorage.setItem("ss_e2e_seeded_theme", "1");
        window.localStorage.setItem("scientistshield-theme", "dark");
      }
    });

    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/dark/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Learn.");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Build.");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Evolve.");

    // Verify all 4 Core Module Cards exist
    for (const mod of ["fitness", "programming", "ai", "robotics"]) {
      await expect(page.getByTestId(`landing-module-card-${mod}`)).toBeVisible();
    }

    // Capture Dark Desktop Landing Screenshot
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-landing-dark-desktop.png"),
      fullPage: true,
    });

    // Run WCAG 2.2 AA scan in Dark Mode
    await runWcag22AaAudit(page, "Landing Page (Dark)");

    // Test Platform Overview Modal Dialog & Escape key
    await page.getByTestId("watch-overview-btn").click();
    await expect(
      page.getByRole("dialog", { name: /Scientist Shield — Platform Overview/i }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      page.getByRole("dialog", { name: /Scientist Shield — Platform Overview/i }),
    ).toBeHidden();

    // Test Navbar Modules Dropdown
    await page.getByTestId("navbar-modules-trigger").click();
    await expect(page.getByRole("menu", { name: "Core SaaS Modules" })).toBeVisible();
    await page.keyboard.press("Escape");

    // Test Universal Command Palette (Ctrl+K)
    await page.keyboard.press("Control+k");
    await expect(page.getByTestId("command-palette-modal")).toBeVisible();
    await page.getByTestId("command-palette-input").fill("Robotics");
    await expect(page.getByTestId("command-palette-modal")).toContainText("Robotics Workspace");
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("command-palette-modal")).toBeHidden();

    // Switch to Light Mode via ThemeToggle & verify persistence + WCAG 2.2 AA
    await page.evaluate(() => window.localStorage.removeItem("scientistshield-theme"));
    await page.getByTestId("theme-option-light").first().click();
    await expect(page.locator("html")).not.toHaveClass(/dark/);
    await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "light");

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-landing-light-desktop.png"),
      fullPage: true,
    });

    await runWcag22AaAudit(page, "Landing Page (Light)");

    // Reload to verify zero-flash pre-hydration persistence
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "light");

    // Switch to System Mode
    await page.getByTestId("theme-option-system").first().click();
    await expect(page.locator("html")).toHaveAttribute("data-theme-preference", "system");

    expect(monitor.errors).toEqual([]);
  });

  test("2. Public Pages (/status, /fitness, /login, /register) functional & WCAG 2.2 AA checks", async ({
    page,
  }) => {
    const monitor = attachRuntimeErrorMonitor(page);
    await page.goto("/login");
    await page.getByTestId("theme-option-dark").first().click();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-login-dark-desktop.png"),
      fullPage: true,
    });
    await runWcag22AaAudit(page, "Login Page (Dark)");

    // Test Login Form Validation
    await page.getByTestId("login-submit-btn").click();
    await expect(page.getByText(/valid email/i)).toBeVisible();

    // Register Page
    await page.goto("/register");
    await runWcag22AaAudit(page, "Register Page (Dark)");

    // System Status Page
    await page.goto("/status");
    await expect(
      page.getByRole("heading", { name: /Scientist Shield Platform Status/i }),
    ).toBeVisible();
    await expect(page.getByText("All Systems Operational")).toBeVisible();
    await runWcag22AaAudit(page, "System Status Page (Dark)");

    // Public Fitness Studio Page
    await page.goto("/fitness");
    await expect(page.getByTestId("glo-search-input")).toBeVisible();
    // Drill-down: All Fitness -> Yoga -> Asana
    await page.getByTestId("glo-pill-yoga").click();
    await expect(page.getByRole("heading", { name: "Hatha Yoga" })).toBeVisible();
    await page.getByRole("heading", { name: "Asana", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Beginner" })).toBeVisible();

    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-fitness-public-dark-desktop.png"),
      fullPage: false,
    });
    await runWcag22AaAudit(page, "Public Fitness Showcase (Dark)");

    expect(monitor.errors).toEqual([]);
  });

  test("3. Security, Unauthenticated Redirect & Free-Tier Member Entitlement / RBAC Boundaries", async ({
    page,
  }) => {
    const monitor = attachRuntimeErrorMonitor(page);

    // Unauthenticated access to /dashboard must redirect to /login
    await page.goto("/dashboard");
    await page.waitForURL("**/login");

    // Sign in as Free-Tier Demo Member (2 unlocked: fitness, programming; 2 locked: ai, robotics; role: MEMBER)
    await loginAs(page, "member");
    await expect(page.getByTestId("dashboard-module-card-fitness")).toHaveAttribute(
      "data-entitled",
      "true",
    );
    await expect(page.getByTestId("dashboard-module-card-programming")).toHaveAttribute(
      "data-entitled",
      "true",
    );
    await expect(page.getByTestId("dashboard-module-card-ai")).toHaveAttribute(
      "data-entitled",
      "false",
    );
    await expect(page.getByTestId("dashboard-module-card-robotics")).toHaveAttribute(
      "data-entitled",
      "false",
    );

    // AI Workspace must enforce 403 MODULE_NOT_ENTITLED
    await page.goto("/dashboard/ai");
    await expect(page.getByTestId("ai-entitlement-locked")).toBeVisible();

    // Robotics Workspace must enforce 403 MODULE_NOT_ENTITLED
    await page.goto("/dashboard/robotics");
    await expect(page.getByTestId("robotics-entitlement-locked")).toBeVisible();

    // Admin Panel must enforce RBAC Role Boundary (MEMBER denied)
    await page.goto("/dashboard/admin");
    await expect(page.getByTestId("admin-rbac-denied")).toBeVisible();
    await runWcag22AaAudit(page, "Admin RBAC Denied Boundary");

    expect(monitor.errors).toEqual([]);
  });

  test("4. Full Admin Authenticated Experience across Dashboard, Fitness, Programming, AI, Robotics, Admin & Settings", async ({
    page,
  }) => {
    const monitor = attachRuntimeErrorMonitor(page);

    await loginAs(page, "admin");
    await page.getByTestId("theme-option-dark").first().click();

    // Verify Dashboard Welcome Banner & 4 Entitled Modules
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome back");
    for (const mod of ["fitness", "programming", "ai", "robotics"]) {
      await expect(page.getByTestId(`dashboard-module-card-${mod}`)).toHaveAttribute(
        "data-entitled",
        "true",
      );
    }

    // Capture Dark Desktop Dashboard Screenshot
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-dashboard-dark-desktop.png"),
      fullPage: true,
    });
    await runWcag22AaAudit(page, "Main Dashboard (Dark)");

    // Switch Dashboard to Light Mode, screenshot, and run Axe WCAG 2.2 AA
    await page.getByTestId("theme-option-light").first().click();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-dashboard-light-desktop.png"),
      fullPage: true,
    });
    await runWcag22AaAudit(page, "Main Dashboard (Light)");

    // Switch back to Dark Mode for remaining module screenshots & tests
    await page.getByTestId("theme-option-dark").first().click();

    // Test Collapsible Desktop Sidebar
    await page.getByTestId("sidebar-collapse-btn").click();
    await page.getByTestId("sidebar-collapse-btn").click();

    // Test Fitness Workspace + Deep Link Lesson Studio
    await page.goto("/dashboard/fitness?discipline=YOGA");
    await expect(page.getByRole("heading", { name: "Hatha Yoga" })).toBeVisible();
    for (const name of ["Asana", "Beginner", "Pawanmuktasana", "Part 1 · Joint mobility"]) {
      await page.getByRole("heading", { name, exact: true }).click();
    }
    await expect(page.getByTestId("interactive-lesson-studio")).toBeVisible();
    await expect(page.getByTestId("anatomy-visualizer")).toBeVisible();
    await page.getByTestId("anatomy-tab-organs").click();
    await page.getByTestId("anatomy-tab-chakras").click();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-fitness-lesson-studio-dark.png"),
      fullPage: false,
    });

    // Test Programming Workspace
    await page.goto("/dashboard/programming");
    await expect(
      page.getByRole("heading", { name: /Programming, DSA & Engineering Architecture/i }),
    ).toBeVisible();
    await page.getByRole("button", { name: /Mark Studied|Studied/i }).click();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-programming-dark-desktop.png"),
      fullPage: true,
    });
    await runWcag22AaAudit(page, "Programming Workspace (Dark)");

    // Test AI Workspace (Ingest Sample Protocol + Grounded RAG Chat)
    await page.goto("/dashboard/ai");
    await expect(
      page.getByRole("heading", { name: /Artificial Intelligence & Knowledge RAG/i }),
    ).toBeVisible();
    await page.getByRole("button", { name: /Load Sample Protocol/i }).click();
    await page.getByRole("button", { name: /Ingest into MinIO \+ pgvector/i }).click();
    await expect(page.getByText(/Ingested/i)).toBeVisible({ timeout: 20_000 });
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-ai-rag-dark-desktop.png"),
      fullPage: true,
    });
    await runWcag22AaAudit(page, "AI RAG Workspace (Dark)");

    // Test Robotics Workspace (Interactive 2-DOF Kinematics Sim)
    await page.goto("/dashboard/robotics");
    await expect(
      page.getByRole("heading", { name: /Robotics, Kinematics & Control Simulation/i }),
    ).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-robotics-dark-desktop.png"),
      fullPage: true,
    });
    await runWcag22AaAudit(page, "Robotics Workspace (Dark)");

    // Test Admin Panel
    await page.goto("/dashboard/admin");
    await expect(
      page.getByRole("heading", {
        name: /Scientist Shield Administration & Content Studio/i,
      }),
    ).toBeVisible();
    await page.getByRole("tab", { name: /Lessons & Media Table/i }).click();
    await expect(page.getByRole("table")).toBeVisible();
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, "after-admin-dark-desktop.png"),
      fullPage: true,
    });
    await runWcag22AaAudit(page, "Admin Panel (Dark)");

    // Test Account Settings & JWT Token Rotation
    await page.goto("/dashboard/settings");
    await expect(
      page.getByRole("heading", { name: /Account, Security & Workspace Preferences/i }),
    ).toBeVisible();
    await page.getByRole("tab", { name: /Security & JWT/i }).click();
    await page.getByRole("button", { name: /Rotate Session Token Pair/i }).click();
    await expect(page.getByText(/Rotated JWT access & refresh token pair/i)).toBeVisible();
    await runWcag22AaAudit(page, "Account Settings (Dark)");

    expect(monitor.errors).toEqual([]);
  });

  test("5. Responsive Viewport Audit across all 9 required widths (320px to 2560px) + Mobile Screenshots", async ({
    page,
  }) => {
    const monitor = attachRuntimeErrorMonitor(page);
    const requiredWidths = [320, 375, 390, 768, 1024, 1280, 1440, 1920, 2560];

    await loginAs(page, "admin");
    await page.getByTestId("theme-option-dark").first().click();

    for (const width of requiredWidths) {
      const height = width < 768 ? 844 : 960;
      await page.setViewportSize({ width, height });

      // Audit Landing Page horizontal overflow
      await page.goto("/");
      const landingOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(landingOverflow, `Horizontal overflow on / at ${width}px`).toBe(false);

      if (width === 390) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "after-landing-dark-mobile-390.png"),
          fullPage: true,
        });
        // Test Public Mobile Menu Drawer
        await page.getByTestId("public-mobile-menu-btn").click();
        await expect(page.getByTestId("public-mobile-drawer")).toBeVisible();
        await page.getByTestId("public-mobile-menu-btn").click();
      }

      // Audit Dashboard horizontal overflow
      await page.goto("/dashboard");
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome back");
      const dashOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      expect(dashOverflow, `Horizontal overflow on /dashboard at ${width}px`).toBe(false);

      if (width === 390) {
        await page.screenshot({
          path: path.join(SCREENSHOT_DIR, "after-dashboard-dark-mobile-390.png"),
          fullPage: true,
        });
        // Test Mobile Workspace Sidebar Drawer
        await page.getByTestId("mobile-sidebar-trigger").click();
        await expect(page.getByTestId("mobile-workspace-drawer")).toBeVisible();
        await page.keyboard.press("Escape");
      }
    }

    expect(monitor.errors).toEqual([]);
  });
});

test("Hatha Yoga navigation, keyboard, responsive layout and real lesson preview", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/fitness?discipline=YOGA");
  const heading = (name: string) => page.getByRole("heading", { name, exact: true });
  await expect(heading("Hatha Yoga")).toBeVisible();
  await expect(heading("Beginner")).toHaveCount(0);
  for (const mode of ["light", "dark", "system"]) {
    await page.getByTestId("theme-option-" + mode).first().click();
    await expect(page.locator("html")).toHaveAttribute("data-theme-preference", mode);
    await page.evaluate(async () => {
      const transitions = document.getAnimations().filter((animation) => animation instanceof CSSTransition);
      await Promise.allSettled(transitions.map((transition) => transition.finished));
    });
    await runWcag22AaAudit(page, "Yoga " + mode);
  }
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth), String(width)).toBe(width);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  const asana = page.getByRole("link", { name: /Explore Asana$/ });
  await asana.focus();
  await page.keyboard.press("Enter");
  await heading("Beginner").click();
  await heading("Pawanmuktasana").click();
  await expect(heading("Part 2 · Abdominal group")).toBeVisible();
  await page.reload();
  await expect(heading("Part 2 · Abdominal group")).toBeVisible();
  await page.goBack();
  await expect(heading("Relaxation")).toBeVisible();
  await page.goForward();
  await heading("Part 1 · Joint mobility").click();
  await expect(page.getByTestId("public-interactive-lesson-studio")).toBeVisible();
  for (const lang of ["hi", "en"]) {
    await page.getByTestId("reader-lang-" + lang).click();
    await expect(page.getByTestId("kindle-speechify-reader")).toContainText(
      lang === "hi" ? "किंडल" : /Kindle/i,
    );
  }
  await page.getByTestId("public-back-to-search-btn").click();
  await expect(heading("Part 3 · Shakti Bandha")).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Yoga navigation" });
  await nav.getByText("Yoga", { exact: true }).click();
  await heading("Mudra").click();
  await heading("आधार").click();
  await expect(heading("वज्रोली/सहजोली मुद्रा").locator("xpath=ancestor::article")).toContainText("Unavailable");
  await nav.getByText("Yoga", { exact: true }).click();
  await heading("Pranayama").click();
  await expect(heading("नाड़ी शोधन")).toBeVisible();
  await expect(heading("Beginner")).toHaveCount(0);
  await nav.getByText("Fitness", { exact: true }).click();
  await page.getByTestId("glo-pill-calisthenics").click();
  await expect(page.locator("[data-testid^='glo-class-card-']").first()).toBeVisible();
  await expect(heading("Hatha Yoga")).toHaveCount(0);
});
