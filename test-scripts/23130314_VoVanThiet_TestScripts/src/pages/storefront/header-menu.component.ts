import { expect, type Locator, type Page } from "@playwright/test";

/**
 * Navigation Menu ở header Storefront.
 * Dùng cho: TC_CAT_005, 007, 008, 011, 012, 014, 015, 016, 017, 018.
 */
export class HeaderMenu {
  constructor(private readonly page: Page) {}

  private get nav(): Locator {
    // TODO(LOCATOR): OpenMage rwd theme: #nav / nav.nav-primary; theme của Maho có thể khác.
    return this.page.locator("#header-nav, #nav, nav.nav-primary, header nav").first();
  }

  private linkByName(name: string): Locator {
    return this.page.locator("a", {
      hasText: new RegExp(`^\\s*${escapeRe(name)}\\s*$`),
    });
  }

  /** Item cấp 0 (top-level) theo tên. */
  topItem(name: string): Locator {
    const link = this.nav
      .locator("li.level0 > a")
      .filter({ hasText: new RegExp(`^\\s*${escapeRe(name)}\\s*$`) })
      .first();
    return link.locator("..");
  }

  /** Item con (mọi cấp) nằm trong một item cha. */
  childItem(parent: Locator, name: string): Locator {
    return parent
      .locator("li")
      .filter({
        has: this.page.locator("> a", {
          hasText: new RegExp(`^\\s*${escapeRe(name)}\\s*$`),
        }),
      })
      .first();
  }

  async hover(name: string): Promise<Locator> {
    const item = this.topItem(name);
    await item.hover();
    return item;
  }

  // ---- Assertions ----
  /** TC_CAT_008, 014, 018 */
  async expectTopLevelVisible(name: string): Promise<void> {
    await expect(this.topItem(name)).toBeVisible();
  }

  /** TC_CAT_015, 016, 017 */
  async expectNotInMenu(name: string): Promise<void> {
    await expect(
      this.nav.locator("a", {
        hasText: new RegExp(`^\\s*${escapeRe(name)}\\s*$`),
      }),
    ).toHaveCount(0);
  }

  async expectInMenu(name: string): Promise<void> {
    await expect(
      this.nav
        .locator("a", { hasText: new RegExp(`^\\s*${escapeRe(name)}\\s*$`) })
        .first(),
    ).toBeAttached();
  }

  /** TC_CAT_005: lồng đúng 3 cấp và đúng cấu trúc DOM ul/li. */
  async expectNestedHierarchy(
    level1: string,
    level2: string,
    level3: string,
  ): Promise<void> {
    const l1 = await this.hover(level1);
    const l2 = this.childItem(l1, level2);
    // A nested flyout can extend beyond the viewport when the store has many
    // top-level categories. Validate the rendered nesting without moving the
    // pointer to an off-screen flyout item.
    await expect(l2).toBeVisible();
    const l3 = this.childItem(l2, level3);
    await expect(l3).toBeAttached();
    await expect(
      l1
        .locator("> ul > li")
        .filter({ has: this.page.locator("> a", { hasText: level2 }) }),
    ).toHaveCount(1);
    await expect(
      l2
        .locator("> ul > li")
        .filter({ has: this.page.locator("> a", { hasText: level3 }) }),
    ).toHaveCount(1);
  }

  /** TC_CAT_007: danh mục con xuất hiện đúng 1 lần dưới cha mới (count=1) / biến mất khỏi cha cũ (count=0). */
  async expectChildUnder(
    parent: string,
    child: string,
    count: 0 | 1 = 1,
  ): Promise<void> {
    const p = this.topItem(parent);
    await expect(p).toBeAttached();
    await expect(
      p.locator(":scope > ul > li > a")
        .filter({ hasText: new RegExp(`^\\s*${escapeRe(child)}\\s*$`) }),
    ).toHaveCount(count);
  }

  /** TC_CAT_011/012: tên các con trực tiếp của một cha theo thứ tự hiển thị. */
  async getChildNames(parent: string): Promise<string[]> {
    const p = await this.hover(parent);
    // TODO(LOCATOR): con trực tiếp: li > ul > li > a
    const texts = await p.locator("> ul > li > a").allInnerTexts();
    return texts.map((t) => t.trim());
  }

  async openCategory(name: string): Promise<void> {
    // Submenu anchors may exist in the DOM while their menu is CSS-hidden. Use the
    // resolved category URL directly instead of trying to hover hidden ancestors.
    const link = this.nav
      .locator("a", { hasText: new RegExp(`^\\s*${escapeRe(name)}\\s*$`) })
      .first();
    await expect(link).toBeAttached();
    const href = await link.getAttribute("href");
    expect(href, `Category link for "${name}" has no href`).toBeTruthy();
    await this.page.goto(href!);
  }
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
