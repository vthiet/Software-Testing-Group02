import { expect, type Locator } from "@playwright/test";
import { parseMoney } from "../../utils/money";
import { BasePage } from "../base.page";

/** Trang chi tiết sản phẩm (PDP) - TC_CHK_009, và để thêm hàng vào giỏ làm tiền điều kiện. */
export class ProductDetailPage extends BasePage {
  private get qtyInput(): Locator { return this.page.locator("#qty"); }
  private get addToCartButton(): Locator { return this.page.locator("button.btn-cart").first(); }

  // TODO(LOCATOR): giá niêm yết trên PDP: .product-shop .price-box .price (đã bỏ giá "Old Price")
  private get priceLabel(): Locator {
    return this.page.locator(".product-shop .price-box .special-price .price, .product-shop .price-box .regular-price .price, .product-shop .price-box .price").first();
  }
  // TODO(LOCATOR): khi có Catalog Price Rule giảm giá, OpenMage/Maho hiển thị giá gốc ở .old-price .price và giá sau giảm ở .special-price .price
  private get oldPriceLabel(): Locator {
    return this.page.locator(".product-shop .price-box .old-price .price").first();
  }
  private get specialPriceLabel(): Locator {
    return this.page.locator(".product-shop .price-box .special-price .price").first();
  }
  // TODO(LOCATOR): dropdown chuyển Store View ở header/footer Storefront (OpenMage: #select-store)
  private get storeSwitcherSelect(): Locator {
    return this.page.locator("#select-store, .store-switcher select").first();
  }

  /**
   * TODO(BUSINESS): URL key của "POLO-PARENT-01" chưa biết; test truyền path vào (VD "polo-parent-01.html").
   * TODO(BUSINESS): POLO-PARENT-01 là sản phẩm Configurable (parent): giá hiển thị có thể là "As low as" hoặc phụ thuộc
   * lựa chọn Color/Size -> cần chọn option trước khi đọc giá và add to cart (xem selectOption bên dưới).
   */
  async goto(urlPath: string): Promise<void> {
    await this.page.goto(urlPath.startsWith("/") ? urlPath : `/${urlPath}`);
  }

  async reload(): Promise<void> {
    await this.page.reload({ waitUntil: "domcontentloaded" });
  }

  async getPrice(): Promise<number> {
    if ((await this.specialPriceLabel.count()) > 0) {
      return this.getSpecialPrice();
    }
    return parseMoney(await this.priceLabel.innerText());
  }

  /** Đọc giá gốc (khi sản phẩm đang có Catalog Price Rule / Special Price). */
  async getRegularPrice(): Promise<number> {
    if ((await this.oldPriceLabel.count()) > 0) {
      return parseMoney(await this.oldPriceLabel.innerText());
    }
    return this.getPrice();
  }

  /** Đọc giá khuyến mãi (.special-price .price) nếu có. */
  async getSpecialPrice(): Promise<number> {
    return parseMoney(await this.specialPriceLabel.innerText());
  }

  async hasSpecialPrice(): Promise<boolean> {
    return (await this.specialPriceLabel.count()) > 0;
  }

  /** TC_PRE_001: Chuyển Store View (VD "us_en" / "eu_en" hoặc label hiển thị trên dropdown). */
  async switchStoreView(storeLabelOrValue: string): Promise<void> {
    // TODO(LOCATOR): có store dùng <select id="select-store">, có store dùng link/query ?___store=<code>
    if ((await this.storeSwitcherSelect.count()) > 0) {
      await this.storeSwitcherSelect.selectOption({ label: storeLabelOrValue }).catch(async () => {
        await this.storeSwitcherSelect.selectOption(storeLabelOrValue);
      });
      await this.page.waitForLoadState("domcontentloaded");
    } else {
      const currentUrl = new URL(this.page.url());
      currentUrl.searchParams.set("___store", storeLabelOrValue);
      await this.page.goto(currentUrl.toString());
    }
  }

  /** TODO(LOCATOR): dropdown thuộc tính của configurable: select#attribute{id} hoặc .super-attribute-select */
  async selectConfigurableOption(attributeLabel: string, optionLabel: string): Promise<void> {
    const dd = this.page.locator("dl dt label", { hasText: attributeLabel }).locator("xpath=following::select[1]");
    await dd.selectOption({ label: optionLabel });
  }

  async setQty(qty: number): Promise<void> {
    await this.qtyInput.fill(String(qty));
  }

  async addToCart(qty?: number): Promise<void> {
    if (qty !== undefined) await this.setQty(qty);
    const configurableOptions = this.page.locator("select.super-attribute-select");
    for (const option of await configurableOptions.all()) {
      if (await option.inputValue()) continue;
      await expect.poll(() => option.locator("option").count()).toBeGreaterThan(1);
      const value = await option.locator("option").evaluateAll((choices) =>
        choices.map((choice) => (choice as HTMLOptionElement).value).find(Boolean),
      );
      if (value) await option.selectOption(value);
    }

    const form = this.page.locator("#product_addtocart_form");
    await expect(form).toBeVisible();
    const cartCount = this.page.locator(".header-minicart .count").first();
    const initialCartCount = Number.parseInt((await cartCount.innerText().catch(() => "0")).replace(/\D/g, "") || "0", 10);
    const addResponse = this.page.waitForResponse((response) =>
      new URL(response.url()).pathname.includes("/checkout/cart/add/"),
    );
    await this.addToCartButton.click();
    const payload = await (await addResponse).json() as { success?: boolean; error?: string };
    expect(payload.success, payload.error).toBe(true);
    await expect.poll(async () =>
      Number.parseInt((await cartCount.innerText().catch(() => "0")).replace(/\D/g, "") || "0", 10) > initialCartCount,
    ).toBe(true);
    const prefix = process.env.MAHO_STOREFRONT_PATH_PREFIX ?? "/";
    await this.page.goto(`${prefix.endsWith("/") ? prefix : `${prefix}/`}checkout/cart/`);
    await expect(this.page.locator("#shopping-cart-table tbody tr").first()).toBeVisible();
  }
}
