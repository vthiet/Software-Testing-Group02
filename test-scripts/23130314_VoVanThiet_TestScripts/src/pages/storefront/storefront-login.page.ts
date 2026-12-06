import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "../base.page";

export interface StorefrontLoginData {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export class StorefrontLoginPage extends BasePage {

  constructor(page: Page) {
    super(page);
  }

  /**
   * <label for="tab-login">Login</label>
   * @private
   */
  private get loginTab(): Locator {
    return this.page.locator('label[for="tab-login"]');
  }

  /**
   * <input type="email" autocomplete="on" autocapitalize="off" autocorrect="off" spellcheck="false" name="login[username]" value="adsf@gmail.com" id="email" class="input-text required-entry validate-email" title="Email Address" aria-required="true">
   * @private
   */
  private get emailInput(): Locator {
    return this.page.locator("#email");
  }

  /**
   * <input type="password" name="login[password]" class="input-text required-entry validate-password min-pass-length-7" id="pass" title="Password" autocomplete="off" aria-required="true">
   * @private
   */
  private get passwordInput(): Locator {
    return this.page.locator("#pass");
  }

  /**
   * <input type="checkbox" name="remember_me" class="checkbox" id="remember_mebQMfATiqgS" checked="checked" title="Remember Me">
   * @private
   */
  private get rememberCheckbox(): Locator {
    return this.page.getByLabel("Remember Me");
  }

  /**
   * <button type="submit" class="button" title="Login" name="send" id="send2"><span>Login</span></button>
   * @private
   */
  private get loginButton(): Locator {
    return this.page.getByRole("button", { name: "Login" , exact: true });
  }

  async goto(): Promise<void> {
    const path = process.env.MAHO_LOGIN_PATH;
    if (!path) throw new Error("MAHO_LOGIN_PATH is required in .env");

    await this.page.goto(path);
    await this.selectLoginTab();
    await expect(this.emailInput).toBeVisible();
  }

  async selectLoginTab(): Promise<void> {
    if (await this.loginTab.isVisible()) await this.loginTab.click();
  }

  async login({ email, password, rememberMe }: StorefrontLoginData): Promise<void> {
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    if (rememberMe) await this.rememberCheckbox.check();
    await this.loginButton.click();
  }

  /** Navigate to login page (falls back to /customer/account/login/), submit credentials, and assert account dashboard URL. */
  async loginAs(email: string, password: string): Promise<void> {
    const path = process.env.MAHO_LOGIN_PATH ?? "/customer/account/login/";
    await this.page.goto(path);
    await this.selectLoginTab();
    await expect(this.emailInput).toBeVisible();

    // The login URL itself also contains /customer/account. Wait for the
    // post-login account page so callers do not start navigating while the
    // form submission is still in flight.
    const accountNavigation = this.page.waitForURL(
      (url) =>
        /\/customer\/account(?:\/|$)/.test(url.pathname) &&
        !/\/customer\/account\/login(?:\/|$)/.test(url.pathname),
      { waitUntil: "domcontentloaded" },
    );
    await this.login({ email, password });
    await accountNavigation;
  }
}
