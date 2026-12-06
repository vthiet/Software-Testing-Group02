import { expect, type Locator } from "@playwright/test";
import { parseMoney } from "../../../utils/money";
import { CheckoutStep } from "./checkout-step.base";
import type { CheckoutStepId } from "./checkout.types";

/** Bước cuối: Order Review + Place Order (TC_CHK_004, 009, 010, 012, 013, 014). */
export class ReviewStep extends CheckoutStep {
  protected readonly stepId: CheckoutStepId = "review";

  // TODO(LOCATOR): nút "Place Order" trong #review-buttons-container (OpenMage: button.btn-checkout)
  protected get continueButton(): Locator { return this.placeOrderButton; }

  get placeOrderButton(): Locator {
    return this.page.locator("#review-buttons-container button.btn-checkout, #review-buttons-container button").first();
  }

  private get reviewTable(): Locator { return this.page.locator("#checkout-review-table"); }

  private itemRow(productName: string): Locator {
    return this.reviewTable.locator("tbody tr").filter({ hasText: productName }).first();
  }

  private totalRow(label: string | RegExp): Locator {
    return this.reviewTable.locator("tfoot tr").filter({ hasText: label }).first();
  }

  // ---- Coupon ----
  // Maho's one-page checkout renders the promo form in #onestep-promo.
  private get couponInput(): Locator { return this.page.locator("#maho-promo-code, #coupon_code").first(); }
  private get applyCouponButton(): Locator {
    return this.page.locator("#maho-promo-apply").or(this.page.getByRole("button", { name: /^Apply/i })).first();
  }

  async applyCoupon(code: string): Promise<void> {
    await this.couponInput.fill(code);
    await this.applyCouponButton.click();
    await this.waitForCheckoutAjax();
  }

  // ---- Đọc giá (TC_CHK_009, 010) ----
  /** Đơn giá dòng hàng. TODO(LOCATOR): cột "Price" đầu tiên trong dòng sản phẩm (bố cục rwd: td.a-right .price). */
  async getItemUnitPrice(productName: string): Promise<number> {
    return parseMoney(await this.itemRow(productName).locator(".price").first().innerText());
  }

  async getItemQty(productName: string): Promise<number> {
    // TODO(LOCATOR): cột Qty trong bảng review
    const text = await this.itemRow(productName).locator('td.a-center, td[data-rwd-label="Qty"]').first().innerText();
    return Number.parseInt(text.replace(/\D/g, ""), 10);
  }

  async getSubtotal(): Promise<number> {
    return parseMoney(await this.totalRow(/^\s*Subtotal/i).locator(".price").last().innerText());
  }

  async getShippingFee(): Promise<number> {
    return parseMoney(await this.totalRow(/Shipping/i).locator(".price").last().innerText());
  }

  async getDiscount(): Promise<number> {
    return parseMoney(await this.totalRow(/Discount/i).locator(".price").last().innerText());
  }

  async getTax(): Promise<number> {
    // TODO(LOCATOR): dòng Tax trong #checkout-review-table tfoot
    if ((await this.totalRow(/^\s*Tax/i).count()) === 0) return 0;
    return parseMoney(await this.totalRow(/^\s*Tax/i).locator(".price").last().innerText());
  }

  async getGrandTotal(): Promise<number> {
    return parseMoney(await this.totalRow(/Grand Total/i).locator(".price").last().innerText());
  }

  /** TC_PRE_024 */
  async expectTax(expected: number): Promise<void> {
    await expect(this.totalRow(/^\s*Tax/i)).toBeVisible();
    expect(await this.getTax()).toBeCloseTo(expected, 2);
  }

  /** TC_CHK_010 */
  async expectDiscountRow(expected: number): Promise<void> {
    await expect(this.totalRow(/Discount/i)).toBeVisible();
    expect(await this.getDiscount()).toBeCloseTo(expected, 2);
  }

  async expectGrandTotal(expected: number): Promise<void> {
    await expect.poll(async () => this.getGrandTotal()).toBeCloseTo(expected, 2);
  }

  // ---- TC_CHK_004: tóm tắt địa chỉ ở review (khối progress bên phải) ----
  // TODO(LOCATOR): OpenMage hiển thị tóm tắt tại #billing-progress-opcheckout / #shipping-progress-opcheckout
  async getBillingSummaryText(): Promise<string> {
    const progress = this.page.locator("#billing-progress-opcheckout");
    if (await progress.count()) return (await progress.innerText()).replace(/\s+/g, " ").trim();
    const fields = ["firstname", "lastname", "street1", "city", "region", "postcode", "country_id", "telephone"];
    const values: string[] = [];
    for (const name of fields) {
      const field = this.page.locator(`[id="billing:${name}"]`);
      if (!(await field.count())) continue;
      const value = await field.inputValue();
      if (value) values.push(value);
    }
    return values.join(" ");
  }

  async getShippingMethodSummaryText(): Promise<string> {
    const progress = this.page.locator("#shipping_method-progress-opcheckout");
    if (await progress.count()) return (await progress.innerText()).replace(/\s+/g, " ").trim();
    const selected = this.page.locator('#checkout-step-shipping_method input[name="shipping_method"]:checked');
    if (!(await selected.count())) return "";
    const id = await selected.getAttribute("id");
    return id ? this.page.locator(`label[for="${id}"]`).innerText() : "";
  }

  // ---- Place Order ----
  async placeOrder(): Promise<void> {
    await this.placeOrderButton.click();
  }

  /** TC_CHK_014: click liên tiếp n lần, không chờ kích hoạt lại. */
  async placeOrderRapidClicks(times = 3): Promise<void> {
    await this.placeOrderButton.click({ clickCount: times, delay: 0 });
  }

  /** TC_CHK_014: nút phải bị khóa / hiện loading ngay sau click đầu. */
  async expectPlaceOrderLocked(): Promise<void> {
    // Maho disables the submit button and shows this wait span while saving.
    const spinner = this.page.locator("#review-please-wait");
    await expect.poll(async () =>
      (await this.placeOrderButton.isDisabled().catch(() => false)) ||
      (await spinner.isVisible().catch(() => false)),
    ).toBe(true);
  }

  /**
   * TC_CHK_012: thanh toán bị từ chối.
   * TODO(BUSINESS): OpenMage hiển thị lỗi payment bằng window.alert() (không phải khối HTML). Tài liệu mô tả "thông báo lỗi nổi bật".
   * Hàm này hỗ trợ cả hai: bắt dialog nếu có, nếu không thì tìm .error-msg.
   */
  async placeOrderExpectingError(message: string | RegExp): Promise<void> {
    let dialogText: string | null = null;
    this.page.once("dialog", async (d) => {
      dialogText = d.message();
      await d.accept();
    });
    await this.placeOrderButton.click();
    await this.page.waitForTimeout(500);
    if (dialogText !== null) {
      expect(dialogText as string).toMatch(message);
    } else {
      await expect(this.page.locator(".error-msg, .messages .error-msg, #checkout-review-submit .error").first()).toContainText(message);
    }
    await expect(this.page).toHaveURL(/\/checkout\/onepage/);
  }
}
