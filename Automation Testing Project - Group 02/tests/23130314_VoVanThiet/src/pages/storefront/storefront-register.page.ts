import { expect, Locator, Page } from "@playwright/test";
import { BasePage } from "../base.page";

export interface RegisterData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  subscribeNewsletter?: boolean;
}

export class StorefrontRegisterPage extends BasePage {
  constructor(page: Page) {
    super(page);
  }

  // --- Locators (Getters) ---
  private get registerTab(): Locator {
    return this.page.locator('label[for="tab-register"]');
  }

  get firstNameInput(): Locator {
    return this.page.locator("#firstname");
  }

  get lastNameInput(): Locator {
    return this.page.locator("#lastname");
  }

  get emailInput(): Locator {
    return this.page.locator("#email_address_register");
  }

  get signUpNewsletterCheckbox(): Locator {
    return this.page.locator("#is_subscribed_register");
  }

  get passwordInput(): Locator {
    return this.page.locator("#password_register");
  }

  get confirmPasswordInput(): Locator {
    return this.page.locator("#confirmation_register");
  }

  get registerButton(): Locator {
    return this.page.getByRole("button", {
      name: "Register",
      exact: true,
    });
  }

  // --- Actions ---
  async goto(): Promise<void> {
    const path = process.env.MAHO_REGISTER_PATH;
    if (!path) throw new Error("MAHO_REGISTER_PATH is required in .env");

    await this.page.goto(path);
    await this.selectRegisterTab();
    await expect(this.emailInput).toBeVisible();
  }

  async selectRegisterTab(): Promise<void> {
    if (await this.registerTab.isVisible()) {
      await this.registerTab.click();
    }
  }

  async fillForm({
    firstName,
    lastName,
    email,
    password,
    confirmPassword,
    subscribeNewsletter,
  }: RegisterData): Promise<void> {
    await this.firstNameInput.fill(firstName);
    await this.lastNameInput.fill(lastName);
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.confirmPasswordInput.fill(confirmPassword);

    if (subscribeNewsletter !== undefined) {
      const isChecked = await this.signUpNewsletterCheckbox.isChecked();
      if (subscribeNewsletter && !isChecked) {
        await this.signUpNewsletterCheckbox.check({ force: true });
      } else if (!subscribeNewsletter && isChecked) {
        await this.signUpNewsletterCheckbox.uncheck({ force: true });
      }
    }
  }

  async register(data: RegisterData): Promise<void> {
    await this.fillForm(data);
    await this.registerButton.click();
  }
}
