import { expect, type Locator } from "@playwright/test";
import { parseMoney } from "../../utils/money";
import { BasePage } from "../base.page";

/** /checkout/cart (TC_CHK_001, 009, 013, 016). */
export class CartPage extends BasePage {
  // ---- Locator (lazy) ----
  private get cartTable(): Locator { return this.page.locator("#shopping-cart-table"); }
  private get proceedButton(): Locator { return this.page.locator("button.btn-proceed-checkout, .checkout-types button").first(); }
  private get emptyMessage(): Locator { return this.page.locator(".cart-empty"); }
  private get totalsTable(): Locator { return this.page.locator("#shopping-cart-totals-table"); }

  // ---- Coupon & Update Cart Locators ----
  // TODO(LOCATOR): form mã giảm giá trong giỏ hàng OpenMage/Maho: #discount-coupon-form, #coupon_code
  private get couponForm(): Locator { return this.page.locator("#discount-coupon-form"); }
  private get couponInput(): Locator { return this.page.locator("#coupon_code"); }
  private get applyCouponButton(): Locator {
    // TODO(LOCATOR): nút Apply Coupon trong #discount-coupon-form (thường là button[title="Apply"] hoặc button[value="Apply"])
    return this.couponForm.getByRole("button", { name: /^Apply/i }).first();
  }
  private get cancelCouponButton(): Locator {
    // TODO(LOCATOR): nút Cancel Coupon khi đã áp dụng mã
    return this.couponForm.getByRole("button", { name: /^Cancel/i }).first();
  }
  private get updateCartButton(): Locator {
    // TODO(LOCATOR): nút Update Shopping Cart trên bảng giỏ hàng
    return this.page.locator('button[name="update_cart_action"][value="update_qty"], button.btn-update').first();
  }
  private get errorMessage(): Locator {
    // TODO(LOCATOR): khối thông báo lỗi ở Storefront: .messages li.error-msg
    return this.page.locator(".messages li.error-msg, ul.messages li.error-msg").first();
  }
  private get successMessage(): Locator {
    // TODO(LOCATOR): khối thông báo thành công ở Storefront: .messages li.success-msg
    return this.page.locator(".messages li.success-msg, ul.messages li.success-msg").first();
  }

  private itemRow(productName: string): Locator {
    // TODO(LOCATOR): dòng item: tbody tr (OpenMage: #shopping-cart-table tbody tr)
    return this.cartTable.locator("tbody tr").filter({ hasText: productName }).first();
  }

  async goto(): Promise<void> {
    const prefix = process.env.MAHO_STOREFRONT_PATH_PREFIX ?? "/";
    const cartPath = `${prefix.endsWith("/") ? prefix : `${prefix}/`}checkout/cart/`;
    await this.page.goto(cartPath);
  }

  async proceedToCheckout(): Promise<void> {
    await this.proceedButton.click();
    await this.page.waitForLoadState("domcontentloaded");
  }

  /** Remove stale/unavailable items from a registered customer's persisted cart. */
  async clearCart(): Promise<void> {
    const quantities = this.cartTable.locator("input.qty");
    const count = await quantities.count();
    if (count === 0) return;

    await quantities.evaluateAll((inputs) => {
      for (const input of inputs) (input as HTMLInputElement).value = "0";
    });
    await this.updateCartButton.click();
    await this.page.waitForLoadState("domcontentloaded");
    await this.expectEmpty();
  }

  // ---- Đọc dữ liệu ----
  /** Đơn giá. TODO(LOCATOR): td.product-cart-price .cart-price .price (bố cục rwd có thể hiện giá nhiều lần). */
  async getUnitPrice(productName: string): Promise<number> {
    return parseMoney(await this.itemRow(productName).locator(".product-cart-price .price, td.a-right .price").first().innerText());
  }

  async getQty(productName: string): Promise<number> {
    return Number.parseInt(await this.itemRow(productName).locator("input.qty").inputValue(), 10);
  }

  async getSubtotal(): Promise<number> {
    return parseMoney(await this.totalsTable.locator("tr").filter({ hasText: /^\s*Subtotal/i }).locator(".price").last().innerText());
  }

  /** Đọc dòng Discount trên giỏ hàng (trả về số âm, VD -25.00; hoặc 0 nếu không có dòng Discount). */
  async getDiscount(): Promise<number> {
    // TODO(LOCATOR): dòng Discount trong #shopping-cart-totals-table (thường có label "Discount" hoặc "Discount (CODE)")
    const row = this.totalsTable.locator("tr").filter({ hasText: /Discount/i }).first();
    if ((await row.count()) === 0) return 0;
    return parseMoney(await row.locator(".price").last().innerText());
  }

  async getTax(): Promise<number> {
    // TODO(LOCATOR): dòng Tax trong #shopping-cart-totals-table
    const row = this.totalsTable.locator("tr").filter({ hasText: /^\s*Tax/i }).first();
    if ((await row.count()) === 0) return 0;
    return parseMoney(await row.locator(".price").last().innerText());
  }

  async getGrandTotal(): Promise<number> {
    return parseMoney(await this.totalsTable.locator("tr").filter({ hasText: /Grand Total/i }).locator(".price").last().innerText());
  }

  async hasDiscountRow(): Promise<boolean> {
    return (await this.totalsTable.locator("tr").filter({ hasText: /Discount/i }).count()) > 0;
  }

  async getItemNames(): Promise<string[]> {
    return (await this.cartTable.locator("tbody tr .product-name").allInnerTexts()).map((t) => t.trim());
  }

  // ---- Hành động giỏ hàng & Coupon (TC_PRE_013 – TC_PRE_022) ----
  async updateQty(productName: string, qty: number): Promise<void> {
    await this.itemRow(productName).locator("input.qty").fill(String(qty));
    await this.updateCartButton.click();
    await this.page.waitForLoadState("domcontentloaded");
  }

  async applyCoupon(code: string): Promise<void> {
    await this.couponInput.fill(code);
    await this.applyCouponButton.click();
    await this.page.waitForLoadState("domcontentloaded");
  }

  async hasCouponForm(): Promise<boolean> {
    return this.couponForm.isVisible().catch(() => false);
  }

  async cancelCoupon(): Promise<void> {
    await this.cancelCouponButton.click();
    await this.page.waitForLoadState("domcontentloaded");
  }

  // ---- Assertion ----
  /** TC_CHK_012, 013 */
  async expectEmpty(): Promise<void> {
    await expect(this.emptyMessage).toBeVisible();
  }

  async expectHasItem(productName: string): Promise<void> {
    await expect(this.itemRow(productName)).toBeVisible();
  }

  async expectDiscount(expectedNegativeAmount: number): Promise<void> {
    await expect(this.totalsTable.locator("tr").filter({ hasText: /Discount/i }).first()).toBeVisible();
    expect(await this.getDiscount()).toBeCloseTo(expectedNegativeAmount, 2);
  }

  async expectNoDiscount(): Promise<void> {
    await expect(this.totalsTable.locator("tr").filter({ hasText: /Discount/i })).toHaveCount(0);
  }

  async expectCouponApplied(message: string | RegExp = /was applied/i): Promise<void> {
    // TODO(BUSINESS): message áp dụng mã thành công trên Maho ("Coupon code "..." was applied.")
    await expect(this.successMessage).toContainText(message);
  }

  async expectCouponError(message: string | RegExp): Promise<void> {
    // TODO(BUSINESS): message lỗi coupon trên Maho (VD: "This coupon code has reached its usage limit." / "is not valid")
    await expect(this.errorMessage).toContainText(message);
  }
}
