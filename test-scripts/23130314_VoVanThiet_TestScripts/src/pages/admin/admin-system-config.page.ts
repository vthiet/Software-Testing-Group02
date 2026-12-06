import { expect, type Locator } from "@playwright/test";
import { AdminBasePage } from "./admin-base.page";

/**
 * Admin > System > Configuration.
 * Dùng cho tiền điều kiện của TC_CHK_001 (Allow Guest Checkout), TC_CHK_003 (giới hạn quốc gia vận chuyển),
 * TC_CHK_011 (bật/tắt phương thức thanh toán).
 * Nhớ Flush Cache (AdminCachePage) sau khi lưu cấu hình.
 */
export class AdminSystemConfigPage extends AdminBasePage {
  private get saveButton(): Locator {
    return this.page.getByRole("button", { name: /^(?:Save Config|Save)$/ }).first();
  }

  /** Mở một section ở cột trái, ví dụ "Payment Methods", "Shipping Methods", "Checkout". */
  async openSection(label: string): Promise<void> {
    await this.navigateMenu("System", "Configuration");
    // TODO(LOCATOR): cột trái #system_config_tabs a (span chứa tên section)
    await this.page.locator("#system_config_tabs a", { hasText: label }).first().click();
    await this.page.waitForLoadState("domcontentloaded");
  }

  /** Mở/đóng một nhóm (fieldset) nếu đang đóng. TODO(LOCATOR): header nhóm có id "<groupId>-head". */
  private async ensureGroupOpen(groupId: string): Promise<void> {
    // Maho 26 renders configuration groups as links rather than legacy
    // <h4 id="...-head"> headings.
    const groupLabels: Record<string, string> = {
      flatrate: "Flat Rate",
      freeshipping: "Free Shipping",
      table: "Table Rates",
      ups: "UPS",
      usps: "USPS",
      fedex: "FedEx",
      dhl: "DHL",
      shippingbridge: "Shipping Bridge",
    };
    const label = groupLabels[groupId.toLowerCase()];
    if (label) {
      const link = this.page.getByRole("link", { name: label, exact: true }).first();
      if (await link.count()) {
        const classes = (await link.getAttribute("class"))?.split(/\s+/) ?? [];
        if (!classes.includes("open")) await link.click({ force: true });
      }
      return;
    }

    const head = this.page.locator(`[id="${groupId}-head"]`);
    if (await head.count()) {
      if (!(await head.evaluate((el) => el.classList.contains("open")))) await head.click();
    }
  }

  private async setSelect(fieldId: string, value: string): Promise<void> {
    await this.page.locator(`[id="${fieldId}"]`).selectOption(value);
  }

  async save(): Promise<void> {
    await this.saveButton.click();
    await this.waitForAdminAjax();
    // TODO(BUSINESS): message thực tế trong Maho; OpenMage: "The configuration has been saved."
    await expect(this.successMessage).toContainText(/configuration has been saved/i);
  }

  /** TC_CHK_011: payment/<code>/active  -> 1 | 0. code: 'checkmo' | 'cashondelivery' */
  async setPaymentMethodEnabled(code: string, enabled: boolean): Promise<void> {
    await this.openSection("Payment Methods");
    await this.ensureGroupOpen(`payment_${code}`);
    // TODO(LOCATOR): id field theo OpenMage: payment_<code>_active
    await this.setSelect(`payment_${code}_active`, enabled ? "1" : "0");
    await this.save();
  }

  /**
   * TC_CHK_001: Allow Guest Checkout (Sales > Checkout > Checkout Options).
   * TODO(LOCATOR): id field checkout_options_guest_checkout. TODO(BUSINESS): tên section "Checkout" thuộc nhóm Sales.
   */
  async setGuestCheckoutAllowed(allowed: boolean): Promise<void> {
    await this.openSection("Checkout");
    await this.ensureGroupOpen("checkout_options");
    await this.setSelect("checkout_options_guest_checkout", allowed ? "1" : "0");
    await this.save();
  }

  /**
   * TC_CHK_003: giới hạn quốc gia vận chuyển của một phương thức (VD flatrate) để Antarctica bị loại.
   * TODO(BUSINESS): tài liệu chỉ nói "cấu hình không hỗ trợ vận chuyển đến quốc gia chỉ định" -> chưa rõ phương thức nào
   * (cần cấu hình cho TẤT CẢ phương thức đang bật). Giá trị multiselect "specificcountry" cần chọn các quốc gia được phép.
   */
  async restrictShippingCountries(methodCode: string, allowedCountries: string[]): Promise<void> {
    await this.openSection("Shipping Methods");
    await this.ensureGroupOpen(methodCode);
    await this.setSelect(`carriers_${methodCode}_sallowspecific`, "1");
    await this.page.locator(`[id="carriers_${methodCode}_specificcountry"]`).selectOption(allowedCountries.map((label) => ({ label })));
    await this.save();
  }

  /**
   * TC_PRE_024: Apply Customer Tax = After Discount (Sales > Tax > Calculation Settings).
   * TODO(LOCATOR): id field trong OpenMage/Maho: tax_calculation_apply_after_discount (1 = After Discount, 0 = Before Discount).
   */
  async setApplyTaxAfterDiscount(afterDiscount: boolean): Promise<void> {
    await this.openSection("Tax");
    await this.ensureGroupOpen("tax_calculation");
    await this.setSelect("tax_calculation_apply_after_discount", afterDiscount ? "1" : "0");
    await this.save();
  }
}
