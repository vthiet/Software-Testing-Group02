import { expect, type Locator } from "@playwright/test";
import { AddressForm } from "./address-form.component";
import { CheckoutStep } from "./checkout-step.base";
import type { AddressData, CheckoutStepId } from "./checkout.types";

/** Bước 2 (chỉ hiện khi chọn "Ship to different address"): Shipping Address (TC_CHK_002, 003, 006). */
export class ShippingAddressStep extends CheckoutStep {
  protected readonly stepId: CheckoutStepId = "shipping";

  private _form?: AddressForm;
  get form(): AddressForm {
    return (this._form ??= new AddressForm(this.page, "shipping"));
  }

  protected get continueButton(): Locator {
    return this.page.locator("#shipping-buttons-container button");
  }

  /** In the one-page layout, shipping inputs stay visible but are disabled when billing is reused. */
  override async expectNotActive(): Promise<void> {
    await expect(this.page.locator('[id="shipping:same_as_billing"]')).toBeChecked();
  }

  async fillAddress(data: AddressData): Promise<void> {
    await this.form.fill(data);
  }
}
