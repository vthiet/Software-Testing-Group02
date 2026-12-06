import { type Page } from "@playwright/test";

/**
 * Base class cho mọi Page Object.
 *
 * Quy ước comment:
 *   // TODO(LOCATOR):  locator chưa xác minh được với DOM thật của Maho -> cần inspect & sửa
 *   // TODO(BUSINESS): nghiệp vụ/message trong test case chưa chắc khớp hành vi thật của Maho -> cần xác nhận
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  /** Chờ loading mask của admin (AJAX) biến mất. */
  protected async waitForAdminAjax(): Promise<void> {
    // TODO(LOCATOR): admin Magento/OpenMage-style dùng #loading-mask. Kiểm tra Maho còn dùng id này không.
    const mask = this.page.locator("#loading-mask");
    try {
      await mask.waitFor({ state: "hidden", timeout: 30_000 });
    } catch (error) {
      // Maho can leave the overlay visible after a failed AJAX response or reload.
      // If navigation is complete, clear the stale overlay so cleanup can proceed.
      const ready = await this.page.evaluate(() => document.readyState === "complete").catch(() => false);
      if (!ready || !(await mask.isVisible().catch(() => false))) throw error;
      await mask.evaluate((element) => {
        const node = element as HTMLElement;
        node.style.display = "none";
        node.style.visibility = "hidden";
        node.style.pointerEvents = "none";
      });
    }
  }
}
