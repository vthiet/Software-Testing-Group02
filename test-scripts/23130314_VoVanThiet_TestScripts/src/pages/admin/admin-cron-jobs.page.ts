import { expect, type Locator } from "@playwright/test";
import { AdminBasePage } from "./admin-base.page";

/** System > Tools > Cron Jobs. Runs catalog rule jobs synchronously for rule E2E tests. */
export class AdminCronJobsPage extends AdminBasePage {
  private get cronRows(): Locator {
    return this.page.locator("tr");
  }

  async open(): Promise<void> {
    await this.dismissNotificationPopup();
    const system = this.page
      .locator("#nav > li")
      .filter({ has: this.page.locator("> a", { hasText: /^System$/ }) })
      .first();
    await system.hover();
    await system.locator("#nav-admin-system-tools").hover();
    await system.locator("#nav-admin-system-tools-cronjobs").click();
    await this.page.waitForLoadState("domcontentloaded");
    await expect(this.page.getByRole("heading", { name: "Cron Jobs" })).toBeVisible();
  }

  async runNow(jobCode: string): Promise<void> {
    await this.open();
    const row = this.cronRows.filter({
      has: this.page.getByText(jobCode, { exact: true }),
    }).first();
    await expect(row).toBeVisible();
    await row.getByRole("link", { name: /^Run Now$/i }).click();

    const dialog = this.page.getByRole("dialog").filter({ hasText: jobCode });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/success/i, { timeout: 60_000 });
  }

  async applyCatalogPriceRules(): Promise<void> {
    await this.runNow("catalogrule_apply_all");
    await this.runNow("catalog_product_index_price_reindex_all");
  }
}
