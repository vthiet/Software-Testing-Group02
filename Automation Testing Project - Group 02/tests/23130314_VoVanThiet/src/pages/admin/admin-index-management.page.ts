import { expect, type Locator } from "@playwright/test";
import { AdminBasePage } from "./admin-base.page";

/**
 * Admin > System > Index Management.
 * Covers TC_PRE_001, 004, 005, 011, 012 (Reindex Catalog Product Price / Reindex All).
 */
export class AdminIndexManagementPage extends AdminBasePage {
  // TODO(LOCATOR): id grid Index Management trong OpenMage/Maho là #processGrid
  private get grid(): Locator { return this.page.locator("#processGrid, .grid").first(); }

  private indexRow(indexName: string | RegExp): Locator {
    return this.grid.locator("tbody tr").filter({ hasText: indexName }).first();
  }

  private get selectAllLink(): Locator {
    // TODO(LOCATOR): link "Select All" trên massaction bar của grid
    return this.grid.locator("a", { hasText: /^Select All$/i }).first();
  }

  private get massActionSelect(): Locator {
    // TODO(LOCATOR): dropdown massaction của #processGrid
    return this.page.locator('#processGrid_massaction-select, select[name="massaction"]').first();
  }

  private get submitMassActionButton(): Locator {
    return this.page.locator("#processGrid_massaction button[title='Submit'], .massaction button[title='Submit']").first();
  }

  async open(): Promise<void> {
    await this.navigateMenu("System", "Index Management");
    await expect(this.grid).toBeVisible();
  }

  /** Reindex một dòng cụ thể (VD: "Product Prices" hoặc "Catalog Product Price"). */
  async reindexByName(indexName: string | RegExp): Promise<void> {
    await this.open();
    const row = this.indexRow(indexName);
    await expect(row).toBeVisible();

    // TODO(LOCATOR): một số bản Maho/OpenMage dùng link "Reindex Data" ở cột cuối, số khác dùng checkbox + massaction
    const reindexLink = row.getByRole("link", { name: /Reindex Data/i }).first();
    if ((await reindexLink.count()) > 0) {
      await reindexLink.click();
    } else {
      await row.locator('input[type="checkbox"]').check();
      await this.massActionSelect.selectOption({ label: "Reindex Data" });
      await this.submitMassActionButton.click();
    }

    await this.page.waitForLoadState("domcontentloaded");
    await this.waitForAdminAjax().catch(() => undefined);
    // MahoCommerce 26.11+ mở modal "Reindex Data" -> hiện "Reindex complete" và nút "Close"
    const reindexComplete = this.page.getByText(/Reindex complete/i).first();
    const closeBtn = this.page.getByRole("button", { name: /^Close$/i }).first();
    await expect(reindexComplete.or(row.getByText(/\bReady\b/i))).toBeVisible({ timeout: 30_000 });
    if (await closeBtn.isVisible().catch(() => false)) {
      await closeBtn.click();
      await expect(closeBtn).toBeHidden();
    }
  }

  /** Chọn tất cả và chạy massaction "Reindex Data". */
  async reindexAll(): Promise<void> {
    await this.open();
    await this.selectAllLink.click();
    await this.massActionSelect.selectOption({ label: "Reindex Data" });
    await this.submitMassActionButton.click();
    await this.page.waitForLoadState("domcontentloaded");
    await expect(this.successMessage).toContainText(/rebuilt|reindexed/i);
  }
}
