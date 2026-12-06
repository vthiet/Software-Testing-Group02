import { type Locator } from "@playwright/test";
import { BasePage } from "../base.page";

/** Chức năng chung cho các trang Admin: điều hướng menu, message hệ thống. */
export abstract class AdminBasePage extends BasePage {
  // TODO(LOCATOR): vùng message của admin. Trong OpenMage: #messages ul.messages li.success-msg / li.error-msg
  protected get successMessage(): Locator {
    return this.page.locator("#messages li.success-msg, .messages li.success-msg").first();
  }
  protected get errorMessage(): Locator {
    return this.page.locator("#messages li.error-msg, .messages li.error-msg").first();
  }

  /** Đóng popup thông báo "Incoming Message" hoặc modal dialog nếu đang che màn hình. */
  async dismissNotificationPopup(): Promise<void> {
    const mask = this.page.locator("#message-popup-window-mask");
    if (await mask.isVisible().catch(() => false)) {
      await this.page.locator("#message-popup-window a, #message-popup-window button").first().click().catch(() => undefined);
      await mask.waitFor({ state: "hidden", timeout: 5_000 }).catch(() => undefined);
    }
    const dialogClose = this.page.locator("dialog button", { hasText: /^Close$/i }).first();
    if (await dialogClose.isVisible().catch(() => false)) {
      await dialogClose.click().catch(() => undefined);
    }
  }

  /**
   * Điều hướng qua menu admin (không goto URL trực tiếp vì admin có secret key trong URL).
   * VD: navigateMenu('Catalog', 'Categories')
   */
  async navigateMenu(top: string, sub: string): Promise<void> {
    await this.dismissNotificationPopup();
    const topRe = new RegExp(`^\\s*${escapeRe(top)}\\s*$`);
    const subRe = new RegExp(`^\\s*${escapeRe(sub)}\\s*$`);
    const topItem = this.page
      .locator("#nav > li")
      .filter({ has: this.page.locator("> a", { hasText: topRe }) })
      .first();
    await topItem.hover();
    await topItem.locator("> ul > li > a", { hasText: subRe }).first().click();
    await this.page.waitForLoadState("domcontentloaded");
  }
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
