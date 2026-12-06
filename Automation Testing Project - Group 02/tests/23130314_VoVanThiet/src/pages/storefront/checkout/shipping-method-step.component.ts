import { expect, type Locator } from "@playwright/test";
import { CheckoutStep } from "./checkout-step.base";
import type { CheckoutStepId } from "./checkout.types";

/** Bước: Shipping Method (TC_CHK_001, 002, 003, 006, 007). */
export class ShippingMethodStep extends CheckoutStep {
  protected readonly stepId: CheckoutStepId = "shipping_method";

  protected get continueButton(): Locator {
    return this.page.locator("#shipping-method-buttons-container button");
  }

  private get methodRadios(): Locator {
    return this.content.locator('input[name="shipping_method"]');
  }

  /** Label của radio: "Flat Rate - Fixed $10.00". TODO(LOCATOR): cấu trúc dl/dt/dd + label của OpenMage. */
  private async radioByLabel(label: string | RegExp): Promise<Locator> {
    const labels = this.content.locator("label[for]").filter({ hasText: label });
    if (await labels.count()) {
      const id = await labels.first().getAttribute("for");
      if (id) return this.content.locator(`input[name="shipping_method"]#${id}`);
    }

    // A shipping method can be a group title (for example “Flat Rate”) while
    // its selectable rate label is “Fixed $5.00”. In that case select the
    // first rate under the matching <dt> group.
    const group = this.content.locator("dt").filter({ hasText: label }).first();
    if (await group.count()) {
      const groupedRadio = group.locator("xpath=following-sibling::dd[1]").locator('input[name="shipping_method"]').first();
      if (await groupedRadio.count()) return groupedRadio;
    }

    const onlyRadio = this.methodRadios.first();
    if (await this.methodRadios.count() === 1) return onlyRadio;
    throw new Error(`No shipping rate matches ${String(label)}`);
  }

  // TODO(LOCATOR): thông báo "no quotes": OpenMage render <p><strong>Sorry, no quotes are available for this order at this time.</strong></p>
  private get noQuotesMessage(): Locator {
    return this.content.locator(".no-rates, p").filter({ hasText: /no (shipping )?quotes/i }).first();
  }

  async selectMethod(label: string | RegExp): Promise<void> {
    const radio = await this.radioByLabel(label);
    const id = await radio.getAttribute("id");
    if (!id) throw new Error(`Shipping rate ${String(label)} has no associated label`);
    await this.content.locator(`label[for="${id}"]`).click();
  }

  async getAvailableMethodTexts(): Promise<string[]> {
    return (await this.content.locator("li label, dd label").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
  }

  /** TC_CHK_007: phương thức đang được chọn. */
  async expectMethodSelected(label: string | RegExp): Promise<void> {
    await expect(await this.radioByLabel(label)).toBeChecked();
  }

  /** TC_CHK_001/002: các tùy chọn vận chuyển phải tồn tại (không kiểm tra theo zip ở mức UI, chỉ kiểm tra có tùy chọn). */
  async expectHasMethods(): Promise<void> {
    await expect(this.methodRadios.first()).toHaveCount(1);
    const firstRadio = this.methodRadios.first();
    const id = await firstRadio.getAttribute("id");
    await expect(this.content.locator(`label[for="${id}"]`)).toBeVisible();
  }

  /**
   * TC_CHK_003: không có phương thức vận chuyển -> báo lỗi và không được sang bước Payment.
   * TODO(BUSINESS): câu thông báo trong tài liệu: "Sorry, no shipping quotes are available for this order at this time."
   * Bản OpenMage gốc: "Sorry, no quotes are available for this order at this time." -> cần đối chiếu với Maho.
   */
  async expectNoQuotes(message: string | RegExp = /no (shipping )?quotes are available/i): Promise<void> {
    await expect(this.noQuotesMessage).toContainText(message);
    await expect(this.methodRadios).toHaveCount(0);
  }

  /** TC_CHK_003: nút Continue bị khóa hoặc không bấm chuyển bước được. */
  async expectCannotContinue(): Promise<void> {
    // TODO(BUSINESS): Maho có "khóa" nút (disabled) hay chỉ hiện validation khi bấm Continue mà chưa chọn method? Chọn 1 cách kiểm tra.
    const btn = this.continueButton;
    if ((await btn.count()) === 0 || !(await btn.isVisible())) return;
    if (await btn.isDisabled()) return;
    await btn.click();
    await expect(this.page.locator('[id="opc-payment"]')).not.toHaveClass(/\bactive\b/);
  }
}
