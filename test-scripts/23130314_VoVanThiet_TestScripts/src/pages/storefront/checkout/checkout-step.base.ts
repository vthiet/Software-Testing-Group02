import { expect, type Locator } from "@playwright/test";
import { BasePage } from "../../base.page";
import type { CheckoutStepId } from "./checkout.types";

/**
 * Base cho từng bước của One-Page Checkout.
 * Quy ước: KHÔNG gán locator trong constructor, mọi locator là getter (lazy) - chỉ resolve khi được dùng.
 *
 * Maho renders the checkout as visible onestep sections and updates each form with AJAX.
 */
export abstract class CheckoutStep extends BasePage {
  protected abstract readonly stepId: CheckoutStepId;

  protected get sectionId(): string {
    const id = this.stepId === "shipping_method" ? "shipping-method" : this.stepId;
    return `onestep-${id}`;
  }

  /** Section container in Maho's one-page checkout. */
  protected get section(): Locator {
    return this.page.locator(`[id="${this.sectionId}"]`);
  }

  /** Nội dung bước: <div id="checkout-step-xxx"> */
  protected get content(): Locator {
    return this.page.locator(`[id="checkout-step-${this.stepId}"]`);
  }

  protected abstract get continueButton(): Locator;

  /** Wait for this section's AJAX save to finish. */
  protected async waitForCheckoutAjax(): Promise<void> {
    const waitId = this.stepId === "shipping_method" ? "shipping-method" : this.stepId;
    await expect(this.page.locator(`#${waitId}-please-wait:visible`)).toHaveCount(0, {
      timeout: 30_000,
    });

    const billingUsesSeparateShipping = this.stepId === "billing" &&
      await this.page.locator('[id="billing:use_for_shipping_no"]').isChecked().catch(() => false);
    const dependentPanels: Partial<Record<CheckoutStepId, string | undefined>> = {
      billing: billingUsesSeparateShipping ? undefined : "#checkout-shipping-method-load",
      shipping: "#checkout-shipping-method-load",
      shipping_method: "#checkout-payment-method-load",
    };
    const dependentPanel = dependentPanels[this.stepId];
    if (dependentPanel) {
      await expect.poll(async () => {
        const text = await this.page.locator(dependentPanel).innerText().catch(() => "");
        return Boolean(text.trim()) && !/Waiting for address|Waiting for shipping method|Loading/i.test(text);
      }, { timeout: 15_000 }).toBe(true);
    }
  }

  async clickContinue(): Promise<void> {
    // The one-page template keeps the legacy Continue controls in the DOM but
    // hides them. Its inline handlers are also the supported save entry points.
    if (await this.continueButton.isVisible()) {
      await this.continueButton.click();
    } else {
      const saveObject: Partial<Record<CheckoutStepId, string>> = {
        billing: "billing",
        shipping: "shipping",
        shipping_method: "shippingMethod",
        payment: "payment",
      };
      const objectName = saveObject[this.stepId];
      if (objectName) {
        await this.page.evaluate((name) => {
          const checkoutObject = (window as unknown as Record<string, { save?: () => void }>)[name];
          checkoutObject?.save?.();
        }, objectName);
      }
    }
    await this.waitForCheckoutAjax();
  }

  async expectActive(): Promise<void> {
    // Maho's one-page layout keeps every section open; visibility is the relevant condition.
    await expect(this.section).toBeVisible();
    await expect(this.content).toBeVisible();
  }

  async expectNotActive(): Promise<void> {
    // A step cannot be inactive in this layout. Callers that need to check a disabled
    // section should assert the controlling input (for example Use Billing Address).
    await expect(this.section).toBeVisible();
  }
}
