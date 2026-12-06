import { expect } from "@playwright/test";
import { BasePage } from "../../base.page";
import { BillingStep } from "./billing-step.component";
import type { AddressData, CheckoutStepId } from "./checkout.types";
import { LoginStep } from "./login-step.component";
import { PaymentCode, PaymentStep } from "./payment-step.component";
import { ReviewStep } from "./review-step.component";
import { ShippingMethodStep } from "./shipping-method-step.component";
import { ShippingAddressStep } from "./shipping-step.component";

/**
 * Trang One-Page Checkout: gom các bước + hành động toàn cục (reload, quay lại bước).
 * Mọi step được tạo lazy qua getter, không tạo trong constructor.
 *
 * TODO(BUSINESS): đánh số bước trong tài liệu không thống nhất (TC_CHK_001 gọi Shipping Method là "bước 3",
 * TC_CHK_008 gọi Payment là "bước 3"). Code dùng tên bước (billing/shipping_method/payment/review), không dùng số.
 */
export class OnePageCheckoutPage extends BasePage {
  private _login?: LoginStep;
  private _billing?: BillingStep;
  private _shippingAddress?: ShippingAddressStep;
  private _shippingMethod?: ShippingMethodStep;
  private _payment?: PaymentStep;
  private _review?: ReviewStep;

  get login(): LoginStep { return (this._login ??= new LoginStep(this.page)); }
  get billing(): BillingStep { return (this._billing ??= new BillingStep(this.page)); }
  get shippingAddress(): ShippingAddressStep { return (this._shippingAddress ??= new ShippingAddressStep(this.page)); }
  get shippingMethod(): ShippingMethodStep { return (this._shippingMethod ??= new ShippingMethodStep(this.page)); }
  get payment(): PaymentStep { return (this._payment ??= new PaymentStep(this.page)); }
  get review(): ReviewStep { return (this._review ??= new ReviewStep(this.page)); }

  // ---- Điều hướng ----
  async goto(): Promise<void> {
    const prefix = process.env.MAHO_STOREFRONT_PATH_PREFIX ?? "/";
    const checkoutPath = `${prefix.endsWith("/") ? prefix : `${prefix}/`}checkout/onepage/`;
    await this.page.goto(checkoutPath);
  }

  async expectOnCheckout(): Promise<void> {
    await expect(this.page).toHaveURL(/\/checkout\/onepage/);
  }

  /** TC_CHK_008: F5. */
  async reload(): Promise<void> {
    await this.page.reload({ waitUntil: "domcontentloaded" });
  }

  async expectCurrentStep(step: CheckoutStepId): Promise<void> {
    const section = step === "shipping_method" ? "shipping-method" : step;
    await expect(this.page.locator(`[id="onestep-${section}"]`)).toBeVisible();
  }

  /** This layout has no active step; report its one-page state explicitly. */
  async getCurrentStep(): Promise<string> {
    await this.expectOnCheckout();
    return "onepage";
  }

  // ---- Quay lại bước trước bằng link Edit/Change ở khối progress (TC_CHK_007) ----
  // TODO(LOCATOR): OpenMage: <span class="changelink"><a href="#billing">Change</a></span> trong #checkout-progress-wrapper.
  // Tài liệu dùng chữ "Edit" -> chấp nhận cả Edit/Change.
  private editLink(block: "billing" | "shipping" | "shipping_method" | "payment") {
    return this.page
      .locator(`[id="${block}-progress-opcheckout"]`)
      .getByRole("link", { name: /Edit|Change/i });
  }

  async editBilling(): Promise<void> {
    const edit = this.editLink("billing");
    if (await edit.count()) await edit.click();
    else await this.page.locator('[id="onestep-billing"]').scrollIntoViewIfNeeded();
  }

  async editShippingMethod(): Promise<void> {
    const edit = this.editLink("shipping_method");
    if (await edit.count()) await edit.click();
    else await this.page.locator('[id="onestep-shipping-method"]').scrollIntoViewIfNeeded();
  }

  // ---- Flow tổng hợp (tiền điều kiện cho các TC phía sau) ----
  /** Khách vãng lai: Billing (ship to this address) -> chọn shipping method, dừng ở bước Payment. */
  async guestToPayment(billing: AddressData, shippingMethod: string | RegExp = /Flat Rate/i): Promise<void> {
    await this.login.continueAsGuest();
    await this.billing.fillAddress(billing);
    await this.billing.setShipToSameAddress(true);
    await this.billing.clickContinue();
    await this.shippingMethod.selectMethod(shippingMethod);
    await this.shippingMethod.clickContinue();
    await this.payment.expectActive();
  }

  /** Từ Payment sang Review với phương thức không cần nhập thẻ (VD COD/Check-Money Order). */
  async paymentToReview(code: string = PaymentCode.checkMoneyOrder): Promise<void> {
    await this.payment.selectMethod(code);
    await this.payment.clickContinue();
    await this.review.expectActive();
  }

  async guestToReview(billing: AddressData, code: string = PaymentCode.checkMoneyOrder): Promise<void> {
    await this.guestToPayment(billing);
    await this.paymentToReview(code);
  }
}
