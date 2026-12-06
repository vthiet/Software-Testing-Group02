import { expect, type Locator, type Page, type Response } from "@playwright/test";
import { BasePage } from "../base.page";
import { HeaderMenu } from "./header-menu.component";

/** Trang danh mục (Product Listing Page) ở Storefront. */
export class StorefrontCategoryPage extends BasePage {
  readonly menu: HeaderMenu;

  constructor(page: Page) {
    super(page);
    this.menu = new HeaderMenu(page);
  }

  private get title(): Locator {
    // TODO(LOCATOR): OpenMage: .category-title h1, .category-description, .products-grid .item, p.note-msg
    return this.page.locator(".category-title h1, h1").first();
  }

  private get description(): Locator {
    return this.page.locator(".category-description").first();
  }

  private get productCards(): Locator {
    // Maho 26.11 renders direct <li> children without the legacy `.item` class.
    return this.page.locator(
      ".products-grid > li, .products-list > li, .products-grid .item, .products-list .item",
    );
  }

  private get emptyMessage(): Locator {
    return this.page.locator("p.note-msg, .note-msg").first();
  }

  async goHome(): Promise<void> {
    await this.page.goto("/");
  }

  /** Truy cập trực tiếp bằng URL path (vd "special-promo.html"). Trả về Response để kiểm tra status. */
  async gotoByUrl(path: string): Promise<Response | null> {
    return this.page.goto(path.startsWith("/") ? path : `/${path}`);
  }

  async expectOk(response: Response | null): Promise<void> {
    expect(response?.status()).toBe(200);
  }

  /** TC_CAT_016, 017, 023 */
  async expectNotFound(response: Response | null): Promise<void> {
    expect(response?.status()).toBe(404);
  }

  async expectTitle(text: string | RegExp): Promise<void> {
    await expect(this.title).toContainText(text);
  }

  /** TC_CAT_006 */
  async expectDescription(text: string): Promise<void> {
    await expect(this.description).toContainText(text);
  }

  /** TC_CAT_019 */
  async expectEmptyState(message = "There are no products matching the selection."): Promise<void> {
    await expect(this.emptyMessage).toContainText(message);
    await expect(this.productCards).toHaveCount(0);
  }

  /** TC_CAT_024/025 */
  async expectProductCount(n: number): Promise<void> {
    await expect(this.productCards).toHaveCount(n);
  }

  async expectProductVisible(name: string): Promise<void> {
    // TODO(LOCATOR): tên sản phẩm trong card: .product-name
    await expect(this.productCards.filter({ has: this.page.locator(".product-name", { hasText: name }) })).toHaveCount(1);
  }

  async expectProductNotVisible(name: string): Promise<void> {
    await expect(this.productCards.filter({ has: this.page.locator(".product-name", { hasText: name }) })).toHaveCount(0);
  }
}
