import { expect, type Locator } from "@playwright/test";
import { CheckoutStep } from "./checkout-step.base";
import type { CheckoutStepId } from "./checkout.types";

/** Bước "Checkout Method" (Guest / Register / Login). TC_CHK_001, 002, 016. */
export class LoginStep extends CheckoutStep {
  protected readonly stepId: CheckoutStepId = "login";

  // ---- Locator (lazy) ----
  private get guestRadio(): Locator { return this.page.locator('[id="login:guest"]'); }
  private get registerRadio(): Locator { return this.page.locator('[id="login:register"]'); }
  protected get continueButton(): Locator { return this.page.locator("#onepage-guest-register-button"); }
  // Maho's one-page checkout links to the regular account login page and
  // returns to checkout through the `referer` query parameter.
  private get accountLoginLink(): Locator {
    return this.page.getByRole("link", { name: "Login", exact: true });
  }
  private get emailInput(): Locator { return this.page.locator("#email"); }
  private get passwordInput(): Locator { return this.page.locator("#pass"); }
  private get loginButton(): Locator {
    return this.page.getByRole("button", { name: "Login", exact: true });
  }

  /**
   * TC_CHK_001/002: tiền điều kiện "Allow Guest Checkout = Yes".
   * TODO(BUSINESS): Nếu Maho bỏ bước "Checkout Method" khi bật guest checkout, thì bước này không xuất hiện -> bỏ qua an toàn.
   */
  async continueAsGuest(): Promise<void> {
    if (!(await this.guestRadio.isVisible())) return;
    await this.guestRadio.check();
    await this.clickContinue();
  }

  async isVisible(): Promise<boolean> {
    return this.content.isVisible();
  }

  /** TC_CHK_016: đăng nhập ngay trong checkout. */
  async login(email: string, password: string): Promise<void> {
    await this.accountLoginLink.click();
    await expect(this.page).toHaveURL(/\/customer\/account\/login(?:\/|$)/);
    await expect(this.emailInput).toBeVisible();
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);

    const checkoutReturn = this.page.waitForURL(
      (url) => /\/checkout\/(?:onepage|cart)\/?$/.test(url.pathname),
      { waitUntil: "domcontentloaded" },
    );
    await this.loginButton.click();
    await checkoutReturn;
  }

  async expectRegisterOptionAbsent(): Promise<void> {
    await expect(this.registerRadio).toHaveCount(0);
  }
}
