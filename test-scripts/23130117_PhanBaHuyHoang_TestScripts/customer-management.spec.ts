import { test, expect, Page, Locator } from '@playwright/test';

const ADMIN_URL = 'https://demo.mahocommerce.com/admin2941834';
const USERNAME = 'demo';
const PASSWORD = 'demo1234demo1234';

// =====================================================================
// CÁC HÀM DÙNG CHUNG (SHARED HELPERS)
// =====================================================================
const pageTitle = (page: Page) =>
    page.locator('.content-header').getByRole('heading', { level: 3 }).first();

const getAccountField = (page: Page, id: string): Locator =>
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

export async function navigateToCustomerGrid(page: Page): Promise<void> {
    try {
        await page.locator('#nav-admin-customer').hover();
        await page.locator('#nav-admin-customer-manage').click({ timeout: 10000 });
    } catch {
        console.log('Không bấm được menu Customers, dùng URL dự phòng...');
        await page.goto(`${ADMIN_URL}/customer/`, { waitUntil: 'domcontentloaded' });
    }
    await expect(pageTitle(page)).toContainText('Manage Customers', { timeout: 30000 });
}

export async function waitForGridAjaxLoad(page: Page): Promise<void> {
    const loadingMask = page.locator('#loading-mask');
    await expect(loadingMask).toBeVisible({ timeout: 5000 }).catch(() => { });
    await expect(loadingMask).toBeHidden({ timeout: 30000 });
}

export async function openNewCustomerForm(page: Page): Promise<void> {
    await navigateToCustomerGrid(page);

    await page.getByRole('button', { name: 'Add', exact: true }).click();

    await expect(pageTitle(page)).toContainText('New Customer', { timeout: 30000 });
    await expect(page.locator('#loading-mask')).toBeHidden({ timeout: 30000 });
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
}

export async function openFirstCustomerEditForm(page: Page): Promise<void> {
    await navigateToCustomerGrid(page);

    // Mở link Edit ở dòng đầu tiên trên lưới Customer
    const firstEditLink = page.locator('#customerGrid_table tbody tr').first().locator('a', { hasText: 'Edit' });
    await expect(firstEditLink).toBeVisible({ timeout: 10000 });
    await firstEditLink.click();

    // Verify đã vào trang Edit Customer thành công
    await page.waitForURL(/customer\/edit/, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await expect(page.locator('#loading-mask')).toBeHidden({ timeout: 30000 });

    // Click chuyển sang tab Account Information ở thanh sidebar
    const accountTab = page.locator('#customer_info_tabs_account');
    await accountTab.click();
}

// =====================================================================
// SUITE 1: LIST, SEARCH, FILTER, SORT, PAGINATION & MASS ACTION
// =====================================================================
test.describe('Customer Management - List, Search, Filter, Sort', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await navigateToCustomerGrid(page);
    });

    // 1. VIEW & LIST
    test('CUST_MGT_List_01: Kiểm tra hiển thị bảng và các cột mặc định', async ({ page }) => {
        const gridTable = page.locator('#customerGrid_table');
        await expect(gridTable).toBeVisible();

        const headers = gridTable.locator('thead tr.headings th');
        await expect(headers.locator('text="ID"').first()).toBeVisible();
        await expect(headers.locator('text="Name"').first()).toBeVisible();
        await expect(headers.locator('text="Email"').first()).toBeVisible();
        await expect(headers.locator('text="Country"').first()).toBeVisible();
        await expect(headers.locator('text="Customer Since"').first()).toBeVisible();
    });

    test('CUST_MGT_Action_01: Kiểm tra dữ liệu Customer khi truy cập trang Edit', async ({ page }) => {
        const firstRow = page.locator('#customerGrid_table tbody tr').first();

        const originalEmail = (await firstRow.locator('td:nth-child(4)').innerText()).trim();
        const editLink = firstRow.locator('a', { hasText: 'Edit' });

        expect(originalEmail).not.toBe('');
        await expect(editLink).toBeVisible();

        await editLink.click();

        const accountTab = page.locator('#customer_info_tabs_account');
        await accountTab.click();

        const firstNameInput = page.locator('input[name="account[firstname]"]');
        const lastNameInput = page.locator('input[name="account[lastname]"]');
        const emailInput = page.locator('input[name="account[email]"]');

        await expect(firstNameInput).toBeVisible();
        await expect(lastNameInput).toBeVisible();
        await expect(emailInput).toBeVisible();

        await expect(firstNameInput).not.toHaveValue('');
        await expect(lastNameInput).not.toHaveValue('');
        await expect(emailInput).toHaveValue(originalEmail);

        await expect(emailInput).toBeEditable();
    });

    // 2. SEARCH
    test('CUST_MGT_Search_01: Tìm kiếm Customer bằng Email chính xác', async ({ page }) => {
        const firstRowEmailCell = page.locator('#customerGrid_table tbody tr').first().locator('td:nth-child(4)');
        const searchEmail = (await firstRowEmailCell.innerText()).trim();
        expect(searchEmail).not.toBe('');

        const emailFilterInput = page.locator('#customerGrid_filter_email');
        await emailFilterInput.fill(searchEmail);
        await emailFilterInput.press('Enter');
        await waitForGridAjaxLoad(page);

        const resultingEmailCells = page.locator('#customerGrid_table tbody tr td:nth-child(4)');
        const count = await resultingEmailCells.count();
        expect(count).toBeGreaterThan(0);
        for (let i = 0; i < count; i++) {
            await expect(resultingEmailCells.nth(i)).toHaveText(searchEmail);
        }
    });

    test('CUST_MGT_Search_02: Tìm kiếm Customer bằng một phần Tên (Partial Name)', async ({ page }) => {
        const fullName = await page.locator('#customerGrid_table tbody tr').first().locator('td:nth-child(3)').innerText();
        const searchName = fullName.split(/\s+/)[0];

        const nameFilterInput = page.locator('#customerGrid_filter_name');
        await nameFilterInput.fill(searchName);
        await page.getByRole('button', { name: 'Search', exact: true }).click();
        await waitForGridAjaxLoad(page);

        const resultingNameCells = page.locator('#customerGrid_table tbody tr td:nth-child(3)');
        const count = await resultingNameCells.count();
        expect(count).toBeGreaterThan(0);
        for (let i = 0; i < count; i++) {
            await expect(resultingNameCells.nth(i)).toContainText(searchName, { ignoreCase: true });
        }
    });

    test('CUST_MGT_Search_03: Trạng thái Empty (No records) khi search Email không tồn tại', async ({ page }) => {
        const nonExistentEmail = `not_found_${Date.now()}@domain.com`;

        const emailFilterInput = page.locator('#customerGrid_filter_email');
        await emailFilterInput.fill(nonExistentEmail);
        await page.getByRole('button', { name: 'Search', exact: true }).click();
        await waitForGridAjaxLoad(page);

        const emptyCell = page.locator('#customerGrid_table tbody tr td.empty-text');
        await expect(emptyCell).toBeVisible();
        await expect(emptyCell).toContainText(/No records found/i);
    });

    // 3. FILTER & RESET
    test('CUST_MGT_Filter_01: Lọc danh sách Customer theo Country (Quốc gia)', async ({ page }) => {
        const targetCountry = 'United States';
        const targetValue = 'US';

        const countrySelect = page.locator('#customerGrid_filter_billing_country_id');
        await countrySelect.selectOption(targetValue);
        await page.getByRole('button', { name: 'Search', exact: true }).click();
        await waitForGridAjaxLoad(page);

        const countryCells = page.locator('#customerGrid_table tbody tr td:nth-child(8)');
        const rowCount = await countryCells.count();
        if (rowCount > 0 && !(await page.locator('.empty-text').isVisible())) {
            for (let i = 0; i < rowCount; i++) {
                await expect(countryCells.nth(i)).toContainText(targetCountry);
            }
        }
    });

    test('CUST_MGT_Filter_02: Lọc theo Customer Since (Date Range) và Hủy lọc (Reset Filter)', async ({ page }) => {
        const resetBtn = page.getByRole('button', { name: /Reset Filter/i });
        if (await resetBtn.isVisible()) {
            await resetBtn.click();
            await waitForGridAjaxLoad(page);
        }

        const initialRowCount = await page.locator('#customerGrid_table tbody tr').count();

        const dateFromInput = page.locator('input[name="customer_since[from]"]');
        const dateToInput = page.locator('input[name="customer_since[to]"]');

        await dateFromInput.fill('2023-01-01');
        await dateToInput.fill('2026-12-31');

        await page.getByRole('button', { name: 'Search', exact: true }).click();
        await waitForGridAjaxLoad(page);

        const filteredRowCount = await page.locator('#customerGrid_table tbody tr').count();
        expect(filteredRowCount).toBeGreaterThanOrEqual(1);

        await resetBtn.click();
        await waitForGridAjaxLoad(page);

        await expect(dateFromInput).toHaveValue('');
        const resetRowCount = await page.locator('#customerGrid_table tbody tr').count();
        expect(resetRowCount).toEqual(initialRowCount);
    });

    // 4. SORT
    test('CUST_MGT_Sort_01: Sắp xếp bảng dữ liệu theo ID', async ({ page }) => {
        const idSortHeader = page.locator('th[data-column-id="entity_id"] a');

        await idSortHeader.click();
        await waitForGridAjaxLoad(page);
        const sortClass1 = await idSortHeader.getAttribute('class');

        await idSortHeader.click();
        await waitForGridAjaxLoad(page);
        const sortClass2 = await idSortHeader.getAttribute('class');

        expect(sortClass1).not.toEqual(sortClass2);
        await expect(idSortHeader).toHaveClass(/sort-arrow/);
    });

    // 5. PAGINATION & MASS ACTION
    test('CUST_MGT_Paginate_01: Thay đổi số dòng hiển thị (Items per page)', async ({ page }) => {
        const pageSizeSelect = page.locator('select[name="limit"]').first();

        if (await pageSizeSelect.isVisible()) {
            await pageSizeSelect.selectOption('50');
            await waitForGridAjaxLoad(page);

            const rowCount = await page.locator('#customerGrid_table tbody tr').count();
            expect(rowCount).toBeLessThanOrEqual(50);
        } else {
            console.log('Không đủ data hiển thị thanh Pagination để test');
            test.skip();
        }
    });

    test('CUST_MGT_Action_05: Cập nhật nhóm cho nhiều khách hàng qua Mass Action (Assign Group)', async ({ page }) => {
        const customerRows = page.locator('#customerGrid_table tbody tr').filter({ hasNot: page.locator('.empty-text') });
        const checkboxes = customerRows.locator('.massaction-checkbox');

        test.skip((await checkboxes.count()) < 3, 'Grid không có đủ ít nhất 3 khách hàng để test Mass Action');

        const targetIds: string[] = [];
        for (let i = 0; i < 3; i++) {
            const id = await customerRows.nth(i).locator('td:nth-child(2)').innerText();
            targetIds.push(id.trim());
        }

        for (let i = 0; i < 3; i++) {
            await checkboxes.nth(i).check();
        }

        const massActionSelect = page.locator('#customerGrid_massaction-select');
        await massActionSelect.selectOption('assign_group');

        const targetGroupValue = '2';
        const targetGroupName = 'Wholesale';
        const groupSelect = page.locator('#customerGrid_massaction-form-additional select[name="group"]');

        await expect(groupSelect).toBeVisible();
        await groupSelect.selectOption(targetGroupValue);

        await Promise.all([
            page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
            page.getByRole('button', { name: 'Submit', exact: true }).click()
        ]);

        const successMsg = page.locator('.success-msg');
        await expect(successMsg).toBeVisible();
        await expect(successMsg).toContainText(/Total of \d+ record\(s\) were updated/i);

        for (const id of targetIds) {
            const targetRow = page.locator('#customerGrid_table tbody tr').filter({
                has: page.locator('td:nth-child(2)', { hasText: new RegExp(`^\\s*${id}\\s*$`) })
            }).first();

            const updatedGroupCell = targetRow.locator('td:nth-child(5)');
            await expect(updatedGroupCell).toContainText(targetGroupName);
        }
    });
});

// =====================================================================
// SUITE 2: ADD CUSTOMER FLOW
// =====================================================================
test.describe('Customer Management - Create Customer', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await openNewCustomerForm(page);
    });

    test('CUST_MGT_Create_01: Bỏ trống các trường bắt buộc ở tab Account Info', async ({ page }) => {
        const websiteSelect = getAccountField(page, '_accountwebsite_id');
        await websiteSelect.selectOption({ value: '' });

        await getAccountField(page, '_accountfirstname').fill('');
        await getAccountField(page, '_accountlastname').fill('');
        await getAccountField(page, '_accountemail').fill('');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const requiredIds = ['_accountwebsite_id', '_accountfirstname', '_accountlastname', '_accountemail'];

        for (const fieldId of requiredIds) {
            const field = getAccountField(page, fieldId);
            const errorElement = page.locator('tr').filter({ has: field }).locator('.validation-advice');

            await expect(errorElement).toBeVisible();
            await expect(errorElement).toContainText(/Please select|This is a required field/i);

            const color = await errorElement.evaluate(el => window.getComputedStyle(el).color);
            expect(isRedColor(color)).toBe(true);
        }
    });

    test('CUST_MGT_Create_02: Nhập sai định dạng trường Email', async ({ page }) => {
        const emailField = getAccountField(page, '_accountemail');
        await emailField.fill('invalid_email_format');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const emailError = page.locator('tr').filter({ has: emailField }).locator('.validation-advice');
        await expect(emailError).toBeVisible();
        await expect(emailError).toContainText(/Please enter a valid email address/i);
    });

    test('CUST_MGT_Create_03: Nhập Password không đủ độ dài tối thiểu', async ({ page }) => {
        const passwordField = getAccountField(page, '_accountpassword');
        await passwordField.fill('1b!');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const passError = page.locator('tr').filter({ has: passwordField }).locator('.validation-advice');
        await expect(passError).toBeVisible();
        await expect(passError).toContainText(/Please enter more characters or clean leading or trailing spaces/i);
    });

    test('CUST_MGT_Create_04: Checkbox "Email Link to Set Password" disable trường Password', async ({ page }) => {
        const passwordField = getAccountField(page, '_accountpassword');
        const emailLinkCheckbox = page.locator('#account-send-pass');

        await expect(passwordField).toBeEnabled();

        await emailLinkCheckbox.check();
        await expect(passwordField).toBeDisabled();

        await emailLinkCheckbox.uncheck();
        await expect(passwordField).toBeEnabled();
    });

    test('CUST_MGT_Create_05: Hủy bỏ thay đổi bằng nút Reset form', async ({ page }) => {
        const firstNameField = getAccountField(page, '_accountfirstname');
        await firstNameField.fill('Test Reset Name');

        await page.getByRole('button', { name: 'Reset', exact: true }).click();
        await page.waitForLoadState('networkidle');

        await expect(getAccountField(page, '_accountfirstname')).toHaveValue('');
    });

    test('CUST_MGT_Create_06: Bỏ trống các trường bắt buộc khi thêm mới Address', async ({ page }) => {
        await page.locator('#customer_info_tabs_addresses').click();
        await page.locator('#add_address_button').click();
        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const cityError = page.locator('.validation-advice[id$="city"]').first();
        await expect(cityError).toBeVisible();
        await expect(cityError).toContainText(/required field/i);
    });

    test('CUST_MGT_Create_07: Thêm Customer với 2 địa chỉ và set Default Billing/Shipping chéo nhau', async ({ page }) => {
        const uniqueEmail = `multi.address.${Date.now()}@demo.com`;

        await getAccountField(page, '_accountwebsite_id').selectOption('1');
        await getAccountField(page, '_accountgroup_id').selectOption('1');
        await getAccountField(page, '_accountfirstname').fill('Multi');
        await getAccountField(page, '_accountlastname').fill('Address');
        await getAccountField(page, '_accountemail').fill(uniqueEmail);
        await getAccountField(page, '_accountpassword').fill('Demo1234!');

        await page.locator('#customer_info_tabs_addresses').click();

        // Địa chỉ 1 (Default Billing)
        await page.locator('#add_address_button').click();
        const address1City = page.locator('input[id="_item1city"]');
        await address1City.waitFor({ state: 'visible', timeout: 5000 });

        await address1City.fill('Hanoi');
        await page.locator('input[id="_item1postcode"]').fill('100000');
        await page.locator('input[id="_item1telephone"]').fill('0901111111');
        await page.locator('input[id="_item1street0"]').fill('123 Pho Hue');
        await page.locator('select[id="_item1country_id"]').selectOption('VN');
        await page.locator('#address_item_billing_item1').check();

        // Địa chỉ 2 (Default Shipping)
        await page.locator('#add_address_button').click();
        const address2City = page.locator('input[id="_item2city"]');
        await address2City.waitFor({ state: 'visible', timeout: 5000 });

        await address2City.fill('Da Nang');
        await page.locator('input[id="_item2postcode"]').fill('550000');
        await page.locator('input[id="_item2telephone"]').fill('0902222222');
        await page.locator('input[id="_item2street0"]').fill('456 Tran Phu');
        await page.locator('select[id="_item2country_id"]').selectOption('VN');
        await page.locator('#address_item_shipping_item2').check();

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await page.waitForURL(/customer\/index/);
        await expect(page.locator('.success-msg')).toContainText(/The customer has been saved/i, { timeout: 15000 });
    });

    test('CUST_MGT_Create_08: Thêm mới Customer với đầy đủ thông tin + 1 Địa chỉ', async ({ page }) => {
        const uniqueEmail = `full.customer.${Date.now()}@demo.com`;

        await getAccountField(page, '_accountwebsite_id').selectOption('1');
        await getAccountField(page, '_accountgroup_id').selectOption('1');

        await getAccountField(page, '_accountfirstname').fill('John');
        await getAccountField(page, '_accountlastname').fill('Doe');
        await getAccountField(page, '_accountemail').fill(uniqueEmail);
        await getAccountField(page, '_accountpassword').fill('Demo1234!');

        await page.locator('#customer_info_tabs_addresses').click();
        await page.locator('#add_address_button').click();

        const cityInput = page.locator('input[id^="_item"][id$="city"]');
        await cityInput.waitFor({ state: 'visible', timeout: 5000 });
        await cityInput.fill('Cupertino');
        await page.locator('input[id^="_item"][id$="postcode"]').fill('95014');
        await page.locator('input[id^="_item"][id$="telephone"]').fill('0123456789');
        await page.locator('input[id^="_item"][id$="street0"]').fill('1 Apple Park Way');
        await page.locator('select[id^="_item"][id$="region_id"]').selectOption('12');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await page.waitForURL(/customer\/index/);
        await expect(page.locator('.success-msg')).toContainText(/The customer has been saved/i, { timeout: 15000 });
    });

    test('CUST_MGT_Create_09: Thêm mới Customer chỉ với Account Info (Happy Path)', async ({ page }) => {
        const uniqueEmail = `mini.customer.${Date.now()}@demo.com`;

        await getAccountField(page, '_accountwebsite_id').selectOption('1');
        await getAccountField(page, '_accountgroup_id').selectOption('1');

        await getAccountField(page, '_accountfirstname').fill('Jane');
        await getAccountField(page, '_accountlastname').fill('Smith');
        await getAccountField(page, '_accountemail').fill(uniqueEmail);
        await getAccountField(page, '_accountpassword').fill('Demo1234!');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator('.success-msg')).toContainText(/The customer has been saved/i, { timeout: 15000 });
    });

    test('CUST_MGT_Create_10: Đăng nhập Storefront thành công với tài khoản vừa tạo', async ({ page }) => {
        const uniqueEmail = `e2e.democustomer.${Date.now()}@demo.com`;
        const customerPassword = 'abc123!@#';
        const STOREFRONT_URL = 'https://demo.mahocommerce.com/default/';

        // PHASE 1: TẠO TÀI KHOẢN TRÊN ADMIN
        await getAccountField(page, '_accountwebsite_id').selectOption('1');
        await getAccountField(page, '_accountgroup_id').selectOption('1');

        await getAccountField(page, '_accountfirstname').fill('Jane');
        await getAccountField(page, '_accountlastname').fill('Smith');
        await getAccountField(page, '_accountemail').fill(uniqueEmail);
        await getAccountField(page, '_accountpassword').fill(customerPassword);

        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(page.locator('.success-msg')).toContainText(/The customer has been saved/i, { timeout: 15000 });

        // PHASE 2: ĐĂNG NHẬP TRÊN STOREFRONT
        await page.goto(STOREFRONT_URL, { waitUntil: 'domcontentloaded' });
        await page.locator('a.skip-account').click();

        const emailInput = page.locator('input#email');
        await emailInput.waitFor({ state: 'visible', timeout: 5000 });

        await emailInput.fill(uniqueEmail);
        await page.locator('input#pass').fill(customerPassword);
        await page.locator('button#send2').click();

        const dashboardTitle = page.getByRole('heading', { level: 1 }).first();
        await expect(dashboardTitle).toContainText(/My Dashboard/i, { timeout: 10000 });
    });
});

// =====================================================================
// SUITE 3: UPDATE FLOW
// =====================================================================
test.describe('Customer Management - Update Customer', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
    });

    test('CUST_MGT_View_03: Kiểm tra giao diện và các nút chức năng trên form Edit Customer', async ({ page }) => {
        await openFirstCustomerEditForm(page);

        await expect(page.getByRole('button', { name: 'Back', exact: false })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Reset', exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
        await expect(page.getByRole('button', { name: /Delete/i })).toBeVisible();

        await expect(getAccountField(page, '_accountfirstname')).not.toHaveValue('');
        await expect(getAccountField(page, '_accountemail')).not.toHaveValue('');
    });

    test('CUST_MGT_Update_01: Cập nhật thành công First Name và Last Name hợp lệ', async ({ page }) => {
        await openFirstCustomerEditForm(page);

        const updatedFirstName = `QAFirst${Date.now()}`;
        const updatedLastName = `QALast${Date.now()}`;

        await getAccountField(page, '_accountfirstname').fill(updatedFirstName);
        await getAccountField(page, '_accountlastname').fill(updatedLastName);

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator('.success-msg')).toContainText(/The customer has been saved/i, { timeout: 15000 });
    });

    test('CUST_MGT_Update_02: Bỏ trống các trường bắt buộc (First Name, Email) khi Edit', async ({ page }) => {
        await openFirstCustomerEditForm(page);

        const firstNameInput = getAccountField(page, '_accountfirstname');
        const emailInput = getAccountField(page, '_accountemail');

        await firstNameInput.fill('');
        await emailInput.fill('');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const firstNameError = page.locator('tr').filter({ has: firstNameInput }).locator('.validation-advice').last();
        const emailError = page.locator('tr').filter({ has: emailInput }).locator('.validation-advice').last();

        await expect(firstNameError).toBeVisible();
        await expect(firstNameError).toContainText(/This is a required field/i);

        await expect(emailError).toBeVisible();
        await expect(emailError).toContainText(/This is a required field/i);

        const color = await firstNameError.evaluate(el => window.getComputedStyle(el).color);
        expect(isRedColor(color)).toBe(true);
    });

    test('CUST_MGT_Update_03: Nhập sai định dạng Email khi sửa thông tin Customer', async ({ page }) => {
        await openFirstCustomerEditForm(page);

        const emailInput = getAccountField(page, '_accountemail');
        await emailInput.fill('invalid_email_format');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const emailError = page.locator('tr').filter({ has: emailInput }).locator('.validation-advice').last();
        await expect(emailError).toBeVisible();
        await expect(emailError).toContainText(/Please enter a valid email address/i);
    });

    test('CUST_MGT_Update_04: Cập nhật Nhóm khách hàng (Customer Group)', async ({ page }) => {
        await openFirstCustomerEditForm(page);

        const groupSelect = getAccountField(page, '_accountgroup_id');
        await groupSelect.selectOption({ index: 1 });

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator('.success-msg')).toContainText(/The customer has been saved/i, { timeout: 15000 });
    });

    test('CUST_MGT_Update_05: Đặt mật khẩu mới cho Customer thành công', async ({ page }) => {
        await openFirstCustomerEditForm(page);

        const passwordInput = getAccountField(page, '_accountnew_password');
        await passwordInput.fill('NewPassword123!');

        const confirmInput = getAccountField(page, '_accountcurrent_password');
        await confirmInput.fill('demo1234demo1234');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator('.success-msg')).toContainText(/The customer has been saved/i, { timeout: 15000 });
    });

    test('CUST_MGT_Update_07: Hủy chỉnh sửa bằng nút Back', async ({ page }) => {
        await openFirstCustomerEditForm(page);

        await getAccountField(page, '_accountfirstname').fill('CancelledName');

        await page.getByRole('button', { name: 'Back', exact: false }).click();

        await page.waitForURL(/customer\/index/, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await expect(pageTitle(page)).toContainText('Manage Customers');
    });

});

// SUITE 4: DELETE FLOW
test.describe('Customer Management - Delete Customer', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
    });

    test('CUST_MGT_Delete_01: Hủy bỏ thao tác xóa khi bấm Cancel trên popup xác nhận', async ({ page }) => {
        await openFirstCustomerEditForm(page);

        const currentEmail = await getAccountField(page, '_accountemail').inputValue();

        page.once('dialog', async dialog => {
            expect(dialog.type()).toBe('confirm');
            await dialog.dismiss();
        });

        await page.getByRole('button', { name: /Delete/i }).click();

        await expect(page).toHaveURL(/customer\/edit/);
        await expect(getAccountField(page, '_accountemail')).toHaveValue(currentEmail);
    });

    test('CUST_MGT_Delete_02: Xóa thành công Customer từ trang Edit khi bấm OK', async ({ page }) => {
        // 1. Tạo mới 1 Customer rác để đem đi xóa an toàn
        await navigateToCustomerGrid(page);
        await page.getByRole('button', { name: /Add/i }).click();

        const tempEmail = `temp.del.${Date.now()}@demo.com`;
        await getAccountField(page, '_accountwebsite_id').selectOption('1');
        await getAccountField(page, '_accountgroup_id').selectOption('1');
        await getAccountField(page, '_accountfirstname').fill('Temp');
        await getAccountField(page, '_accountlastname').fill('Delete');
        await getAccountField(page, '_accountemail').fill(tempEmail);
        await getAccountField(page, '_accountpassword').fill('Demo1234!');
        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(page.locator('.success-msg')).toContainText(/The customer has been saved/i);

        // 2. Mở lại bản ghi vừa tạo
        const firstEditLink = page.locator('#customerGrid_table tbody tr').first().locator('a', { hasText: 'Edit' });
        await firstEditLink.click();

        // 3. Lắng nghe Dialog và bấm OK (Accept)
        page.once('dialog', async dialog => {
            expect(dialog.type()).toBe('confirm');
            await dialog.accept();
        });

        // 4. Click Delete
        await page.getByRole('button', { name: /Delete/i }).click();

        // 5. Verify chuyển về trang Grid và xuất hiện thông báo đã xóa thành công
        await page.waitForURL(/customer\/index/, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await expect(page.locator('.success-msg')).toContainText(/The customer has been deleted/i, { timeout: 15000 });
    });
});

test.describe('Customer Management - Create Customer Validation Cases', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await openNewCustomerForm(page);
    });

    test('CUST_MGT_Create_11: Tạo Customer với Email đã tồn tại', async ({ page }) => {
        await navigateToCustomerGrid(page);
        await page.getByRole('button', { name: 'Add', exact: true }).click();

        const email = `duplicate.${Date.now()}@demo.com`;
        await getAccountField(page, '_accountwebsite_id').selectOption('1');
        await getAccountField(page, '_accountgroup_id').selectOption('1');
        await getAccountField(page, '_accountfirstname').fill('Duplicate');
        await getAccountField(page, '_accountlastname').fill('Email');
        await getAccountField(page, '_accountemail').fill(email);
        await getAccountField(page, '_accountpassword').fill('Demo1234!');
        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(page.locator('.success-msg')).toContainText(/The customer has been saved/i, { timeout: 15000 });

        await openNewCustomerForm(page);
        await getAccountField(page, '_accountwebsite_id').selectOption('1');
        await getAccountField(page, '_accountgroup_id').selectOption('1');
        await getAccountField(page, '_accountfirstname').fill('Duplicate');
        await getAccountField(page, '_accountlastname').fill('Email');
        await getAccountField(page, '_accountemail').fill(email);
        await getAccountField(page, '_accountpassword').fill('Demo1234!');
        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator(
            '.error-msg:visible, .messages .error-msg:visible, .validation-advice:visible'
        ).first())
            .toBeVisible({ timeout: 15000 });
        await expect(page.locator('body')).not.toContainText(/Integrity constraint|SQLSTATE/i);
    });

    test('CUST_MGT_Create_12: Email có khoảng trắng, Unicode hoặc domain không hợp lệ', async ({ page }) => {
        await getAccountField(page, '_accountwebsite_id').selectOption('1');
        await getAccountField(page, '_accountgroup_id').selectOption('1');
        await getAccountField(page, '_accountfirstname').fill('Email');
        await getAccountField(page, '_accountlastname').fill('Boundary');

        for (const email of ['  user@demo.com  ', '用户@demo.com', 'invalid@']) {
            await getAccountField(page, '_accountemail').fill(email);
            await getAccountField(page, '_accountpassword').fill('Demo1234!');
            await page.getByRole('button', { name: 'Save', exact: true }).click();

            const feedback = page.locator(
                '.error-msg:visible, .messages .error-msg:visible, .validation-advice:visible, .success-msg:visible'
            ).first();
            await expect(feedback).toBeVisible({ timeout: 15000 });
            await expect(page.locator('body')).not.toContainText(/Integrity constraint|SQLSTATE/i);

            if (await page.locator('.success-msg').isVisible().catch(() => false)) {
                await openNewCustomerForm(page);
                await getAccountField(page, '_accountwebsite_id').selectOption('1');
                await getAccountField(page, '_accountgroup_id').selectOption('1');
                await getAccountField(page, '_accountfirstname').fill('Email');
                await getAccountField(page, '_accountlastname').fill('Boundary');
            }
        }
    });

});

test.describe('Customer Management - Update Customer Boundary Cases', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
    });

    test('CUST_MGT_Update_06: Đổi mật khẩu với Current Admin Password sai', async ({ page }) => {
        await openFirstCustomerEditForm(page);
        await getAccountField(page, '_accountnew_password').fill('NewPassword123!');
        await getAccountField(page, '_accountcurrent_password').fill('wrong-admin-password');
        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator(
            '.error-msg:visible, .messages .error-msg:visible, .validation-advice:visible'
        ).first())
            .toBeVisible({ timeout: 15000 });
        await expect(page.locator('body')).not.toContainText(/SQLSTATE|Integrity constraint/i);
    });

    test('CUST_MGT_Update_10: Hủy Edit sau thay đổi Account và Address', async ({ page }) => {
        await openFirstCustomerEditForm(page);
        await getAccountField(page, '_accountfirstname').fill(`Cancelled-${Date.now()}`);

        await page.getByRole('button', { name: 'Back', exact: false }).click();
        await page.waitForURL(/customer\/index/, { waitUntil: 'domcontentloaded', timeout: 15000 });
        await navigateToCustomerGrid(page);
        await expect(pageTitle(page)).toContainText('Manage Customers');
    });

});

test.describe('Customer Management - Create Customer Storefront Integration', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await openNewCustomerForm(page);
    });

    test('CUST_MGT_Create_13: Login Storefront sau khi tạo Customer tối thiểu', async ({ page }) => {
        const email = `minimal.login.${Date.now()}@demo.com`;
        const password = 'Demo1234!';

        await getAccountField(page, '_accountwebsite_id').selectOption('1');
        await getAccountField(page, '_accountgroup_id').selectOption('1');
        await getAccountField(page, '_accountfirstname').fill('Minimal');
        await getAccountField(page, '_accountlastname').fill('Login');
        await getAccountField(page, '_accountemail').fill(email);
        await getAccountField(page, '_accountpassword').fill(password);
        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await expect(page.locator('.success-msg')).toContainText(/The customer has been saved/i, { timeout: 15000 });

        await page.goto('https://demo.mahocommerce.com/default/', { waitUntil: 'domcontentloaded' });
        await page.getByRole('link', { name: /Sign In|Account/i }).first().click();

        const emailField = page.locator('#email');
        const passwordField = page.locator('#pass');
        if (await emailField.isVisible()) {
            await emailField.fill(email);
            await passwordField.fill(password);
            await page.getByRole('button', { name: /Login|Sign In/i }).click();
            await expect(page.locator('body')).toContainText(/My Dashboard|Account Information/i, { timeout: 30000 });
        } else {
            test.skip(true, 'BLOCKER: Storefront login selector không hiện; cần xác nhận route và UI storefront.');
        }
    });
});
