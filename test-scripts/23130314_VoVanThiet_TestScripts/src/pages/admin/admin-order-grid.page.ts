import { expect, type Locator } from "@playwright/test";
import { AdminBasePage } from "./admin-base.page";

/** Admin > Sales > Orders - đối soát số đơn thực tế (TC_CHK_012, 014, 015). */
export class AdminOrderGridPage extends AdminBasePage {
  // TODO(LOCATOR): OpenMage: #sales_order_grid, filter Order # = input[name="real_order_id"], filter email = input[name="customer_email"]
  private get grid(): Locator { return this.page.locator("#sales_order_grid"); }
  private get ordersHeading(): Locator { return this.page.getByRole("heading", { name: /^Orders$/ }); }
  private get orderIdFilter(): Locator { return this.grid.locator('input[name="real_order_id"]'); }
  private get emailFilter(): Locator { return this.grid.locator('input[name="customer_email"]'); }
  private get searchButton(): Locator { return this.grid.getByRole("button", { name: "Search" }); }
  private get rows(): Locator { return this.grid.locator("tbody tr").filter({ hasNot: this.page.locator("td.empty-text") }); }

  async open(): Promise<void> {
    await this.navigateMenu("Sales", "Orders");
    if (await this.grid.count()) await expect(this.grid).toBeVisible();
    else await expect(this.ordersHeading).toBeVisible();
  }

  async filterByIncrementId(id: string): Promise<void> {
    await this.orderIdFilter.fill(id);
    await this.searchButton.click();
    await this.waitForAdminAjax();
  }

  async filterByEmail(email: string): Promise<void> {
    await this.emailFilter.fill(email);
    await this.searchButton.click();
    await this.waitForAdminAjax();
  }

  async expectRowCount(n: number): Promise<void> {
    await expect(this.rows).toHaveCount(n);
  }

  /** Modern Maho's Orders page shows the total in its pager rather than an email filter column. */
  async getTotalOrderCount(): Promise<number> {
    const text = await this.page.locator("body").innerText();
    const match = text.match(/\b([\d,]+)\s+items\b/i);
    if (!match) throw new Error("Could not read the total order count from the Orders pager");
    return Number.parseInt(match[1].replace(/,/g, ""), 10);
  }

  async refresh(): Promise<void> {
    await this.page.reload({ waitUntil: "domcontentloaded" });
    await expect(this.ordersHeading).toBeVisible();
  }

  async expectTotalOrderCount(expected: number): Promise<void> {
    await expect.poll(() => this.getTotalOrderCount()).toBe(expected);
  }
}
