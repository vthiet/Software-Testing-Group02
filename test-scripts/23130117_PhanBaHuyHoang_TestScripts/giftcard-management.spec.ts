import { test, expect, Page, Locator } from '@playwright/test';

const ADMIN_URL = 'https://demo.mahocommerce.com/admin2941834';
const USERNAME = 'demo';
const PASSWORD = 'demo1234demo1234';

// =====================================================================
// CÁC HÀM DÙNG CHUNG (SHARED HELPERS)
// =====================================================================
const pageTitle = (page: Page) =>
    page.locator('.content-header').getByRole('heading', { level: 3 }).first();

const getFieldById = (page: Page, id: string): Locator =>
    page.locator(`#${id}`);

function isRedColor(color: string): boolean {
    const match = color.match(/rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)/);
    if (!match) return false;
    const [, r, g, b] = match.map(Number);
    return r >= 150 && g <= 100 && b <= 100;
}

export async function loginToAdmin(page: Page): Promise<void> {
    await page.goto(ADMIN_URL, { waitUntil: 'domcontentloaded' });

    const usernameInput = page.locator('#username');
    const mainMenu = page.locator('#nav');
    await usernameInput.or(mainMenu).first().waitFor({ state: 'visible', timeout: 30000 });

    if (await usernameInput.isVisible()) {
        await usernameInput.fill(USERNAME);
        const passwordInput = page.locator('input[type="password"]').first();
        await passwordInput.fill(PASSWORD);
        await passwordInput.press('Enter');
    }
    await expect(mainMenu, 'Login Failed').toBeVisible({ timeout: 30000 });

    // Đóng popup thông báo nếu có
    const popupCloseBtn = page.locator('#message-popup-window .message-popup-close');
    try {
        await popupCloseBtn.waitFor({ state: 'visible', timeout: 3000 });
        await popupCloseBtn.click();
    } catch (error) {
        // Bỏ qua nếu không có popup
    }
}

export async function navigateToGiftCardGrid(page: Page): Promise<void> {
    try {
        await page.locator('#nav-admin-sales').hover();
        await page.locator('#nav-admin-sales-giftcard').hover();
        await page.locator('#nav-admin-sales-giftcard-manage').click({ timeout: 10000 });
    } catch {
        console.log('Không bấm được menu qua UI, dùng URL dự phòng...');
        await page.goto(`${ADMIN_URL}/giftcard/`, { waitUntil: 'domcontentloaded' });
    }
    await expect(pageTitle(page)).toContainText('Gift Cards', { timeout: 30000 });
}

export async function waitForGridAjaxLoad(page: Page): Promise<void> {
    const loadingMask = page.locator('#loading-mask');
    await expect(loadingMask).toBeVisible({ timeout: 5000 }).catch(() => { });
    await expect(loadingMask).toBeHidden({ timeout: 30000 });
}

export async function openNewGiftCardForm(page: Page): Promise<void> {
    await navigateToGiftCardGrid(page);

    await page.getByRole('button', { name: /Add/i }).first().click();

    await expect(pageTitle(page)).toContainText('New Gift Card', { timeout: 30000 });
    await expect(page.locator('#loading-mask')).toBeHidden({ timeout: 30000 });
}

export async function openFirstGiftCardEditForm(page: Page): Promise<void> {
    await navigateToGiftCardGrid(page);

    const firstEditLink = page.locator('#giftcardGrid_table tbody tr').first().locator('a', { hasText: 'Edit' });
    await expect(firstEditLink).toBeVisible({ timeout: 10000 });
    await firstEditLink.click();

    await expect(pageTitle(page)).toContainText('Edit Gift Card', { timeout: 30000 });
    await expect(page.locator('#loading-mask')).toBeHidden({ timeout: 30000 });
}

// =====================================================================
// SUITE 1: LIST, SEARCH, FILTER, SORT & PAGINATION
// =====================================================================
test.describe('Gift Card Management - List, Search, Filter, Sort', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await navigateToGiftCardGrid(page);
    });

    test('GIFT_MGT_View_01: Kiểm tra hiển thị bảng lưới (Grid) và các cột mặc định', async ({ page }) => {
        const gridTable = page.locator('#giftcardGrid_table');
        await expect(gridTable).toBeVisible();

        const headers = gridTable.locator('thead tr.headings th');
        await expect(headers.locator('text="ID"')).toBeVisible();
        await expect(headers.locator('text="Code"')).toBeVisible();
        await expect(headers.locator('text="Status"')).toBeVisible();
        await expect(headers.locator('text="Websites"')).toBeVisible();
        await expect(headers.locator('text="Balance"')).toBeVisible();
        await expect(headers.locator('text="Expires"')).toBeVisible();
    });

    test('GIFT_MGT_Paginate_01: Sử dụng phân trang khi có nhiều dữ liệu (Pagination)', async ({ page }) => {
        const pageSizeSelect = page.locator('select[name="limit"]').first();

        if (await pageSizeSelect.isVisible()) {
            await pageSizeSelect.selectOption('50');
            await waitForGridAjaxLoad(page);

            const rowCount = await page.locator('#giftcardGrid_table tbody tr').count();
            expect(rowCount).toBeLessThanOrEqual(50);
        } else {
            console.log('Không đủ data hiển thị thanh Pagination để test');
            test.skip();
        }
    });

    test('GIFT_MGT_Search_01: Tìm kiếm Gift Card bằng Code chính xác', async ({ page }) => {
        const firstRowCodeCell = page.locator('#giftcardGrid_table tbody tr').first().locator('td:nth-child(3)');
        const searchCode = (await firstRowCodeCell.innerText()).trim();
        expect(searchCode).not.toBe('');

        const codeFilterInput = page.locator('#giftcardGrid_filter_code');
        await codeFilterInput.fill(searchCode);
        await codeFilterInput.press('Enter');

        await waitForGridAjaxLoad(page);

        const resultingCodeCells = page.locator('#giftcardGrid_table tbody tr td:nth-child(3)');
        const count = await resultingCodeCells.count();

        expect(count).toBeGreaterThan(0);
        for (let i = 0; i < count; i++) {
            await expect(resultingCodeCells.nth(i)).toHaveText(searchCode);
        }
    });

    test('GIFT_MGT_Search_02: Tìm kiếm bản ghi bằng ID cụ thể', async ({ page }) => {
        const firstRowIdCell = page.locator('#giftcardGrid_table tbody tr').first().locator('td.a-right').first();
        const searchId = (await firstRowIdCell.innerText()).trim();
        expect(searchId).not.toBe('');

        const idFilterInput = page.locator('#giftcardGrid_filter_giftcard_id');
        await idFilterInput.fill(searchId);
        await idFilterInput.press('Enter');

        await waitForGridAjaxLoad(page);

        const resultRows = page.locator('#giftcardGrid_table tbody tr');
        await expect(resultRows).toHaveCount(1);

        const resultingIdCell = resultRows.first().locator('td').nth(1);
        await expect(resultingIdCell).toHaveText(searchId);
    });

    test('GIFT_MGT_Search_03: Trạng thái Empty (No records) khi search mã không tồn tại', async ({ page }) => {
        const nonExistentCode = `NOT-FOUND-${Date.now()}`;

        const codeFilterInput = page.locator('#giftcardGrid_filter_code');
        await codeFilterInput.fill(nonExistentCode);
        await page.getByRole('button', { name: 'Search', exact: true }).click();

        await waitForGridAjaxLoad(page);

        const emptyCell = page.locator('#giftcardGrid_table tbody tr td.empty-text');
        await expect(emptyCell).toBeVisible();
        await expect(emptyCell).toContainText(/No records found/i);
    });

    test('GIFT_MGT_Filter_01: Lọc danh sách Gift Card theo trạng thái (Status)', async ({ page }) => {
        const targetStatus = 'Active';
        const targetValue = 'active';

        const statusSelect = page.locator('#giftcardGrid_filter_status');
        await statusSelect.selectOption(targetValue);

        await page.getByRole('button', { name: 'Search', exact: true }).click();
        await waitForGridAjaxLoad(page);

        const statusCells = page.locator('#giftcardGrid_table tbody tr td:nth-child(4)');
        const rowCount = await statusCells.count();

        if (rowCount > 0 && !(await page.locator('.empty-text').isVisible())) {
            for (let i = 0; i < rowCount; i++) {
                await expect(statusCells.nth(i)).toHaveText(targetStatus);
            }
        }
    });

    test('GIFT_MGT_Filter_02: Lọc danh sách Gift Card theo Website', async ({ page }) => {
        const websiteSelect = page.locator('#giftcardGrid_filter_website_ids');
        await websiteSelect.selectOption('1');

        await page.getByRole('button', { name: 'Search', exact: true }).click();
        await waitForGridAjaxLoad(page);

        const websiteCells = page.locator('#giftcardGrid_table tbody tr td:nth-child(5)');
        const rowCount = await websiteCells.count();

        if (rowCount > 0 && !(await page.locator('.empty-text').isVisible())) {
            for (let i = 0; i < rowCount; i++) {
                await expect(websiteCells.nth(i)).toContainText('Maho Store');
            }
        }
    });

    test('GIFT_MGT_Filter_03: Lọc theo khoảng thời gian (Date Range) và tính năng Hủy lọc (Reset Filter)', async ({ page }) => {
        const resetBtn = page.getByRole('button', { name: /Reset Filter/i });

        if (await resetBtn.isVisible()) {
            await resetBtn.click();
            await waitForGridAjaxLoad(page);
        }

        const initialRowCount = await page.locator('#giftcardGrid_table tbody tr').count();

        const dateFromInput = page.locator('input[name="created_at[from]"]');
        const dateToInput = page.locator('input[name="created_at[to]"]');

        await dateFromInput.fill('2026-01-01');
        await dateToInput.fill('2026-12-31');

        await page.getByRole('button', { name: 'Search', exact: true }).click();
        await waitForGridAjaxLoad(page);

        const filteredRowCount = await page.locator('#giftcardGrid_table tbody tr').count();
        expect(filteredRowCount).toBeGreaterThanOrEqual(1);

        await resetBtn.click();
        await waitForGridAjaxLoad(page);

        await expect(dateFromInput).toHaveValue('');
        await expect(dateToInput).toHaveValue('');

        const resetRowCount = await page.locator('#giftcardGrid_table tbody tr').count();
        expect(resetRowCount).toEqual(initialRowCount);
    });

    test('GIFT_MGT_Sort_01: Sắp xếp bảng dữ liệu theo ID', async ({ page }) => {
        const idSortHeader = page.locator('th[data-column-id="giftcard_id"] a');

        await idSortHeader.click();
        await waitForGridAjaxLoad(page);

        const sortClass1 = await idSortHeader.getAttribute('class');

        await idSortHeader.click();
        await waitForGridAjaxLoad(page);

        const sortClass2 = await idSortHeader.getAttribute('class');

        expect(sortClass1).not.toEqual(sortClass2);
    });

    test('GIFT_MGT_Sort_02: Sắp xếp danh sách theo Balance', async ({ page }) => {
        const balanceSortHeader = page.locator('th[data-column-id="balance"] a');

        await balanceSortHeader.click();
        await waitForGridAjaxLoad(page);

        await expect(balanceSortHeader).toHaveClass(/sort-arrow/);
    });
});

// =====================================================================
// SUITE 2: CREATE FLOW
// =====================================================================
test.describe('Gift Card Management - Create Gift Card', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await openNewGiftCardForm(page);
    });

    test('GIFT_MGT_Create_01: Bỏ trống các trường bắt buộc (Websites, Amount)', async ({ page }) => {
        const websiteSelect = getFieldById(page, 'website_ids');
        await websiteSelect.selectOption([]);

        const balanceInput = getFieldById(page, 'balance');
        await balanceInput.fill('');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const websiteError = page.locator('tr').filter({ has: websiteSelect }).locator('.validation-advice');
        const balanceError = page.locator('tr').filter({ has: balanceInput }).locator('.validation-advice');

        await expect(websiteError).toBeVisible();
        await expect(websiteError).toContainText(/This is a required field/i);

        await expect(balanceError).toBeVisible();
        await expect(balanceError).toContainText(/This is a required field/i);

        const color = await balanceError.evaluate(el => window.getComputedStyle(el).color);
        expect(isRedColor(color)).toBe(true);
    });

    test('GIFT_MGT_Create_02: Nhập Amount không hợp lệ , (amount là số âm)', async ({ page }) => {
        await getFieldById(page, 'website_ids').selectOption('1');
        const balanceInput = getFieldById(page, 'balance');

        await balanceInput.fill('-50');
        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const greaterThanZeroError = page.locator('#advice-validate-greater-than-zero-balance');
        await expect(greaterThanZeroError).toBeVisible();
        await expect(greaterThanZeroError).toContainText(/Please enter a number greater than 0/i);
    });

    test('GIFT_MGT_Create_03: Nhập Amount không hợp lệ (amount là chữ và kí tự đặc biệt)', async ({ page }) => {
        await getFieldById(page, 'website_ids').selectOption('1');
        const balanceInput = getFieldById(page, 'balance');

        await balanceInput.fill('abc!@#');
        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const numberError = page.locator('#advice-validate-number-balance');
        await expect(numberError).toBeVisible();
        await expect(numberError).toContainText(/Please enter a valid number in this field/i);
    });

    test('GIFT_MGT_Create_04: Nhập sai định dạng Recipient Email và Sender Email', async ({ page }) => {
        await getFieldById(page, 'website_ids').selectOption('1');
        await getFieldById(page, 'balance').fill('100');

        const recipientEmail = getFieldById(page, 'recipient_email');
        const senderEmail = getFieldById(page, 'sender_email');

        await recipientEmail.fill('invalid_recipient');
        await senderEmail.fill('invalid_sender');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const recipientError = page.locator('tr').filter({ has: recipientEmail }).locator('.validation-advice');
        const senderError = page.locator('tr').filter({ has: senderEmail }).locator('.validation-advice');

        await expect(recipientError).toBeVisible();
        await expect(recipientError).toContainText(/Please enter a valid email address/i);

        await expect(senderError).toBeVisible();
        await expect(senderError).toContainText(/Please enter a valid email address/i);
    });

    test('GIFT_MGT_Create_05: Hệ thống hiển thị lỗi khi nhập trùng mã Gift Card đã tồn tại', async ({ page }) => {
        const duplicateCode = `DUPLICATE-${Date.now()}`;

        await getFieldById(page, 'code').fill(duplicateCode);
        await getFieldById(page, 'website_ids').selectOption('1');
        await getFieldById(page, 'balance').fill('100');

        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(page.locator('.success-msg')).toContainText(/The gift card has been saved/i, { timeout: 15000 });

        await page.locator('#nav-admin-sales').hover();
        await page.locator('#nav-admin-sales-giftcard').hover();
        await page.locator('#nav-admin-sales-giftcard-manage').click();
        await page.getByRole('button', { name: /Add/i }).first().click();

        await getFieldById(page, 'code').fill(duplicateCode);
        await getFieldById(page, 'website_ids').selectOption('1');
        await getFieldById(page, 'balance').fill('200');
        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const errorBody = page.locator('body');
        // await expect(errorBody).toContainText(/Integrity constraint violation.*UNIQUE constraint failed: giftcard\.code/i, { timeout: 10000 });
        await expect(errorBody).toContainText(/Gift card code '.*' already exists/i, { timeout: 10000 });
    });

    test('GIFT_MGT_Create_06: Tạo Gift Card để trống Code (Auto-generate)', async ({ page }) => {
        await getFieldById(page, 'code').fill('');
        await getFieldById(page, 'website_ids').selectOption('1');
        await getFieldById(page, 'balance').fill('50');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator('.success-msg')).toContainText(/The gift card has been saved/i, { timeout: 15000 });
    });

    test('GIFT_MGT_Create_07: Chọn nhiều Websites (Multi-select) cho một Gift Card', async ({ page }) => {
        await getFieldById(page, 'website_ids').selectOption(['1', '2', '3']);
        await getFieldById(page, 'balance').fill('200');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator('.success-msg')).toContainText(/The gift card has been saved/i, { timeout: 15000 });
    });

    test('GIFT_MGT_Create_08: Tạo Gift Card đẩy đủ thông tin tùy chọn (Happy Path Full Fields)', async ({ page }) => {
        await getFieldById(page, 'code').fill(`FULL-${Date.now()}`);
        await getFieldById(page, 'status').selectOption('active');
        await getFieldById(page, 'website_ids').selectOption('1');
        await getFieldById(page, 'balance').fill('300');

        await getFieldById(page, 'expires_at').fill('2026-12-12');

        await getFieldById(page, 'recipient_name').fill('Alice');
        await getFieldById(page, 'recipient_email').fill('alice@demo.com');
        await getFieldById(page, 'sender_name').fill('Bob Admin');
        await getFieldById(page, 'sender_email').fill('admin@demo.com');

        await getFieldById(page, 'message').fill('Happy Birthday!');
        await getFieldById(page, 'comment').fill('Created via Automation Tool');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator('.success-msg')).toContainText(/The gift card has been saved/i, { timeout: 15000 });
    });

    test('GIFT_MGT_Create_09: Tạo Gift Card với trạng thái Disabled ngay từ đầu', async ({ page }) => {
        await getFieldById(page, 'code').fill(`DIS-${Date.now()}`);
        await getFieldById(page, 'status').selectOption('disabled');
        await getFieldById(page, 'website_ids').selectOption('1');
        await getFieldById(page, 'balance').fill('10');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator('.success-msg')).toContainText(/The gift card has been saved/i, { timeout: 15000 });
    });
});

// =====================================================================
// SUITE 3: UPDATE FLOW
// =====================================================================
test.describe('Gift Card Management - Update Gift Card', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
    });

    test('GIFT_MGT_View_02: Kiểm tra giao diện và các nút chức năng trên form Edit', async ({ page }) => {
        await openFirstGiftCardEditForm(page);

        await expect(pageTitle(page)).toContainText('Edit Gift Card');
        await expect(page.getByRole('button', { name: 'Back', exact: false })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Reset', exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: /Delete/i })).toBeVisible();

        const balanceInput = getFieldById(page, 'balance');
        const balanceValue = await balanceInput.inputValue();
        expect(Number(balanceValue)).toBeGreaterThan(0);
    });

    test('GIFT_MGT_Update_01: Cập nhật thành công thông tin Gift Card hợp lệ', async ({ page }) => {
        await openFirstGiftCardEditForm(page);

        const updatedName = `Updated Recipient ${Date.now()}`;
        const recipientInput = getFieldById(page, 'recipient_name');
        await recipientInput.fill(updatedName);

        const messageInput = getFieldById(page, 'message');
        await messageInput.fill('Updated congratulation message!');

        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(page.locator('.success-msg')).toContainText(/The gift card has been saved/i, { timeout: 15000 });
    });

    test('GIFT_MGT_Update_02: Bỏ trống các trường bắt buộc ở form Edit', async ({ page }) => {
        await openFirstGiftCardEditForm(page);

        const balanceInput = getFieldById(page, 'balance');
        await balanceInput.fill('');

        const websiteSelect = getFieldById(page, 'website_ids');
        await websiteSelect.selectOption([]);

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const balanceError = page.locator('tr').filter({ has: balanceInput }).locator('.validation-advice');
        await expect(balanceError).toBeVisible();
        await expect(balanceError).toContainText(/This is a required field/i);

        const color = await balanceError.evaluate(el => window.getComputedStyle(el).color);
        expect(isRedColor(color)).toBe(true);
    });

    test('GIFT_MGT_Update_03: Nhập Amount là chữ và ký tự đặc biệt khi cập nhật Gift Card', async ({ page }) => {
        await openFirstGiftCardEditForm(page);

        const balanceInput = getFieldById(page, 'balance');
        await balanceInput.fill('abc!@#');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const balanceError = page.locator('tr').filter({ has: balanceInput }).locator('.validation-advice');
        await expect(balanceError).toBeVisible();
        await expect(balanceError).toContainText(/Please enter a valid number in this field/i);
    });

    test('GIFT_MGT_Update_05: Thay đổi trạng thái Gift Card thành Disabled', async ({ page }) => {
        await openFirstGiftCardEditForm(page);

        await getFieldById(page, 'status').selectOption('disabled');
        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator('.success-msg')).toContainText(/The gift card has been saved/i, { timeout: 15000 });
    });

    test('GIFT_MGT_Update_06: Nhập email không hợp lệ khi sửa thông tin Gift Card', async ({ page }) => {
        await openFirstGiftCardEditForm(page);

        const recipientEmail = getFieldById(page, 'recipient_email');
        await recipientEmail.fill('bad-email-format');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const emailError = page.locator('tr').filter({ has: recipientEmail }).locator('.validation-advice');
        await expect(emailError).toBeVisible();
        await expect(emailError).toContainText(/Please enter a valid email address/i);
    });

    test('GIFT_MGT_Update_07: Lưu thay đổi và ở lại trang Edit bằng Save and Continue', async ({ page }) => {
        await openFirstGiftCardEditForm(page);

        const adminComment = getFieldById(page, 'comment');
        await adminComment.fill('Checked by Admin audit log');

        const saveAndContinueBtn = page.getByRole('button', { name: /Save and Continue/i });
        await saveAndContinueBtn.click();

        await expect(page.locator('.success-msg')).toContainText(/The gift card has been saved/i, { timeout: 15000 });
        await expect(pageTitle(page)).toContainText('Edit Gift Card');
    });

    test('GIFT_MGT_Update_08: Hủy bỏ chỉnh sửa và quay lại danh sách bằng nút Back', async ({ page }) => {
        await openFirstGiftCardEditForm(page);

        await getFieldById(page, 'recipient_name').fill('Should Not Save');
        await page.getByRole('button', { name: 'Back', exact: false }).click();

        await page.waitForURL(/giftcard\/index/, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await expect(pageTitle(page)).toHaveText('Gift Cards');
    });

});

// SUITE 4: DELETE FLOW
test.describe('Gift Card Management - Delete Gift Card', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
    });

    test('GIFT_MGT_Delete_01: Bấm Cancel trên hộp thoại xác nhận xóa Gift Card', async ({ page }) => {
        await openFirstGiftCardEditForm(page);

        const currentCode = await getFieldById(page, 'code').inputValue();

        page.once('dialog', async dialog => {
            expect(dialog.type()).toBe('confirm');
            await dialog.dismiss();
        });

        const deleteBtn = page.getByRole('button', { name: /Delete/i });
        if (await deleteBtn.isVisible()) {
            await deleteBtn.click();
        } else {
            await page.locator('button.delete, button.scalable.delete').click();
        }

        await expect(pageTitle(page)).toContainText('Edit Gift Card');
        await expect(getFieldById(page, 'code')).toHaveValue(currentCode);
    });

    test('GIFT_MGT_Delete_02: Xóa thành công Gift Card từ form Edit', async ({ page }) => {
        await navigateToGiftCardGrid(page);
        await page.getByRole('button', { name: /Add/i }).first().click();
        await getFieldById(page, 'code').fill(`TEMP-DEL-${Date.now()}`);
        await getFieldById(page, 'website_ids').selectOption('1');
        await getFieldById(page, 'balance').fill('10');
        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(page.locator('.success-msg')).toContainText(/The gift card has been saved/i);

        const firstEditLink = page.locator('#giftcardGrid_table tbody tr').first().locator('a', { hasText: 'Edit' });
        await firstEditLink.click();

        page.once('dialog', async dialog => {
            expect(dialog.type()).toBe('confirm');
            await dialog.accept();
        });

        const deleteBtn = page.getByRole('button', { name: /Delete/i }).first();
        if (await deleteBtn.isVisible()) {
            await deleteBtn.click();
        } else {
            await page.locator('button.delete, button.scalable.delete').click();
        }

        await page.waitForURL(/giftcard\/index/, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await expect(page.locator('.success-msg')).toContainText(/The gift card has been deleted/i, { timeout: 15000 });
    });
});

test.describe('Gift Card Management - Create Gift Card Boundary Cases', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await openNewGiftCardForm(page);
    });

    test('GIFT_MGT_Create_10: Amount bằng 0 hoặc số thập phân biên', async ({ page }) => {
        await getFieldById(page, 'website_ids').selectOption('1');

        for (const amount of ['0', '0.01']) {
            await getFieldById(page, 'code').fill(`BOUNDARY-${amount}-${Date.now()}`);
            await getFieldById(page, 'balance').fill(amount);
            await page.getByRole('button', { name: 'Save', exact: true }).click();

            const feedback = page.locator(
                '.error-msg:visible, .messages .error-msg:visible, .validation-advice:visible, .success-msg:visible'
            ).first();
            await expect(feedback).toBeVisible({ timeout: 15000 });
            await expect(page.locator('body')).not.toContainText(/overflow|SQLSTATE/i);

            if (await page.locator('.success-msg').isVisible().catch(() => false)) {
                await openNewGiftCardForm(page);
                await getFieldById(page, 'website_ids').selectOption('1');
            }
        }
    });

    test('GIFT_MGT_Create_11: Amount cực lớn hoặc vượt giới hạn Currency', async ({ page }) => {
        await getFieldById(page, 'code').fill(`MAX-${Date.now()}`);
        await getFieldById(page, 'website_ids').selectOption('1');
        await getFieldById(page, 'balance').fill('999999999999999');
        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator(
            '.error-msg:visible, .messages .error-msg:visible, .validation-advice:visible, .success-msg:visible'
        ).first())
            .toBeVisible({ timeout: 15000 });
        await expect(page.locator('body')).not.toContainText(/overflow|SQLSTATE|e\+/i);
    });

    test('GIFT_MGT_Create_12: Expires At bằng hôm nay hoặc trong quá khứ', async ({ page }) => {
        await getFieldById(page, 'website_ids').selectOption('1');
        await getFieldById(page, 'balance').fill('100');

        const today = new Date();
        const todayValue = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
        const pastValue = '2020-01-01';

        for (const expiresAt of [todayValue, pastValue]) {
            await getFieldById(page, 'code').fill(`EXP-${expiresAt}-${Date.now()}`);
            await getFieldById(page, 'expires_at').fill(expiresAt);
            await page.getByRole('button', { name: 'Save', exact: true }).click();

            await expect(page.locator(
                '.error-msg:visible, .messages .error-msg:visible, .validation-advice:visible, .success-msg:visible'
            ).first())
                .toBeVisible({ timeout: 15000 });
            await expect(page.locator('body')).not.toContainText(/SQLSTATE|Integrity constraint/i);

            if (await page.locator('.success-msg').isVisible().catch(() => false)) {
                await openNewGiftCardForm(page);
                await getFieldById(page, 'website_ids').selectOption('1');
                await getFieldById(page, 'balance').fill('100');
            }
        }
    });

    test('GIFT_MGT_Create_13: Code có khoảng trắng, ký tự đặc biệt hoặc Unicode', async ({ page }) => {
        await getFieldById(page, 'website_ids').selectOption('1');
        await getFieldById(page, 'balance').fill('100');

        for (const code of [`  CODE-${Date.now()}  `, `CODE!@#${Date.now()}`, 'CARD-测试']) {
            await getFieldById(page, 'code').fill(code);
            await page.getByRole('button', { name: 'Save', exact: true }).click();

            await expect(page.locator(
                '.error-msg:visible, .messages .error-msg:visible, .validation-advice:visible, .success-msg:visible'
            ).first())
                .toBeVisible({ timeout: 15000 });
            await expect(page.locator('body')).not.toContainText(/SQLSTATE|Integrity constraint/i);

            if (await page.locator('.success-msg').isVisible().catch(() => false)) {
                await openNewGiftCardForm(page);
                await getFieldById(page, 'website_ids').selectOption('1');
                await getFieldById(page, 'balance').fill('100');
            }
        }
    });

});