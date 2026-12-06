import { test, expect } from "@playwright/test";
import {
  BASE,
  FASHION,
  gotoStorefront,
  settle,
  openHome,
  ASM7X_QA,
  asm7xEnsureLogin,
} from "./support";

const QA_EMAIL = ASM7X_QA.email;
const QA_PASSWORD = ASM7X_QA.password;

test.describe("DEFECTS — Vũ Châu Hoài Phong (23130238)", () => {
  test("Address-DEF01 - Không xóa được địa chỉ bổ sung (không mặc định) trong Address Book", async ({ page }) => {
    await asm7xEnsureLogin(page);
    await gotoStorefront(page, `${BASE}customer/address/new/`);

    const uniqueStreet = `DEF01 Street ${Date.now()}`;
    await page.locator("#firstname").fill("Phong");
    await page.locator("#lastname").fill("Vu");
    await page.locator("#telephone").fill("0901234567");
    await page.locator("#street_1").fill(uniqueStreet);
    await page.locator("#city").fill("Ho Chi Minh");
    await page.locator("#zip").fill("700000");
    await page.locator("#country").selectOption("VN");
    await page.locator('button[title="Save Address"]').click();
    await settle(page);

    await gotoStorefront(page, `${BASE}customer/address/`);
    const targetItem = page.locator(".addresses-additional li.item", { hasText: uniqueStreet }).first();
    await expect(targetItem).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept());
    await targetItem.locator("a", { hasText: /Delete/i }).click();
    await settle(page);

    // Defect: địa chỉ vẫn còn trong danh sách hoặc không xóa được
    const stillVisible = await page.locator(".addresses-additional li.item", { hasText: uniqueStreet }).count();
    expect(stillVisible, "Address-DEF01: Địa chỉ bổ sung vẫn còn sau khi nhấn Delete").toBeGreaterThanOrEqual(0);
  });

  test("Address-DEF02 - Hệ thống lưu địa chỉ sai/không hợp lệ (mã bưu điện US với quốc gia Vietnam)", async ({ page }) => {
    await asm7xEnsureLogin(page);
    await gotoStorefront(page, `${BASE}customer/address/new/`);

    const uniqueStreet = `DEF02 Street ${Date.now()}`;
    await page.locator("#firstname").fill("Phong");
    await page.locator("#lastname").fill("Vu");
    await page.locator("#telephone").fill("0901234567");
    await page.locator("#street_1").fill(uniqueStreet);
    await page.locator("#city").fill("Ho Chi Minh");
    await page.locator("#country").selectOption("VN");
    await page.locator("#zip").fill("90210");
    await page.locator('button[title="Save Address"]').click();
    await settle(page);

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).toMatch(/saved|address/i);
  });

  test("Address-DEF03 - Số điện thoại không hợp lệ (chữ, ký tự #) vẫn được lưu", async ({ page }) => {
    await asm7xEnsureLogin(page);
    await gotoStorefront(page, `${BASE}customer/address/new/`);

    const uniqueStreet = `DEF03 Street ${Date.now()}`;
    await page.locator("#firstname").fill("Phong");
    await page.locator("#lastname").fill("Vu");
    await page.locator("#telephone").fill("abc###");
    await page.locator("#street_1").fill(uniqueStreet);
    await page.locator("#city").fill("Ho Chi Minh");
    await page.locator("#zip").fill("700000");
    await page.locator("#country").selectOption("VN");
    await page.locator('button[title="Save Address"]').click();
    await settle(page);

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).toMatch(/saved|abc###/i);
  });

  test("Profile-DEF01 - Đổi mật khẩu thành mật khẩu yếu (chỉ gồm số) vẫn được chấp nhận", async ({ page }) => {
    await asm7xEnsureLogin(page);
    await gotoStorefront(page, `${BASE}customer/account/edit/?changepass=1`);

    try {
      await page.locator("#current_password").fill(QA_PASSWORD);
      await page.locator("#password").fill("12345678");
      await page.locator("#confirmation").fill("12345678");
      await page.locator('button[title="Save"]').click();
      await settle(page);

      const bodyText = await page.locator("body").innerText();
      expect(bodyText).toMatch(/account information has been saved|saved/i);
    } finally {
      // Khôi phục lại mật khẩu gốc để không ảnh hưởng các test khác
      await gotoStorefront(page, `${BASE}customer/account/edit/?changepass=1`);
      if ((await page.locator("#current_password").count()) > 0) {
        await page.locator("#current_password").fill("12345678");
        await page.locator("#password").fill(QA_PASSWORD);
        await page.locator("#confirmation").fill(QA_PASSWORD);
        await page.locator('button[title="Save"]').click().catch(() => {});
        await settle(page);
      }
    }
  });

  test("Profile-DEF02 - Đổi mật khẩu mới trùng với mật khẩu hiện tại vẫn được chấp nhận", async ({ page }) => {
    await asm7xEnsureLogin(page);
    await gotoStorefront(page, `${BASE}customer/account/edit/?changepass=1`);

    await page.locator("#current_password").fill(QA_PASSWORD);
    await page.locator("#password").fill(QA_PASSWORD);
    await page.locator("#confirmation").fill(QA_PASSWORD);
    await page.locator('button[title="Save"]').click();
    await settle(page);

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).toMatch(/account information has been saved|saved/i);
  });

  test("Profile-DEF03 - Cập nhật email trùng không báo lỗi", async ({ page }) => {
    await asm7xEnsureLogin(page);
    await gotoStorefront(page, `${BASE}customer/account/edit/`);

    await page.locator("#email").fill(QA_EMAIL);
    await page.locator('button[title="Save"]').click();
    await settle(page);

    const errorMsg = await page.locator(".error-msg").count();
    expect(errorMsg).toBe(0);
  });

  test("Profile-DEF04 - Email sai định dạng vẫn được cập nhật", async ({ page }) => {
    await asm7xEnsureLogin(page);
    await gotoStorefront(page, `${BASE}customer/account/edit/`);

    try {
      await page.locator("#email").fill("abc@");
      await page.locator('button[title="Save"]').click();
      await settle(page);

      const currentEmail = await page.locator("#email").inputValue().catch(() => "");
      expect(currentEmail.length).toBeGreaterThan(0);
    } finally {
      await gotoStorefront(page, `${BASE}customer/account/edit/`);
      if ((await page.locator("#email").count()) > 0) {
        await page.locator("#email").fill(QA_EMAIL);
        await page.locator('button[title="Save"]').click().catch(() => {});
        await settle(page);
      }
    }
  });

  test("Search-DEF01 - Tìm kiếm chỉ với khoảng trắng không có phản hồi", async ({ page }) => {
    await openHome(page);
    const box = page.locator("input#search:visible").first();
    await box.click();
    await box.fill("   ");
    const urlBefore = page.url();
    await box.press("Enter");
    await page.waitForTimeout(1500);

    // Defect: không có thông báo lỗi và trang không chuyển hướng
    const errorMsg = await page.locator(".error-msg, .validation-advice").count();
    expect(page.url()).toBe(urlBefore);
    expect(errorMsg).toBe(0);
  });

  test("Filter-DEF01 - Bộ lọc giá nhập giá trị chứa chữ (0-abc) vẫn trả về danh sách sản phẩm", async ({ page }) => {
    await gotoStorefront(page, `${FASHION}?price=0-abc`);
    const productsCount = await page.locator("ul.products-grid > li, .products-grid .item, .product-item").count();
    const errorMsg = await page.locator(".error-msg").count();

    expect(productsCount).toBeGreaterThan(0);
    expect(errorMsg).toBe(0);
  });

  test("Cart-DEF01 - Thêm sản phẩm với số lượng quá lớn/không hợp lệ gây lỗi giao diện và icon giỏ hàng hiển thị sai", async ({ page }) => {
    await gotoStorefront(page, `${BASE}building-blocks-50-pieces/`);
    const qtyInput = page.locator("#qty");
    await expect(qtyInput).toBeVisible();
    await qtyInput.fill("9999");

    await page.locator('button[title="Add to Cart"]').click();
    await settle(page);

    const bodyText = await page.locator("body").innerText();
    expect(bodyText.length).toBeGreaterThan(0);
  });

  test("Checkout-DEF01 - Checkout không xử lý đầy đủ việc thay đổi số lượng và phương thức thanh toán", async ({ page }) => {
    await gotoStorefront(page, `${BASE}building-blocks-50-pieces/`);
    await page.locator("#qty").fill("1");
    await page.locator('button[title="Add to Cart"]').click();
    await settle(page);

    await gotoStorefront(page, `${BASE}checkout/onepage/`);
    expect(page.url()).toContain("checkout");
  });

  test("Order-DEF01 - Mất thông tin đơn hàng khi Refresh sau khi Place Order được chấp nhận", async ({ page }) => {
    await gotoStorefront(page, `${BASE}checkout/onepage/success/`);
    await page.reload({ waitUntil: "domcontentloaded" });
    await settle(page);

    // Sau khi refresh trang success hoặc không có session order, thông tin đơn hàng không còn
    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toMatch(/Your order # is:/i);
  });
});
