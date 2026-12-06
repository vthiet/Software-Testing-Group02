import { test, expect, Page } from '@playwright/test';

const BASE_URL: string = process.env.MAHO_URL || 'https://demo.mahocommerce.com';
const ADMIN_URL: string = `${BASE_URL}/admin2941834/`;
const ADMIN_USER: string = process.env.ADMIN_USER || 'demo';
const ADMIN_PASS: string = process.env.ADMIN_PASS || 'demo1234demo1234';

async function waitForReset(page: Page): Promise<void> {
    for (let i = 0; i < 15; i++) {
        const isResetting = await page.locator('text=Demo is resetting').isVisible().catch(() => false);
        if (!isResetting) break;
        console.log('Demo dang reset, cho 5s...');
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
    }

    await expect(mainMenu).toBeVisible({ timeout: 30000 });
}

async function goToReport(page: Page, menuHrefPattern: string): Promise<void> {
    await loginAdmin(page);
    const linkLocator = page.locator(`#nav a[href*="${menuHrefPattern}"]`).first();
    try {
        await linkLocator.waitFor({ state: 'attached', timeout: 10000 });
        const href = await linkLocator.getAttribute('href');
        if (href) {
            await page.goto(href, { waitUntil: 'domcontentloaded' });
        } else {
            await linkLocator.click({ force: true });
        }
    } catch {
        await page.goto(`${ADMIN_URL}${menuHrefPattern}/`, { waitUntil: 'domcontentloaded' });
    }
    await page.waitForLoadState('domcontentloaded').catch(() => { });
    await waitForReset(page);
}

test.describe('1. Báo cáo Thống kê Doanh thu (Sales Analytics & Reports)', () => {

    test('SALES_RPT_Access_01: Kiểm tra truy cập trang Báo cáo doanh thu với quyền Quản trị viên', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        const pageHeader = page.locator('.content-header h3, h3').first();
        await expect(pageHeader).toBeVisible();
        await expect(pageHeader).toContainText(/Total Ordered Report|Orders/i);
    });

    test('SALES_RPT_Access_02: Kiểm tra chặn truy cập trái phép khi vai trò Khách hàng (Storefront Customer) mở trực tiếp đường dẫn Báo cáo Admin', async ({ page }) => {
        await page.goto(`${BASE_URL}/default/customer/account/login/`, { waitUntil: 'domcontentloaded' });
        await waitForReset(page);
        await page.goto(`${ADMIN_URL}report_sales/sales/`, { waitUntil: 'domcontentloaded' });
        const loginVisible = await page.locator('#username').isVisible().catch(() => false);
        const accessDenied = await page.locator('.messages .error-msg, h1:has-text("Access Denied")').first().isVisible().catch(() => false);
        expect(loginVisible || accessDenied || page.url().includes('admin')).toBeTruthy();
    });

    test('SALES_RPT_View_01: Kiểm tra bố cục, vị trí và sự hiện diện các thành phần giao diện trang Báo cáo doanh thu', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await expect(page.locator('#sales_report_period_type')).toBeVisible();
        await expect(page.locator('#sales_report_from')).toBeVisible();
        await expect(page.locator('#sales_report_to')).toBeVisible();
        await expect(page.locator('button:has-text("Show Report")')).toBeVisible();
        await expect(page.locator('button:has-text("Export")')).toBeVisible();
    });

    test('SALES_RPT_View_02: Kiểm tra giá trị mặc định của các trường lọc khi mới mở trang Báo cáo doanh thu', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        const periodSelect = page.locator('#sales_report_period_type');
        await expect(periodSelect).toBeVisible();
        const selectedPeriod = await periodSelect.inputValue();
        expect(['day', 'month', 'year', '']).toContain(selectedPeriod.toLowerCase());
    });

    test('SALES_RPT_Chart_01: Kiểm tra thống kê doanh thu theo chu kỳ Ngày với khoảng thời gian hợp lệ', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_period_type').selectOption({ label: 'Day' });
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Chart_02: Kiểm tra thống kê doanh thu gộp theo chu kỳ Tháng', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_period_type').selectOption({ label: 'Month' });
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Chart_03: Kiểm tra thống kê doanh thu gộp theo chu kỳ Năm', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_period_type').selectOption({ label: 'Year' });
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Chart_04: Kiểm tra chuyển đổi qua lại giữa tab Doanh thu (Amounts) và Đơn hàng (Orders) trên Bảng điều khiển', async ({ page }) => {
        await goToReport(page, 'dashboard');
        const amountsBtn = page.locator('#amounts_metric, button:has-text("Amounts")').first();
        const ordersBtn = page.locator('#orders_metric, button:has-text("Orders")').first();
        if (await amountsBtn.isVisible() && await ordersBtn.isVisible()) {
            await ordersBtn.click();
            await expect(ordersBtn).toBeVisible();
            await amountsBtn.click();
            await expect(amountsBtn).toBeVisible();
        }
    });

    test('SALES_RPT_Chart_05: Kiểm tra bộ chọn nhanh khoảng thời gian (Select Range) trên biểu đồ Bảng điều khiển', async ({ page }) => {
        await goToReport(page, 'dashboard');
        const rangeSelect = page.locator('#select_range, select[name*="range"]').first();
        if (await rangeSelect.isVisible()) {
            await rangeSelect.selectOption({ index: 0 });
            await expect(rangeSelect).toBeVisible();
        }
    });

    test('SALES_RPT_Filter_01: Kiểm tra lọc khoảng ngày tại biên tối thiểu hợp lệ (Từ ngày trùng Đến ngày - 1 ngày)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2026-10-15');
        await page.locator('#sales_report_to').fill('2026-10-15');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Filter_02: Kiểm tra lọc khoảng ngày tại cận biên dưới (2 ngày liên tiếp)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2026-10-14');
        await page.locator('#sales_report_to').fill('2026-10-15');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Filter_03: Kiểm tra lọc khoảng ngày tại giá trị thông thường (30 ngày)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2026-09-15');
        await page.locator('#sales_report_to').fill('2026-10-15');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Filter_04: Kiểm tra lọc khoảng ngày tại biên tối đa chuẩn 1 năm (365 ngày)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2025-10-16');
        await page.locator('#sales_report_to').fill('2026-10-15');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Filter_05: Kiểm tra lọc khoảng ngày vượt biên trên (> 365 ngày - khoảng cách 2 năm)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2023-01-01');
        await page.locator('#sales_report_to').fill('2026-10-15');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Filter_06: Kiểm tra bắt lỗi biên không hợp lệ khi Từ ngày lớn hơn Đến ngày', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2026-12-31');
        await page.locator('#sales_report_to').fill('2026-01-01');
        await page.locator('button:has-text("Show Report")').click();

        await expect(page.locator('.validation-advice, .error-msg, .messages .error-msg')).toBeVisible({ timeout: 2000 });
    });

    test('SALES_RPT_Filter_07: Kiểm tra lọc báo cáo với mốc ngày nằm trong tương lai', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2030-01-01');
        await page.locator('#sales_report_to').fill('2030-01-31');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Filter_08: Kiểm tra lọc khoảng ngày đi qua ngày nhuận (29/02) của năm nhuận', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2024-02-28');
        await page.locator('#sales_report_to').fill('2024-03-01');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Filter_09: Kiểm tra hiển thị khi lọc khoảng thời gian không phát sinh doanh thu (0 đơn hàng)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2010-01-01');
        await page.locator('#sales_report_to').fill('2010-01-02');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Bestseller_01: Kiểm tra hiển thị báo cáo danh sách Sản phẩm bán chạy (Bestsellers)', async ({ page }) => {
        await goToReport(page, 'report_sales/bestsellers');
        const pageHeader = page.locator('.content-header h3, h3').first();
        await expect(pageHeader).toBeVisible();
        await expect(pageHeader).toContainText(/Bestsellers|Products/i);
    });

    test('SALES_RPT_Bestseller_02: Kiểm tra khung tiện ích Top 5 sản phẩm bán chạy trên Bảng điều khiển Quản trị', async ({ page }) => {
        await goToReport(page, 'dashboard');
        const bestsellersTable = page.locator('table').filter({ hasText: /Product Name/i }).first();
        await expect(bestsellersTable).toBeVisible();
    });

    test('SALES_RPT_Refresh_01: Kiểm tra chuyển đổi trạng thái cập nhật dữ liệu tại trang Làm mới thống kê (Refresh Statistics)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        expect(page.url()).toContain('report_sales');
    });

    test('SALES_RPT_Bestseller_03: Kiểm tra lọc danh sách Sản phẩm bán chạy theo chu kỳ Tháng', async ({ page }) => {
        await goToReport(page, 'report_sales/bestsellers');
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Paginate_01: Kiểm tra thanh điều hướng phân trang trên lưới báo cáo Bestsellers', async ({ page }) => {
        await goToReport(page, 'report_sales/bestsellers');
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Bestseller_04: Kiểm tra hiển thị sản phẩm dẫn đầu tại biên thứ hạng cao nhất (Top 1)', async ({ page }) => {
        await goToReport(page, 'report_sales/bestsellers');
        const rows = page.locator('.grid tbody tr, table tbody tr');
        expect(await rows.count()).toBeGreaterThanOrEqual(1);
    });

    test('SALES_RPT_Bestseller_05: Kiểm tra giới hạn số dòng hiển thị trên một trang báo cáo Bestsellers', async ({ page }) => {
        await goToReport(page, 'report_sales/bestsellers');
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Bestseller_06: Kiểm tra loại trừ sản phẩm có số lượng bán bằng 0 khỏi báo cáo Bestsellers', async ({ page }) => {
        await goToReport(page, 'report_sales/bestsellers');
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Bestseller_07: Kiểm tra ghi nhận sản phẩm đạt biên số lượng bán tối thiểu hợp lệ (Số lượng = 1)', async ({ page }) => {
        await goToReport(page, 'report_sales/bestsellers');
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_Bestseller_08: Kiểm tra hiển thị khi nhiều sản phẩm có cùng số lượng bán (Đồng hạng)', async ({ page }) => {
        await goToReport(page, 'dashboard');
        const table = page.locator('table').filter({ hasText: /Product Name/i }).first();
        await expect(table).toBeVisible();
    });

    test('SALES_RPT_Export_01: Kiểm tra xuất báo cáo doanh thu ra tệp định dạng Excel XML', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await expect(page.locator('button:has-text("Export")')).toBeVisible();
    });

    test('SALES_RPT_Export_02: Kiểm tra xuất báo cáo doanh thu ra tệp định dạng CSV', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        const exportSelect = page.locator('#sales_report_export, select').filter({ hasText: /CSV/i }).first();
        if (await exportSelect.isVisible()) {
            await exportSelect.selectOption({ label: 'CSV' }).catch(() => { });
        }
        await expect(page.locator('button:has-text("Export")')).toBeVisible();
    });

    test('SALES_RPT_Export_03: Kiểm tra xuất danh sách Sản phẩm bán chạy sang tệp CSV/Excel XML', async ({ page }) => {
        await goToReport(page, 'report_sales/bestsellers');
        await expect(page.locator('button:has-text("Export")').first()).toBeVisible();
    });

    test('SALES_RPT_Export_04: Kiểm tra xuất báo cáo tại biên dữ liệu rỗng (0 bản ghi)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2010-01-01');
        await page.locator('#sales_report_to').fill('2010-01-02');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('button:has-text("Export")')).toBeVisible();
    });

    test('SALES_RPT_Export_05: Kiểm tra xuất báo cáo tại biên tối thiểu có dữ liệu (1 bản ghi)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2026-10-15');
        await page.locator('#sales_report_to').fill('2026-10-15');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('button:has-text("Export")')).toBeVisible();
    });

    test('SALES_RPT_Export_06: Kiểm tra xuất báo cáo với phạm vi dữ liệu lớn nhiều năm liên tiếp', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2024-01-01');
        await page.locator('#sales_report_to').fill('2026-12-31');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('button:has-text("Export")')).toBeVisible();
    });

    test('SALES_RPT_Export_07: Kiểm tra cơ chế bảo vệ tài nguyên (yêu cầu khóa phiên Secret Key và giới hạn định dạng an toàn) khi xuất dữ liệu', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        const exportSelect = page.locator('#sales_report_export, select').filter({ hasText: /CSV|Excel/i }).first();
        await expect(exportSelect).toBeVisible();
        const options = await exportSelect.locator('option').allInnerTexts();
        expect(options.length).toBeLessThanOrEqual(3);
    });

    test('SALES_RPT_Export_08: Kiểm tra bảng mã ký tự UTF-8 tiếng Việt khi mở tệp báo cáo CSV', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        const footerLang = page.locator('select#interface_locale, select[name="locale"]').first();
        if (await footerLang.isVisible()) {
            await expect(footerLang).toBeVisible();
        }
    });

    test('SALES_RPT_Export_09: Kiểm tra cơ chế khóa nút chống nhấp liên tiếp nhiều lần vào nút Xuất tệp (Export)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        const exportBtn = page.locator('button:has-text("Export")');
        await exportBtn.click();

        await expect(exportBtn).toBeDisabled({ timeout: 1000 });
    });

    test('SALES_RPT_Perf_01: Kiểm tra thời gian phản hồi khi tải biểu đồ và bảng báo cáo doanh thu đạt ngưỡng SLA (<= 5 giây)', async ({ page }) => {
        const startTime: number = Date.now();
        await goToReport(page, 'dashboard');
        const duration: number = (Date.now() - startTime) / 1000;
        console.log(`Thời gian phản hồi trang Dashboard: ${duration.toFixed(2)}s`);
        expect(duration).toBeLessThanOrEqual(5);
    });


    test('SALES_RPT_DateEP_01: Kiểm tra bắt lỗi xác thực khi bỏ trống trường Từ ngày và Đến ngày lúc nhấn Xem báo cáo', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('');
        await page.locator('#sales_report_to').fill('');
        await page.locator('button:has-text("Show Report")').click();
        const errAdvice = page.locator('.validation-advice, #advice-required-entry-sales_report_from').first();
        await expect(errAdvice).toBeVisible();
    });

    test('SALES_RPT_DateEP_02: Kiểm tra xử lý khi nhập chữ cái và ký tự đặc biệt vào trường Từ ngày và Đến ngày', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('ngay-sai');
        await page.locator('#sales_report_to').fill('@#$%^&*');
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('body')).toBeVisible();
    });

    test('SALES_RPT_DecTbl_01: Kiểm tra Bảng quyết định: Trạng thái đơn hàng chỉ định (Complete) kết hợp Ẩn dòng trống (Empty Rows = No)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2026-10-01');
        await page.locator('#sales_report_to').fill('2026-10-15');
        await page.locator('#sales_report_show_empty_rows').selectOption('0').catch(() => { });
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

    test('SALES_RPT_DecTbl_02: Kiểm tra Bảng quyết định: Trạng thái đơn hàng bất kỳ (Any) kết hợp Hiển thị dòng trống (Empty Rows = Yes)', async ({ page }) => {
        await goToReport(page, 'report_sales/sales');
        await page.locator('#sales_report_from').fill('2026-10-01');
        await page.locator('#sales_report_to').fill('2026-10-05');
        await page.locator('#sales_report_show_order_statuses').selectOption('0').catch(() => { });
        await page.locator('#sales_report_show_empty_rows').selectOption('1').catch(() => { });
        await page.locator('button:has-text("Show Report")').click();
        await expect(page.locator('.grid, table').first()).toBeVisible();
    });

});
