import { expect, type Locator } from "@playwright/test";
import { CheckoutStep } from "./checkout-step.base";
import type { CheckoutStepId, CreditCardData } from "./checkout.types";

/** Mã phương thức thanh toán (value của radio payment[method]). TODO(BUSINESS): xác nhận mã thực tế ở Maho. */
export const PaymentCode = {
  checkMoneyOrder: "checkmo",
  cashOnDelivery: "cashondelivery",
  // TODO(BUSINESS): TC_CHK_012 "Credit Card Gateway Sandbox" - chưa rõ module/mã (ccsave? authorizenet? stripe?).
  creditCard: "ccsave",
} as const;

/** Bước: Payment Method (TC_CHK_008, 011, 012, 013). */
export class PaymentStep extends CheckoutStep {
  protected readonly stepId: CheckoutStepId = "payment";

  protected get continueButton(): Locator {
    return this.page.locator("#payment-buttons-container button");
  }

  private get methodRadios(): Locator {
    return this.page.locator('input[name="payment[method]"]');
  }

  private radio(code: string): Locator {
    return this.page.locator(`input[name="payment[method]"][value="${code}"]`);
  }

  // ---- Form thẻ (TODO(LOCATOR): id theo module ccsave của OpenMage, phụ thuộc cổng thanh toán thật) ----
  private get ccType(): Locator { return this.page.locator('[id$="_cc_type"]').first(); }
  private get ccOwner(): Locator { return this.page.locator('[id$="_cc_owner"]').first(); }
  private get ccNumber(): Locator { return this.page.locator('[id$="_cc_number"]').first(); }
  private get ccExpMonth(): Locator { return this.page.locator('[id$="_expiration"]').first(); }
  private get ccExpYear(): Locator { return this.page.locator('[id$="_expiration_yr"]').first(); }
  private get ccCvv(): Locator { return this.page.locator('[id$="_cc_cid"]').first(); }

  async selectMethod(code: string): Promise<void> {
    const radio = this.radio(code);
    const id = await radio.getAttribute("id");
    const label = id ? this.page.locator(`label[for="${id}"]`) : this.page.locator("label").filter({ has: radio });
    if (id && await label.count()) await label.click();
    else await radio.check({ force: true });
  }

  async fillCreditCard(card: CreditCardData): Promise<void> {
    if (card.type) await this.ccType.selectOption({ label: card.type });
    if (card.owner) await this.ccOwner.fill(card.owner);
    await this.ccNumber.fill(card.number);
    await this.ccExpMonth.selectOption(card.expMonth);
    await this.ccExpYear.selectOption(card.expYear);
    await this.ccCvv.fill(card.cvv);
  }

  /** TC_CHK_011 */
  async getAvailableMethodCodes(): Promise<string[]> {
    return this.methodRadios.evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  }

  async expectMethodAvailable(code: string): Promise<void> {
    const radio = this.radio(code);
    const id = await radio.getAttribute("id");
    if (id && await this.page.locator(`label[for="${id}"]`).count()) {
      await expect(this.page.locator(`label[for="${id}"]`)).toBeVisible();
    } else {
      await expect(radio).toBeAttached();
    }
  }

  async expectMethodAbsent(code: string): Promise<void> {
    await expect(this.radio(code)).toHaveCount(0);
  }

  /** TC_CHK_011: chỉ có đúng danh sách phương thức mong đợi (VD ['cashondelivery']). */
  async expectOnlyMethods(codes: string[]): Promise<void> {
    await expect.poll(async () => (await this.getAvailableMethodCodes()).sort()).toEqual([...codes].sort());
  }
}
