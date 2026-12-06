import { expect, type Locator } from "@playwright/test";
import { BasePage } from "../../base.page";

/** /checkout/onepage/success (TC_CHK_013, 015). */
export class CheckoutSuccessPage extends BasePage {
  // TODO(LOCATOR): khối nội dung chính của trang success: .col-main / main
  private get mainContent(): Locator {
    return this.page.locator(".col-main, main, #maincontent").first();
  }

  async expectOnSuccessPage(): Promise<void> {
    await expect(this.page).toHaveURL(/\/checkout\/onepage\/success/);
  }

  /**
   * Increment ID (VD 100000189). Lấy bằng regex 6+ chữ số trong nội dung.
   * TODO(BUSINESS): Maho có thể hiển thị tiền tố/định dạng khác; guest chỉ hiện text, customer hiện link tới order view.
   */
  async getOrderIncrementId(): Promise<string> {
    const text = await this.mainContent.innerText();
    const match = text.match(/\b(\d{6,})\b/);
    if (!match) throw new Error("Không tìm thấy Increment ID trên trang Success");
    return match[1];
  }

  async expectOrderIncrementIdVisible(): Promise<void> {
    await expect(this.mainContent).toContainText(/\b\d{6,}\b/);
  }

  /** TC_CHK_015: F5 tại trang success. Kết quả hợp lệ: ở lại success với cùng mã, hoặc về trang chủ/giỏ hàng. */
  async reload(): Promise<void> {
    await this.page.reload({ waitUntil: "domcontentloaded" });
  }

  /** TC_CHK_015: sau reload -> giữ mã cũ HOẶC redirect an toàn (OpenMage gốc redirect về giỏ hàng vì session đã xóa). */
  async expectSafeAfterReload(originalId: string): Promise<void> {
    // TODO(BUSINESS): xác định hành vi chuẩn của Maho (giữ trang success hay redirect) để chốt 1 expect.
    const url = this.page.url();
    if (/\/checkout\/onepage\/success/.test(url)) {
      expect(await this.getOrderIncrementId()).toBe(originalId);
    } else {
      expect(url).toMatch(/\/(checkout\/cart\/?)?$|\/$/);
    }
  }
}
