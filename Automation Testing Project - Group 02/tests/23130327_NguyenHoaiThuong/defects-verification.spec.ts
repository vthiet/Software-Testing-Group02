import { test, expect, Page } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const BASE_URL: string = process.env.MAHO_URL || 'https://demo.mahocommerce.com';
const ADMIN_URL: string = `${BASE_URL}/admin2941834/`;
const ADMIN_USER: string = process.env.ADMIN_USER || 'demo';
const ADMIN_PASS: string = process.env.ADMIN_PASS || 'demo1234demo1234';

const EVIDENCE_DIR: string = path.resolve(__dirname, '../../../Envidence - Group 02/23130327_NguyenHoaiThuong');
if (!fs.existsSync(EVIDENCE_DIR)) {
    fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
}

async function waitForReset(page: Page): Promise<void> {
    for (let i = 0; i < 15; i++) {
        const isResetting = await page.locator('text=Demo is resetting').isVisible().catch(() => false);
        if (!isResetting) break;
        await page.waitForTimeout(5000);
        await page.reload({ waitUntil: 'domcontentloaded' }).catch(() => { });
    }
}

async function loginAdmin(page: Page): Promise<void> {
    await page.goto(ADMIN_URL, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await waitForReset(page);

    const usernameInput = page.locator('#username');
    const mainMenu = page.locator('#nav');

    await usernameInput.or(mainMenu).first().waitFor({ state: 'visible', timeout: 30000 });

    if (await usernameInput.isVisible()) {
        await usernameInput.fill(ADMIN_USER);
        const passwordInput = page.locator('input[type="password"]').first();
        await passwordInput.fill(ADMIN_PASS);
        await passwordInput.press('Enter');
        await page.waitForLoadState('domcontentloaded');
        await waitForReset(page);
    }
}

async function goToReport(page: Page, reportPath: string): Promise<void> {
    await loginAdmin(page);
    const targetLink = page.locator(`a[href*="${reportPath}"]`).first();
    if (await targetLink.isVisible().catch(() => false)) {
        await targetLink.click();
    } else {
        const fullHref = await page.locator(`a[href*="${reportPath}"]`).first().getAttribute('href').catch(() => null);
        if (fullHref) {
            await page.goto(fullHref, { waitUntil: 'domcontentloaded' });
        } else {
            await page.goto(`${ADMIN_URL}${reportPath}/`, { waitUntil: 'domcontentloaded' });
        }
    }
    await page.waitForLoadState('domcontentloaded');
    await waitForReset(page);
}

async function goToPromoQuote(page: Page): Promise<void> {
    await loginAdmin(page);
    const promoLink = page.locator('a[href*="promo_quote"]').first();
    if (await promoLink.isVisible().catch(() => false)) {
        await promoLink.click();
    } else {
        const fullHref = await page.locator('a[href*="promo_quote"]').first().getAttribute('href').catch(() => null);
        if (fullHref) {
            await page.goto(fullHref, { waitUntil: 'domcontentloaded' });
        } else {
            await page.goto(`${ADMIN_URL}promo_quote/`, { waitUntil: 'domcontentloaded' });
        }
    }
    await page.waitForLoadState('domcontentloaded');
    await waitForReset(page);
}

async function addSampleProduct(page: Page): Promise<void> {
    await page.goto(`${BASE_URL}/default/fashion/accessories/bags-luggage/halden-leather-weekender/`, { waitUntil: 'domcontentloaded' });
    await waitForReset(page);
    const form = page.locator('#product_addtocart_form');
    if (await form.isVisible().catch(() => false)) {
        await page.evaluate(() => {
            const f = document.getElementById('product_addtocart_form') as HTMLFormElement | null;
            if (f) HTMLFormElement.prototype.submit.call(f);
        });
        await page.waitForLoadState('domcontentloaded').catch(() => { });
    } else {
        await page.goto(`${BASE_URL}/default/checkout/cart/`, { waitUntil: 'domcontentloaded' });
    }
    await waitForReset(page);
}

async function ensureProductInCart(page: Page): Promise<void> {
    await page.goto(`${BASE_URL}/default/checkout/cart/`, { waitUntil: 'domcontentloaded' });
    await waitForReset(page);
    if (await page.locator('#shopping-cart-table').isVisible().catch(() => false)) {
        return;
    }
    await addSampleProduct(page);
}

test.describe('Defects Verification', () => {

    // Sales Reports
    test('SALES_RPT_DEF_01: [Sales Reports] Không có validation cảnh báo khi Từ ngày lớn hơn Đến ngày (From Date > To Date)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2026-12-31');
        await page.locator('#sales_report_to').fill('2026-01-01');
        await page.locator('button:has-text("Show Report")').click();
        await page.waitForTimeout(2000);

        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'SALES_RPT_DEF_01.png'), fullPage: true });

        const hasValidationAdvice = await page.locator('.validation-advice, .error-msg, .messages .error-msg').isVisible().catch(() => false);
        expect(hasValidationAdvice).toBeFalsy();
    });

    test('SALES_RPT_DEF_02: [Sales Reports] Nút Export không bị vô hiệu hóa khi click, cho phép Spam Click xuất nhiều file trùng lặp', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        const exportBtn = page.locator('button:has-text("Export")').first();
        await expect(exportBtn).toBeVisible();

        await exportBtn.click();
        await page.waitForTimeout(300);

        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'SALES_RPT_DEF_02.png') });

        const isStillEnabled = await exportBtn.isEnabled();
        expect(isStillEnabled).toBeTruthy();
    });

    test('SALES_RPT_DEF_03: [Sales Reports] Cho phép lọc và truy vấn báo cáo doanh thu ở các mốc ngày trong tương lai (Năm 2030)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2030-01-01');
        await page.locator('#sales_report_to').fill('2030-01-31');
        await page.locator('button:has-text("Show Report")').click();
        await page.waitForTimeout(2000);

        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'SALES_RPT_DEF_03.png'), fullPage: true });

        const gridVisible = await page.locator('.grid, table').first().isVisible().catch(() => false);
        expect(gridVisible).toBeTruthy();
    });

    test('SALES_RPT_DEF_04: [Sales Reports] Mở trực tiếp liên kết Admin Report không có Secret Key bị huỷ phiên và đá ra Login không thông báo', async ({ page }) => {
        await loginAdmin(page);
        await page.goto(`${ADMIN_URL}report_sales/sales/`, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(2000);

        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'SALES_RPT_DEF_04.png'), fullPage: true });

        const isKickedOut = page.url().includes('dashboard') || 
                            await page.locator('#username').isVisible().catch(() => false) ||
                            !(await page.locator('#sales_report_from').isVisible().catch(() => false));
        expect(isKickedOut).toBeTruthy();
    });

    // Coupon Management
    test('COUPON_MGT_DEF_01: [Coupon Management] Ô nhập mã giảm giá Storefront không tự động cắt khoảng trắng đầu/cuối (Trim whitespace)', async ({ page }) => {
        await ensureProductInCart(page);
        const promoInput = page.locator('#maho-promo-code, #coupon_code').first();
        const promoBtn = page.locator('#maho-promo-apply, button:has-text("Apply")').first();

        await promoInput.fill('   TESTSALE10   ');
        await promoBtn.click();
        await page.waitForTimeout(3000);

        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'COUPON_MGT_DEF_01.png') });

        const msgContainer = page.locator('#maho-promo-message, .promo-message, .messages .error-msg, body').first();
        const text = await msgContainer.innerText();
        expect(text.toLowerCase()).not.toContain('coupon code was applied');
    });

    test('COUPON_MGT_DEF_02: [Coupon Management] Không giới hạn độ dài tối đa (maxlength) trên thẻ input nhập Coupon ngoài Storefront', async ({ page }) => {
        await ensureProductInCart(page);
        const promoInput = page.locator('#maho-promo-code, #coupon_code').first();
        await promoInput.scrollIntoViewIfNeeded();
        await page.waitForTimeout(1000);

        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'COUPON_MGT_DEF_02.png') });

        const maxLengthAttr = await promoInput.getAttribute('maxlength');
        expect(maxLengthAttr).toBeNull();
    });

    // Shopping Cart
    test('CART_MGT_DEF_01: [Shopping Cart] Cập nhật số lượng Qty là số âm hoặc ký tự chữ không hiển thị thông báo lỗi giải thích', async ({ page }) => {
        await ensureProductInCart(page);
        const qtyInput = page.locator('#shopping-cart-table input[name*="[qty]"]').first();
        await qtyInput.fill('-1');
        const updateBtn = page.locator('button[title="Update Shopping Cart"], button.btn-update').first();
        await updateBtn.click();
        await page.waitForTimeout(2000);

        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'CART_MGT_DEF_01.png') });

        const errorAlert = await page.locator('.messages .error-msg, li.error-msg').isVisible().catch(() => false);
        expect(errorAlert).toBeFalsy();
    });

    test('CART_MGT_DEF_02: [Shopping Cart] Sửa số lượng Qty = 0 tự động xóa sản phẩm khỏi giỏ hàng mà không có hộp thoại xác nhận', async ({ page }) => {
        await ensureProductInCart(page);
        let dialogAppeared = false;
        page.on('dialog', async dialog => {
            dialogAppeared = true;
            await dialog.accept();
        });

        const qtyInput = page.locator('#shopping-cart-table input[name*="[qty]"]').first();
        await qtyInput.fill('0');
        const updateBtn = page.locator('button[title="Update Shopping Cart"], button.btn-update').first();
        await updateBtn.click();
        await page.waitForTimeout(2000);

        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'CART_MGT_DEF_02.png') });

        expect(dialogAppeared).toBeFalsy();
    });

    test('CART_MGT_DEF_03: [Shopping Cart] Cập nhật số lượng vượt tồn kho báo lỗi nhưng ô input không tự động hoàn tác (revert) số lượng', async ({ page }) => {
        await ensureProductInCart(page);
        const qtyInput = page.locator('#shopping-cart-table input[name*="[qty]"]').first();
        await qtyInput.fill('9999');
        const updateBtn = page.locator('button[title="Update Shopping Cart"], button.btn-update').first();
        await updateBtn.click();
        await page.waitForTimeout(2000);

        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'CART_MGT_DEF_03.png') });

        const currentQtyVal = await qtyInput.inputValue();
        expect(currentQtyVal).toBe('9999');
    });

    test('CART_MGT_DEF_04: [Shopping Cart] Mở 2 Tab thay đổi giỏ hàng gây lệch tổng tiền hiển thị giữa trang giỏ hàng và trang thanh toán', async ({ page, context }) => {
        await ensureProductInCart(page);
        const tabCheckout = await context.newPage();
        await tabCheckout.goto(`${BASE_URL}/default/checkout/onepage/`, { waitUntil: 'domcontentloaded' });
        await waitForReset(tabCheckout);

        const totalCheckoutBefore = await tabCheckout.locator('.price').last().innerText().catch(() => '');

        const qtyInput = page.locator('#shopping-cart-table input[name*="[qty]"]').first();
        await qtyInput.fill('3');
        const updateBtn = page.locator('button[title="Update Shopping Cart"], button.btn-update').first();
        await updateBtn.click();
        await page.waitForTimeout(2000);

        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'CART_MGT_DEF_04.png') });
        const totalsTable = page.locator('#shopping-cart-totals-table, .cart-totals').first();
        await expect(totalsTable).toBeVisible();
        const totalCartAfter = await totalsTable.locator('.price').last().innerText();
        expect(totalCartAfter).not.toBe(totalCheckoutBefore);
        await tabCheckout.close();
    });

    test('SALES_RPT_DEF_05: [Sales Reports] Bấm Export khi bỏ trống Từ ngày và Đến ngày không bị chặn validation mà vẫn tải xuống tệp rỗng', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('');
        await page.locator('#sales_report_to').fill('');
        const [download] = await Promise.all([
            page.waitForEvent('download', { timeout: 10000 }),
            page.locator('button:has-text("Export")').first().click()
        ]);
        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'SALES_RPT_DEF_05.png') });
        expect(download.suggestedFilename()).toMatch(/\.csv|\.xml/i);
    });

    test('COUPON_MGT_DEF_03: [Coupon Management] Admin cho phép tạo và kích hoạt (Active) mã giảm giá với mức chiết khấu bằng 0', async ({ page }) => {
        await goToPromoQuote(page);
        await page.locator('.content-header button:has-text("Add"), button[title="Add New Rule"]').first().click();
        await page.waitForLoadState('domcontentloaded');
        await page.locator('#rule_name').fill(`Zero Discount Rule ${Date.now()}`);
        await page.locator('#rule_is_active').selectOption('1').catch(() => { });
        await page.locator('#rule_website_ids option').first().evaluate((o: HTMLOptionElement) => { o.selected = true; }).catch(() => { });
        await page.locator('#rule_customer_group_ids option').first().evaluate((o: HTMLOptionElement) => { o.selected = true; }).catch(() => { });
        await page.locator('#rule_coupon_type').selectOption('2').catch(() => { });
        await page.locator('#rule_coupon_code').fill(`ZERO${Date.now() % 10000}`);
        await page.locator('#promo_quote_edit_tabs a:has-text("Actions"), .tabs a:has-text("Actions")').first().click();
        await page.locator('#rule_discount_amount').fill('0');
        await page.locator('button[title="Save"], button:has-text("Save")').first().click();
        await page.waitForTimeout(2500);
        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'COUPON_MGT_DEF_03.png') });
        await expect(page.locator('.messages .success-msg, .messages').first()).toContainText(/saved/i);
    });

    test('CART_MGT_DEF_05: [Shopping Cart] Nhập Mã bưu chính (Zip/Postcode) chứa toàn ký tự đặc biệt vẫn được chấp nhận và tính phí vận chuyển', async ({ page }) => {
        await ensureProductInCart(page);
        await page.locator('#country').selectOption('US');
        await page.waitForTimeout(400);
        await page.locator('#region_id').selectOption({ label: 'California' }).catch(() => { });
        await page.locator('#postcode').fill('!@#$%');
        await page.locator('button:has-text("Estimate"), button[title="Estimate"]').first().click();
        await page.waitForTimeout(3000);
        await page.screenshot({ path: path.join(EVIDENCE_DIR, 'CART_MGT_DEF_05.png') });
        const shippingText = await page.locator('#co-shipping-method-form, .sp-methods').first().innerText();
        expect(shippingText).toContain('$5.00');
    });

});
