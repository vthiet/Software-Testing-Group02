import { expect, type Locator, type Page } from "@playwright/test";
import { BasePage } from "../base.page";

export class AdminLoginPage extends BasePage {

  constructor(page: Page) {
    super(page);
  }
  private get username(): Locator {
    return this.page.locator('#username, input[name="login[username]"]').first();
  }
  private get password(): Locator {
    return this.page.locator('#login, input[name="login[password]"]').first();
  }
  private get loginButton(): Locator{
    return this.page.locator('input.form-button[type="submit"], button[type="submit"]').first();
  }
  private get dashboardMarker(): Locator{
    return this.page.locator("#nav");
  }

  async goto(): Promise<void> {
    const adminPath = process.env.MAHO_ADMIN_PATH ?? "/admin2941834";
    await this.page.goto(adminPath);
  }

  async login(
    user = process.env.MAHO_ADMIN_USER ?? "demo",
    pass = process.env.MAHO_ADMIN_PASS ?? "demo1234demo1234",
  ): Promise<void> {
    await this.goto();
    await this.username.fill(user);
    await this.password.fill(pass);
    await this.loginButton.click();
    await expect(this.dashboardMarker).toBeVisible();
  }
}
