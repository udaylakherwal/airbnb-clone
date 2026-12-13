import { expect, test, type Page } from "@playwright/test";

function futureIso(daysFromNow: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + daysFromNow);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function assertNoHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(overflow).toBe(false);
}

test.describe("Airbnb Clone Fullstack E2E Verification", () => {
  test("Explore homepage, search, filters, map, pagination, and 404 page", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    const serverErrors: string[] = [];

    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });
    page.on("response", (res) => {
      const url = res.url();
      if (
        res.status() >= 500 ||
        (res.status() >= 400 &&
          !url.includes("/api/auth/me") &&
          !url.includes("/nonexistent-route-check"))
      ) {
        serverErrors.push(`${res.status()} ${url}`);
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    await expect(page.getByText(/18 stays available/i)).toBeVisible();
    await expect(page.locator("article")).toHaveCount(12);

    // Verify all visible listing images loaded cleanly
    const brokenImages = await page.evaluate(() => {
      const imgs = Array.from(document.querySelectorAll("img"));
      return imgs
        .filter((img) => img.complete && img.naturalWidth === 0)
        .map((img) => img.src);
    });
    expect(brokenImages).toEqual([]);

    // Category filter: Cabins
    await page.getByRole("button", { name: "Cabins" }).click();
    await expect(page.getByText(/\b\d+ stays? available/i)).toBeVisible();
    await expect(page.getByText(/Aspen, United States/i).first()).toBeVisible();

    // Reset to All stays
    await page.getByRole("button", { name: "All stays" }).click();
    await expect(page.getByText(/18 stays available/i)).toBeVisible();

    // Search Pill: Kyoto
    await page.getByRole("button", { name: "Anywhere" }).click();
    await page.getByPlaceholder(/Search destinations/i).fill("Kyoto");
    await page.getByRole("button", { name: "Search", exact: true }).click();
    await expect(page.getByText(/1 stay available/i)).toBeVisible();
    await expect(page.getByText(/Kyoto, Japan/i)).toBeVisible();

    // Clear all chips
    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page.getByText(/18 stays available/i)).toBeVisible();

    // Filters Modal
    await page.getByRole("button", { name: /Filters/i }).click();
    await page.getByPlaceholder("100").fill("500");
    await page.getByRole("button", { name: "Show stays" }).click();
    await expect(page.getByText(/6 stays available/i)).toBeVisible();
    await page.getByRole("button", { name: "Clear all" }).click();

    // Interactive Map Toggle
    await page.getByRole("button", { name: /Show map/i }).click();
    await expect(page.locator(".leaflet-container")).toBeVisible();
    await page.getByRole("button", { name: /Show list/i }).click();

    // Pagination to Page 2
    await page.getByRole("button", { name: "2", exact: true }).click();
    await expect(page.locator("article")).toHaveCount(6);
    await page.getByRole("button", { name: "1", exact: true }).click();

    // Assert zero errors before intentionally testing 404 page
    expect(serverErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);

    // Custom 404 Not Found Page
    await page.goto("/nonexistent-route-check");
    await expect(page.getByText(/We can't seem to find that page/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Back to Explore/i })).toBeVisible();
  });

  test("Full user journey: register, login, wishlist, book, trips, cancel, host CRUD, logout, re-login", async ({
    page,
  }) => {
    const email = `qa_e2e_${Date.now()}@example.com`;
    const password = "StrongPassword123!";
    const checkIn = futureIso(95);
    const checkOut = futureIso(99);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");

    // 1. Register new account
    await page.getByRole("button", { name: "Open user menu" }).click();
    await page.getByRole("button", { name: "Sign up" }).click();
    await page.getByPlaceholder("Alex Rivera").fill("QA Traveler");
    await page.getByPlaceholder("you@example.com").fill(email);
    await page.getByPlaceholder("At least 6 characters").fill(password);
    await page.getByRole("button", { name: "Agree and continue" }).click();
    await expect(page.getByText(/Welcome to Airbnb, QA Traveler/i)).toBeVisible();

    // Verify session persists on reload
    await page.reload();
    await page.getByRole("button", { name: "Open user menu" }).click();
    await expect(page.getByText(email)).toBeVisible();

    // 2. Logout and login again with credentials
    await page.getByRole("button", { name: "Log out" }).click();
    await page.getByRole("button", { name: "Open user menu" }).click();
    await page.getByRole("button", { name: "Log in" }).click();
    await page.getByPlaceholder("you@example.com").fill(email);
    await page.getByPlaceholder("At least 6 characters").fill(password);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByRole("status").getByText(/Welcome back, QA Traveler/i)).toBeVisible();

    // 3. Open listing detail & save to wishlist
    await page.goto("/listings/4");
    await expect(page.getByRole("heading", { name: /Caldera Cliffside Villa/i })).toBeVisible();
    await page.getByRole("button", { name: /Show all photos/i }).click();
    await expect(page.getByRole("button", { name: /Close gallery/i })).toBeVisible();
    await page.getByRole("button", { name: /Close gallery/i }).click();

    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("button", { name: "Saved", exact: true })).toBeVisible();

    await page.goto("/wishlist");
    await expect(page.getByText(/Caldera Cliffside Villa/i)).toBeVisible();

    // 4. Book listing and verify in Trips, then cancel
    await page.goto("/listings/4");
    await page.locator("#widget-checkin").fill(checkIn);
    await page.locator("#widget-checkout").fill(checkOut);
    await expect(page.getByText(/4 nights/i).first()).toBeVisible();
    await page.getByRole("button", { name: "Reserve", exact: true }).click();

    await expect(page).toHaveURL(/\/checkout/);
    await expect(page.getByRole("heading", { name: /Confirm and pay/i })).toBeVisible();
    await page.getByRole("button", { name: "Confirm and pay" }).click();

    await expect(page.getByRole("heading", { name: /You're going to/i })).toBeVisible();
    await page.getByRole("link", { name: "View My Trips" }).click();
    await expect(page).toHaveURL(/\/trips/);
    await expect(page.getByText(/Caldera Cliffside Villa/i)).toBeVisible();

    // Persist check after reload
    await page.reload();
    await expect(page.getByText(/Caldera Cliffside Villa/i)).toBeVisible();

    // Cancel reservation
    await page.getByRole("button", { name: "Cancel reservation" }).click();
    await page.getByRole("button", { name: "Confirm cancel" }).click();
    await expect(page.getByText(/Reservation cancelled/i)).toBeVisible();
    await page.getByRole("button", { name: /Cancelled \(1\)/i }).click();
    await expect(page.getByText(/Caldera Cliffside Villa/i)).toBeVisible();

    // 5. Activate Host mode, create listing, edit listing, verify, delete
    await page.goto("/account");
    await page.getByRole("button", { name: "Become a Host" }).click();
    await expect(page.getByRole("link", { name: "Go to Host Dashboard" })).toBeVisible();
    await page.getByRole("link", { name: "Go to Host Dashboard" }).click();

    await expect(page).toHaveURL(/\/host/);
    await page.getByRole("link", { name: "Create new listing" }).click();
    await expect(page).toHaveURL(/\/host\/listings\/new/);

    await page.getByPlaceholder(/Sunlit Cedar Cabin/i).fill("E2E Glass Treehouse");
    await page
      .getByPlaceholder(/Describe the architecture/i)
      .fill("Architectural treehouse created during automated Playwright end-to-end testing.");
    await page.getByRole("button", { name: "Aspen" }).click();
    await page.getByPlaceholder("123 Alpine Ridge Road").fill("900 Pine Ridge");
    await page.getByRole("button", { name: "Publish listing" }).click();

    await expect(page).toHaveURL(/\/host$/);
    await expect(page.getByText("E2E Glass Treehouse")).toBeVisible();

    // Edit listing
    await page.getByRole("link", { name: "Edit" }).first().click();
    await expect(page.getByRole("heading", { name: "Edit listing" })).toBeVisible();
    await page.getByPlaceholder(/Sunlit Cedar Cabin/i).fill("E2E Updated Glass Treehouse");
    await page.getByRole("button", { name: "Save changes" }).click();
    await expect(page).toHaveURL(/\/host$/);
    await expect(page.getByText("E2E Updated Glass Treehouse")).toBeVisible();

    // Delete listing
    await page.getByRole("button", { name: "Delete" }).first().click();
    await page.getByRole("button", { name: "Delete listing" }).click();
    await expect(page.getByText("E2E Updated Glass Treehouse")).toHaveCount(0);

    // 6. Logout and login again, verifying persisted Wishlist & Trips
    await page.getByRole("button", { name: "Open user menu" }).click();
    await page.getByRole("button", { name: "Log out" }).click();
    await page.getByRole("button", { name: "Open user menu" }).click();
    await page.getByRole("banner").getByRole("button", { name: "Log in" }).click();
    await page.getByPlaceholder("you@example.com").fill(email);
    await page.getByPlaceholder("At least 6 characters").fill(password);
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.getByRole("status").getByText(/Welcome back, QA Traveler/i)).toBeVisible();

    await page.goto("/wishlist");
    await expect(page.getByText(/Caldera Cliffside Villa/i)).toBeVisible();
  });

  test("Responsive layout check across Desktop, Laptop, Tablet, and Mobile viewports", async ({
    page,
  }) => {
    const viewports = [
      { name: "Desktop", width: 1920, height: 1080, isMobile: false },
      { name: "Laptop", width: 1440, height: 900, isMobile: false },
      { name: "Tablet", width: 768, height: 1024, isMobile: false },
      { name: "Mobile 390", width: 390, height: 844, isMobile: true },
      { name: "Mobile 375", width: 375, height: 812, isMobile: true },
    ];

    for (const vp of viewports) {
      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      await expect(page.getByText(/18 stays available/i)).toBeVisible();
      await assertNoHorizontalOverflow(page);

      if (vp.isMobile) {
        await expect(page.getByRole("link", { name: "Wishlists" }).last()).toBeVisible();
      }

      await page.goto("/listings/1");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await assertNoHorizontalOverflow(page);
    }
  });
});
