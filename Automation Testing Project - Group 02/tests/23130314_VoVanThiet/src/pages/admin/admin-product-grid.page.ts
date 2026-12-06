import { expect, type Locator } from "@playwright/test";
import { AdminBasePage } from "./admin-base.page";

/** Admin > Catalog > Manage Products. Dùng cho TC_CAT_028 (sản phẩm còn tồn tại sau khi xóa danh mục). */
export class AdminProductGridPage extends AdminBasePage {
  private get grid(): Locator {
    // TODO(LOCATOR): grid id theo OpenMage: #productGrid; filter sku: input[name="sku"]
    return this.page.locator("#productGrid");
  }

  private get skuFilter(): Locator {
    return this.grid.locator('input[name="filter[sku]"], input[name="sku"]').first();
  }

  private get nameFilter(): Locator {
    return this.grid.locator('input[name="filter[name]"], input[name="name"]').first();
  }

  private get searchButton(): Locator {
    return this.grid.getByRole("button", { name: "Search" });
  }

  async open(): Promise<void> {
    await this.navigateMenu("Catalog", "Products");
    await expect(this.grid).toBeVisible();
  }

  async searchBySku(sku: string): Promise<void> {
    await this.skuFilter.fill(sku);
    await this.searchButton.click();
    await this.waitForAdminAjax();
  }

  async searchByName(name: string): Promise<void> {
    await this.nameFilter.fill(name);
    await this.searchButton.click();
    await this.waitForAdminAjax();
  }

  async expectProductExistsByName(name: string): Promise<void> {
    const row = this.grid.locator("tbody tr").filter({ hasText: name });
    await expect(row.first()).toBeVisible();
  }

  async expectProductExists(sku: string, name?: string): Promise<void> {
    const row = this.grid.locator("tbody tr").filter({ hasText: sku });
    await expect(row.first()).toBeVisible();
    if (name) await expect(row.first()).toContainText(name);
  }
}
