import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Tab "Category Products" trong màn hình sửa danh mục (TC_CAT_024, 025).
 * Là component con của AdminCategoryPage.
 */
export class CategoryProductsTab {
  constructor(private readonly page: Page) {}

  private get tabLink(): Locator {
    // TODO(LOCATOR): id tab theo OpenMage: #category_info_tabs_products
    return this.page.locator('#category_info_tabs_products, a[title="Category Products"]').first();
  }

  private get grid(): Locator {
    // Maho's grid block id is catalog_category_products; retain the legacy
    // wrapper id for page-object fixtures and older OpenMage markup.
    return this.page.locator(
      "#catalog_category_products, #catalog_category_products_grid",
    ).first();
  }

  private get inCategoryFilter(): Locator {
    return this.grid.locator(
      'select[name="filter[in_category]"], select[name="in_category"]',
    );
  }

  private get skuFilter(): Locator {
    return this.grid.locator('input[name="filter[sku]"], input[name="sku"]');
  }

  private get nameFilter(): Locator {
    return this.grid.locator('input[name="filter[name]"], input[name="name"]');
  }

  private get searchButton(): Locator {
    return this.grid.getByRole("button", { name: "Search" });
  }

  private async searchGrid(): Promise<void> {
    // Maho refreshes this grid through AJAX. The page-object fixtures use a
    // static table, so only wait for the response when the Maho table exists.
    const isMahoGrid =
      (await this.grid.locator("#catalog_category_products_table").count()) > 0;
    const gridResponse = isMahoGrid
      ? this.page.waitForResponse((response) =>
          response.url().includes("ajax=true"),
        )
      : undefined;
    await this.searchButton.click();
    if (gridResponse) await gridResponse;
    const dataTable = isMahoGrid
      ? this.grid.locator("#catalog_category_products_table")
      : this.grid.locator("table").last();
    await expect(dataTable).toBeVisible();
  }

  async open(): Promise<void> {
    await this.tabLink.click();
    await expect(this.grid).toBeVisible();
  }

  /** TODO(LOCATOR): xác nhận option value của filter: '' = Any, '1' = Yes, '0' = No */
  async setInCategoryFilter(value: "any" | "yes" | "no"): Promise<void> {
    const map = { any: "", yes: "1", no: "0" } as const;
    await this.inCategoryFilter.selectOption(map[value]);
    await this.searchGrid();
  }

  async filterBySku(sku: string): Promise<void> {
    await this.skuFilter.fill(sku);
    await this.searchGrid();
  }

  /** Dòng sản phẩm theo tên (cột Name) hoặc SKU. */
  private row(productNameOrSku: string): Locator {
    // TODO(LOCATOR): grid dòng là tbody tr, checkbox ở cột đầu (input.checkbox[name="in_category"])
    return this.grid.locator("tbody tr").filter({ hasText: productNameOrSku }).first();
  }

  private async findProductRow(productNameOrSku: string): Promise<Locator> {
    let row = this.row(productNameOrSku);
    if ((await row.count()) === 0) {
      await this.nameFilter.fill(productNameOrSku);
      await this.searchGrid();
      row = this.row(productNameOrSku);
    }
    if ((await row.count()) === 0) {
      await this.nameFilter.fill("");
      await this.skuFilter.fill(productNameOrSku);
      await this.searchGrid();
      row = this.row(productNameOrSku);
    }
    await expect(
      row,
      `Product "${productNameOrSku}" should appear in the category products grid`,
    ).toBeVisible();
    return row;
  }

  async setProductLinked(productNameOrSku: string, linked: boolean): Promise<void> {
    const row = await this.findProductRow(productNameOrSku);
    await row.locator('input[type="checkbox"]').first().setChecked(linked);
  }

  /** Maho defaults an empty filter to "Yes", so use "No" to list linkable products. */
  async linkProducts(productNamesOrSkus: string[]): Promise<void> {
    await this.setInCategoryFilter("no");
    for (const p of productNamesOrSkus) await this.setProductLinked(p, true);
  }

  async unlinkProducts(productNamesOrSkus: string[]): Promise<void> {
    await this.setInCategoryFilter("yes");
    for (const p of productNamesOrSkus) await this.setProductLinked(p, false);
  }

  async expectProductLinked(productNameOrSku: string, linked = true): Promise<void> {
    await this.setInCategoryFilter("any");
    if (linked) await expect(this.checkbox(productNameOrSku)).toBeChecked();
    else await expect(this.checkbox(productNameOrSku)).not.toBeChecked();
  }
}
