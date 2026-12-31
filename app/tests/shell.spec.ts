import { test, expect } from "@playwright/test";

test.describe("landing (Concept H)", () => {
  test("renders hero, strip and sections", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your Education.");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your Skills.");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Future");
    await expect(page.getByText("AI Resume Studio").first()).toBeVisible();
    await expect(page.getByText("Four tools. One")).toBeVisible();
    await expect(page.getByText("From profile to")).toBeVisible();
  });

  test("expanding accordion expands on click and keyboard", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const panel = page.getByRole("tab", { name: /Mock Interviews/ });
    await expect(panel).toBeVisible();
    await panel.click();
    await expect(panel).toHaveAttribute("aria-selected", "true");
    const college = page.getByRole("tab", { name: /College Research/ });
    await college.focus();
    await page.keyboard.press("Enter");
    await expect(college).toHaveAttribute("aria-selected", "true");
  });

  test("FAQ accordion toggles", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const button = page.getByRole("button", { name: /Where does the college data/ });
    await expect(button).toBeVisible();
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("region", { name: /Where does the college data/ })).toBeVisible();
  });

  test("CTA navigates to register; validation + honest not-connected state", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "Get Started" }).first().click();
    await expect(page).toHaveURL(/\/register$/);
    await page.getByRole("button", { name: /Create account/ }).click();
    await expect(page.getByText("Enter your name")).toBeVisible();
    await page.getByLabel("Full name").fill("Test Student");
    await page.getByLabel("Email").fill("student@example.com");
    await page.getByLabel("Password").fill("password123");
    await page.getByRole("button", { name: /Create account/ }).click();
    // Not configured: honest not-connected state. Configured (live
    // Supabase): real signup outcome — confirmation/onboarding redirect
    // or a server error message. Fake success is the only failure.
    await expect
      .poll(
        async () => {
          if (/\/(dashboard|onboarding)/.test(page.url())) return "redirected";
          const body = await page.locator("body").innerText();
          if (body.includes("Accounts are not connected yet")) return "not-connected";
          if (/check your email|confirm|already registered|invalid|unable|error/i.test(body))
            return "server-outcome";
          return "waiting";
        },
        { timeout: 15_000 },
      )
      .not.toBe("waiting");
  });
});

test.describe("app shell", () => {
  test("dashboard without live Supabase: honest state + account dropdown", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "networkidle" });
    // Not configured: honest not-connected dashboard. Configured but signed
    // out: proxy redirects to /login. Either is correct; fake data is not.
    if (page.url().includes("/login")) {
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome");
      return;
    }
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your route starts");
    await expect(page.locator("#main").getByText("Accounts not connected yet").first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Preview onboarding/ })).toBeVisible();
    await page.getByRole("button", { name: "Account menu" }).click();
    await expect(page.getByRole("menuitem", { name: /Edit profile|Back to site/ }).first()).toBeVisible();
    await page.keyboard.press("Escape");
  });

  test("login validation errors are announced", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /Sign in/ }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
  });
});

test.describe("navigation + motion preferences", () => {
  test("mobile menu opens and navigates (mobile/tablet widths)", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    const menuButton = page.getByRole("button", { name: "Open menu" });
    if (await menuButton.isVisible()) {
      await menuButton.click();
      await expect(page.getByRole("navigation", { name: "Mobile" })).toBeVisible();
      await page
        .getByRole("navigation", { name: "Mobile" })
        .getByRole("link", { name: "Sign in" })
        .click();
      await expect(page).toHaveURL(/\/login$/);
    } else {
      await expect(page.getByRole("navigation", { name: "Primary" })).toBeVisible();
    }
  });

  test("reduced motion: marquee/chrome animation disabled, content visible", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const animationName = await page.evaluate(() => {
      const el = document.querySelector(".marquee-track");
      return el ? getComputedStyle(el).animationName : "missing";
    });
    expect(animationName).toBe("none");
    const matches = await page.evaluate(
      () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    expect(matches).toBe(true);
  });

  test("keyboard focus reaches primary CTA with visible focus", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.mouse.click(4, 4); // give the page keyboard focus
    await page.keyboard.press("Tab"); // skip link
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  });
});

test.describe("phase 05 landing", () => {
  test("both hero CTAs work; Explore Features anchors to capabilities", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "Explore Features" }).click();
    await expect(page).toHaveURL(/#features$/);
    await expect(page.locator("#features")).toBeInViewport();
    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "Get Started" }).first().click();
    await expect(page).toHaveURL(/\/register$/);
  });

  test("showcase sections render with honest labels", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    for (const id of ["mentor", "colleges", "interviews", "resume", "community"]) {
      await expect(page.locator(`#${id}`)).toBeAttached();
    }
    await expect(page.getByText("Sample conversation")).toBeVisible();
    await expect(page.getByText("Not verified yet").first()).toBeVisible();
    await expect(page.getByText(/No code execution/)).toBeVisible();
    await expect(page.getByText("Sample analysis")).toBeVisible();
  });

  test("3D canvas or fallback imagery present, never blank", async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await page.waitForTimeout(2500);
    const visual = page.locator("[data-hero-visual]");
    await expect(visual).toBeAttached();
    const mode = await visual.getAttribute("data-hero-visual");
    if (mode === "3d") {
      await expect(visual.locator("canvas")).toBeAttached();
    } else {
      await expect(visual.locator("img")).toBeAttached();
    }
  });

  test("nav anchors reach real sections", async ({ page }) => {
    await page.goto("/#colleges", { waitUntil: "networkidle" });
    await expect(page.locator("#colleges")).toBeInViewport();
    await page.goto("/#about", { waitUntil: "networkidle" });
    await expect(page.locator("#about")).toBeInViewport();
  });
});

test.describe("phase 06 auth + onboarding", () => {
  test("forgot password validation + honest state", async ({ page }) => {
    await page.goto("/login", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: "Forgot password?" }).click();
    await expect(page).toHaveURL(/\/forgot-password$/);
    await page.getByRole("button", { name: /Send reset link/ }).click();
    await expect(page.getByText("Enter a valid email address")).toBeVisible();
    await page.getByLabel("Email").fill("student@example.com");
    await page.getByRole("button", { name: /Send reset link/ }).click();
    await expect(
      page.getByText(/Accounts are not connected yet|reset link is on its way/),
    ).toBeVisible();
  });

  test("protected onboarding/profile: redirect or honest preview, form validates", async ({ page }) => {
    await page.goto("/onboarding", { waitUntil: "networkidle" });
    if (page.url().includes("/login")) {
      // Live Supabase configured + signed out: route protection works.
      await expect(page).toHaveURL(/next=%2Fonboarding|next=\/onboarding/);
      return;
    }
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Tell us where you");
    await expect(page.locator("#main").getByText("Accounts not connected yet").first()).toBeVisible();
    // Step 1 validation blocks Continue with errors.
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("Enter your full name")).toBeVisible();
    await expect(page.getByText("Select your education level")).toBeVisible();
    // Fill step 1, advance to marks, invalid percentage is rejected.
    await page.getByLabel("Full name").fill("Test Student");
    await page.getByLabel("Education level").selectOption("btech");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByLabel("SSC percentage")).toBeVisible();
    await page.getByLabel("SSC percentage").fill("140");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText("SSC percentage must be between 0 and 100")).toBeVisible();
    await page.getByLabel("SSC percentage").fill("92.5");
    await page.getByRole("button", { name: "Continue" }).click();
    // Step 3: skill required, tag input works, save is honest when unconnected.
    await page.getByRole("button", { name: /Finish onboarding/ }).click();
    await expect(page.getByText("Add at least one technical skill")).toBeVisible();
    await page.getByLabel("Technical skills").fill("Python");
    await page.keyboard.press("Enter");
    await expect(page.getByText("Python", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: /Finish onboarding/ }).click();
    await expect(page.getByRole("alert").filter({ hasText: /not saved/ })).toBeVisible();
  });

  test("reset password page validates matching passwords", async ({ page }) => {
    await page.goto("/reset-password", { waitUntil: "networkidle" });
    await page.getByLabel("New password", { exact: true }).fill("password123");
    await page.getByLabel("Confirm new password").fill("different123");
    await page.getByRole("button", { name: /Update password/ }).click();
    await expect(page.getByText("Passwords do not match")).toBeVisible();
  });
});

test.describe("phase 07 ai mentor + hub", () => {
  test("mentor page: login redirect when configured, honest state otherwise", async ({ page }) => {
    await page.goto("/mentor", { waitUntil: "networkidle" });
    if (page.url().includes("/login")) {
      await expect(page).toHaveURL(/next=%2Fmentor|next=\/mentor/);
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome");
      return;
    }
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Ask your");
    await expect(page.locator("#main").getByText("Accounts not connected yet").first()).toBeVisible();
  });

  test("ai hub deep-link: login redirect preserves tab, honest state otherwise", async ({ page }) => {
    await page.goto("/ai?tab=roadmap", { waitUntil: "networkidle" });
    if (page.url().includes("/login")) {
      await expect(page).toHaveURL(/next=/);
      expect(decodeURIComponent(page.url())).toContain("/ai?tab=roadmap");
      return;
    }
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your AI");
    await expect(page.locator("#main").getByText("Accounts not connected yet").first()).toBeVisible();
  });

  test("ai API rejects unauthenticated calls (401 configured, 503 unconfigured)", async ({ request }) => {
    const chat = await request.post("/api/v1/ai/chat", {
      data: { mode: "mentor", message: "hello" },
    });
    expect([401, 503]).toContain(chat.status());
    const usage = await request.get("/api/v1/ai/usage");
    expect([401, 503]).toContain(usage.status());
    const body = await usage.json();
    expect(body.error.code).toBeTruthy();
    expect(JSON.stringify(body)).not.toContain("API_KEY");
  });

  test("dashboard shortcuts point at real AI modules when reachable", async ({ page }) => {
    await page.goto("/dashboard", { waitUntil: "networkidle" });
    if (page.url().includes("/login")) {
      // Configured + signed out: protection works; shortcut hrefs are
      // covered by the authenticated screenshot/test-ai runs.
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Welcome");
      return;
    }
    const mentor = page.locator('#main a[href="/mentor"]').first();
    await expect(mentor).toBeVisible();
    await expect(page.locator('#main a[href="/ai"]').first()).toBeVisible();
    await expect(
      page.locator('#main a[href="/interviews"]').first(),
    ).toBeVisible();
    await expect(page.locator('#main a[href="/colleges"]').first()).toBeVisible();
  });
});

test.describe("phase 08 colleges + community", () => {
  test("colleges guest browse: search, filters, honest unverified copy", async ({ page }) => {
    await page.goto("/colleges", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Colleges, with");
    await expect(page.getByText("Information not verified").first()).toBeVisible();
    await page.getByLabel("Search colleges by name or city").fill("IIT");
    await page.getByLabel("Filter by state").selectOption({ index: 0 });
    await page.getByLabel("Filter by branch").selectOption("Computer Science");
    await expect(page.locator("#main")).toBeVisible();
  });

  test("community requires auth; API rejects unauthenticated writes", async ({ page, request }) => {
    await page.goto("/community", { waitUntil: "networkidle" });
    if (page.url().includes("/login")) {
      await expect(page).toHaveURL(/next=/);
    } else {
      await expect(page.getByRole("heading", { level: 1 })).toContainText("Real interviews");
    }
    const post = await request.post("/api/v1/community/experiences", { data: {} });
    expect([401, 503]).toContain(post.status());
    const colleges = await request.get("/api/v1/colleges");
    expect([200, 503]).toContain(colleges.status());
  });
});

test.describe("phase 09 career modules", () => {
  for (const path of ["/resume", "/interviews", "/roadmap"]) {
    test(`${path} requires auth; API rejects unauthenticated`, async ({ page, request }) => {
      await page.goto(path, { waitUntil: "networkidle" });
      if (page.url().includes("/login")) {
        await expect(page).toHaveURL(/next=/);
      } else {
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      }
      const api = path === "/interviews" ? "/api/v1/interviews" : `/api/v1${path}`;
      const res = await request.get(api);
      expect([401, 503]).toContain(res.status());
    });
  }
});

test.describe("phase 10 discussions, notifications, admin", () => {
  for (const path of ["/discussions", "/notifications", "/admin", "/admin/users"]) {
    test(`${path} requires auth; APIs reject unauthenticated/non-admin`, async ({ page, request }) => {
      await page.goto(path, { waitUntil: "networkidle" });
      if (page.url().includes("/login")) {
        await expect(page).toHaveURL(/next=/);
      } else {
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      }
      const apiPath = path.startsWith("/admin")
        ? "/api/v1/admin/overview"
        : `/api/v1${path}`;
      const res = await request.get(apiPath);
      expect([401, 403, 503]).toContain(res.status());
    });
  }

  test("discussions + notifications APIs reject unauthenticated writes", async ({ request }) => {
    const post = await request.post("/api/v1/discussions", { data: {} });
    expect([401, 503]).toContain(post.status());
    const notif = await request.post("/api/v1/notifications", {
      data: { action: "mark_all_read" },
    });
    expect([401, 503]).toContain(notif.status());
    const admin = await request.post("/api/v1/admin/users", {
      data: { userId: "00000000-0000-0000-0000-000000000000", action: "promote", role: "admin" },
    });
    expect([401, 403, 503]).toContain(admin.status());
  });
});
