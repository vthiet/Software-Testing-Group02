import { expect, type Locator } from "@playwright/test";
import { BasePage } from "../base.page";

/** Lịch sử đơn hàng trong tài khoản khách (TC_CHK_015: không sinh đơn trùng). */
export class OrderHistoryPage extends BasePage {
  // TODO(LOCATOR): OpenMage: bảng #my-orders-table, cột mã đơn .number
  private get rows(): Locator { return this.page.locator("#my-orders-table tbody tr"); }

  // OpenMage paginates order history (10 rows by default), while the pager
  // displays the total number of matching orders, e.g. "1-10 of 13".
  private get pagerAmounts(): Locator {
    return this.page.locator(".pager .amount, .toolbar .amount, .amount");
  }

  async goto(): Promise<void> {
    await this.page.goto("/sales/order/history/");
  }

  async getOrderCount(): Promise<number> {
    const amounts = await this.pagerAmounts.allInnerTexts();
    for (const amount of amounts) {
      const match = amount.match(/\bof\s+(\d+)\b/i);
      if (match) return Number(match[1]);
    }
    // Fall back for themes/pages that omit the pager total.
    return this.rows.count();
  }

  async getOrderNumbers(): Promise<string[]> {
    return (await this.rows.locator("td.number, td:first-child").allInnerTexts()).map((t) => t.trim());
  }

  async expectOrderCount(n: number): Promise<void> {
    await expect.poll(() => this.getOrderCount()).toBe(n);
  }
}
