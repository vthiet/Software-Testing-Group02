import { expect, type Locator } from "@playwright/test";
import { AddressForm } from "./address-form.component";
import { CheckoutStep } from "./checkout-step.base";
import type { AddressData, CheckoutStepId } from "./checkout.types";

/** Bước 1: Billing Address (TC_CHK_001, 002, 004, 005, 006, 007). */
export class BillingStep extends CheckoutStep {
  protected readonly stepId: CheckoutStepId = "billing";

  private _form?: AddressForm;
  /** Form được tạo lazy lần đầu truy cập. */
  get form(): AddressForm {
    return (this._form ??= new AddressForm(this.page, "billing"));
  }

  protected get continueButton(): Locator {
    return this.page.locator("#billing-buttons-container button");
  }

  // TODO(LOCATOR): radio "Ship to this address" / "Ship to different address" (name=billing[use_for_shipping])
  private get shipToThisAddress(): Locator { return this.page.locator('[id="billing:use_for_shipping_yes"]'); }
  private get shipToDifferentAddress(): Locator { return this.page.locator('[id="billing:use_for_shipping_no"]'); }

  async fillAddress(data: AddressData): Promise<void> {
    await this.form.fill(data);
  }

  /** true = "Ship to this address", false = "Ship to different address". */
  async setShipToSameAddress(same: boolean): Promise<void> {
    await (same ? this.shipToThisAddress : this.shipToDifferentAddress).check();
  }

  async expectShipToSameAddressSelected(expected = true): Promise<void> {
    if (expected) await expect(this.shipToThisAddress).toBeChecked();
    else await expect(this.shipToDifferentAddress).toBeChecked();
  }

  /** TC_CHK_005/006: nhấn Continue nhưng KHÔNG chờ chuyển bước (vì dự kiến bị chặn). */
  async clickContinueExpectingBlocked(): Promise<void> {
    // The one-page template hides the legacy button, but exposes the same save
    // handler through its checkout controller; invoking it runs field validation.
    if (await this.continueButton.isVisible()) await this.continueButton.click();
    else await this.page.evaluate(() => {
      const billing = (window as unknown as { billing?: { save?: () => void } }).billing;
      billing?.save?.();
    });
  }
}
