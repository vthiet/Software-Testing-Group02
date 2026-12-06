import { expect, type Locator, type Page } from "@playwright/test";
import type { AddressData } from "./checkout.types";

/** Form địa chỉ dùng chung cho Billing và Shipping (id dạng "billing:firstname" / "shipping:firstname"). */
export class AddressForm {
  constructor(
    private readonly page: Page,
    private readonly prefix: "billing" | "shipping",
  ) {}

  // ---- Locator (lazy) ----
  private field(name: string): Locator {
    // Dùng [id="..."] vì id chứa dấu ":" 
    return this.page.locator(`[id="${this.prefix}:${name}"]`);
  }

  private get savedAddressSelect(): Locator {
    return this.page.locator(`[id="${this.prefix}-address-select"]`);
  }

  async hasSavedAddressSelector(): Promise<boolean> {
    return (await this.savedAddressSelect.count()) > 0;
  }

  private get emailInput(): Locator { return this.field("email"); }
  private get countrySelect(): Locator { return this.field("country_id"); }
  private get regionSelect(): Locator { return this.field("region_id"); }
  private get regionText(): Locator { return this.field("region"); }
  private get postcodeInput(): Locator { return this.field("postcode"); }
  private get telephoneInput(): Locator { return this.field("telephone"); }

  /** Thông báo lỗi validation client-side (Prototype): div#advice-<rule>-<prefix>:<field> */
  private errorOf(name: string): Locator {
    // TODO(LOCATOR): id advice theo OpenMage, ví dụ advice-validate-email-billing:email, advice-required-entry-billing:telephone
    return this.page.locator(`[id^="advice-"][id$="${this.prefix}:${name}"]`);
  }

  // ---- Hành động ----
  async fill(data: AddressData): Promise<void> {
    if (data.email !== undefined) await this.emailInput.fill(data.email);
    await this.field("firstname").fill(data.firstName);
    await this.field("lastname").fill(data.lastName);
    if (data.company) await this.field("company").fill(data.company);
    await this.field("street1").fill(data.street);
    // Chọn country trước vì đổi country sẽ nạp lại danh sách region
    if (data.country) await this.selectCountry(data.country);
    await this.field("city").fill(data.city);
    if (data.region) await this.setRegion(data.region);
    await this.postcodeInput.fill(data.postcode);
    await this.telephoneInput.fill(data.telephone);
  }

  async selectCountry(label: string): Promise<void> {
    await this.countrySelect.selectOption({ label });
  }

  async setRegion(label: string): Promise<void> {
    if (await this.regionSelect.isVisible()) await this.regionSelect.selectOption({ label });
    else await this.regionText.fill(label);
  }

  async setEmail(value: string): Promise<void> { await this.emailInput.fill(value); }
  async setTelephone(value: string): Promise<void> { await this.telephoneInput.fill(value); }
  async setPostcode(value: string): Promise<void> { await this.postcodeInput.fill(value); }

  /** TC_CHK_004: dropdown địa chỉ đã lưu của khách đã đăng nhập. */
  async selectSavedAddress(optionLabel: string): Promise<void> {
    // TODO(LOCATOR): option text của dropdown địa chỉ đã lưu thường là "Tên, Đường, Thành phố, Vùng, Zip, Quốc gia"
    // -> truyền vào chuỗi đầy đủ hoặc đổi sang chọn theo index/value nếu khó khớp.
    await this.savedAddressSelect.selectOption({ label: optionLabel });
  }

  async getSelectedSavedAddressText(): Promise<string> {
    return this.savedAddressSelect.locator("option:checked").innerText();
  }

  async getSavedAddressOptions(): Promise<string[]> {
    return this.savedAddressSelect.locator("option").allInnerTexts();
  }

  // ---- Đọc giá trị (TC_CHK_007) ----
  async getValues(): Promise<Record<string, string>> {
    const names = ["firstname", "lastname", "street1", "city", "postcode", "telephone"];
    const out: Record<string, string> = {};
    for (const n of names) out[n] = await this.field(n).inputValue();
    if (await this.emailInput.count()) out["email"] = await this.emailInput.inputValue();
    return out;
  }

  async expectValuesMatch(data: AddressData): Promise<void> {
    await expect(this.field("firstname")).toHaveValue(data.firstName);
    await expect(this.field("lastname")).toHaveValue(data.lastName);
    await expect(this.field("street1")).toHaveValue(data.street);
    await expect(this.field("city")).toHaveValue(data.city);
    await expect(this.postcodeInput).toHaveValue(data.postcode);
    await expect(this.telephoneInput).toHaveValue(data.telephone);
    if (data.email !== undefined) await expect(this.emailInput).toHaveValue(data.email);
  }

  // ---- Validation (TC_CHK_005, 006) ----
  async expectFieldError(name: "email" | "telephone" | "postcode" | "firstname" | "street1" | "city", message?: string | RegExp): Promise<void> {
    const err = this.errorOf(name);
    if (await err.count()) {
      await expect(err.first()).toBeVisible();
      if (message) await expect(err.first()).toContainText(message);
      return;
    }

    // Maho's checkout uses the Validation library and native input constraints;
    // it does not render Magento's advice-* nodes for every invalid field.
    await expect.poll(async () => this.field(name).evaluate((element) => {
      const input = element as HTMLInputElement;
      return !input.checkValidity() || input.classList.contains("validation-failed");
    })).toBe(true);
  }

  async expectNoFieldError(name: "email" | "telephone" | "postcode"): Promise<void> {
    await expect(this.errorOf(name)).toHaveCount(0);
  }
}
