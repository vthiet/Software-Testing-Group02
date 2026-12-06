import { test, expect, Page, Locator } from '@playwright/test';

const ADMIN_URL = 'https://demo.mahocommerce.com/admin2941834';
const USERNAME = 'demo';
const PASSWORD = 'demo1234demo1234';

const DATA = {
    partialName: 'Training',
    missingName: 'XYZ123ABC',
    sku: 'G-HAND-CREAM-CITRUS',
    website: 'Aurelie',
    priceFrom: '100',
    priceTo: '2000',
    targetProductName: 'Halo ring 48',
    newPrice: '220',
    deleteSku: 'Halo ring 50',
};


const GRID_AJAX = /catalog_product\/grid/;

const grid = (page: Page): Locator => page.locator('#productGrid');
const dataTable = (page: Page): Locator => grid(page).locator('#productGrid_table');

const dataRows = (page: Page): Locator =>
    dataTable(page).getByRole('row').filter({ has: page.getByRole('checkbox') });


const filterField = (page: Page, key: string): Locator =>
    page.locator(`#productGrid_product_filter_${key}`);


const sortLink = (page: Page, colId: string): Locator =>
    dataTable(page).locator(`tr.headings th[data-column-id="${colId}"] a`);

const searchButton = (page: Page): Locator =>
    grid(page).getByRole('button', { name: 'Search', exact: true });


async function columnIndex(page: Page, colId: string): Promise<number> {
    const ids = await dataTable(page)
        .locator('tr.headings th')
        .evaluateAll(ths => ths.map(th => th.getAttribute('data-column-id')));
    const idx = ids.indexOf(colId);
    if (idx === -1) throw new Error(`Không có cột "${colId}". Các cột hiện có: ${ids.join(', ')}`);
    return idx;
}

async function columnTexts(page: Page, colId: string): Promise<string[]> {
    const idx = await columnIndex(page, colId);
    return dataRows(page).evaluateAll(
        (rows, i) => rows.map(r => (r.querySelectorAll('td')[i]?.textContent ?? '').trim()),
        idx
    );
}

async function reloadGrid(page: Page, action: () => Promise<void>) {
    await Promise.all([
        page.waitForResponse(r => GRID_AJAX.test(r.url()) && r.ok()),
        action(),
    ]);
}

const toNumber = (s: string) => parseFloat(s.replace(/[^0-9.-]+/g, ''));


const pageTitle = (page: Page) =>
    page.locator('.content-header').getByRole('heading', { level: 3 }).first();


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


    // const popupCloseBtn = page.locator('#message-popup-window .message-popup-close');
    // try {
    //     await popupCloseBtn.waitFor({ state: 'visible', timeout: 3000 });
    //     await popupCloseBtn.click();
    // } catch (error) {
    // }
}
// =====================================================================
// 2. VÀO TRANG "MANAGE PRODUCTS"
// Đi bằng menu Catalog > Products để URL luôn có secret key hợp lệ.
// =====================================================================
export async function goToProductGrid(page: Page): Promise<void> {
    try {
        await page.locator('#nav-admin-catalog').hover();
        await page.locator('#nav-admin-catalog-products').click({ timeout: 10000 });
    } catch {
        console.log('Không bấm được menu Catalog > Products, dùng URL dự phòng...');
        await page.goto(`${ADMIN_URL}/catalog_product/`);
    }

    await expect(pageTitle(page)).toContainText('Manage Products', { timeout: 30000 });
    await expect(page.locator('#productGrid_table')).toBeVisible();
}

export interface NewProductOptions {
    attributeSet?: string;
    productType?: string;
}

export async function openNewProductForm(page: Page, options: NewProductOptions = {}): Promise<void> {

    await goToProductGrid(page);

    await page.getByRole('button', { name: 'Add', exact: true }).click();

    const continueBtn = page.getByRole('button', { name: 'Continue', exact: true });
    await expect(continueBtn, 'Không thấy màn hình chọn Attribute Set/Product Type').toBeVisible({ timeout: 30000 });
    await expect(pageTitle(page)).toContainText('New Product');

    if (options.attributeSet) {
        await page.getByLabel('Attribute Set').selectOption({ label: options.attributeSet });
    }
    if (options.productType) {
        await page.getByLabel('Product Type').selectOption({ label: options.productType });
    }

    await continueBtn.click();

    const setName = options.attributeSet ?? 'Default';
    await expect(
        pageTitle(page),
        `Không vào được form "New Product (${setName})"`
    ).toContainText(`New Product (${setName})`, { timeout: 30000 });

    await expect(page.locator('#loading-mask')).toBeHidden({ timeout: 30000 });
    await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
}


const getField = (page: Page, label: string): Locator =>
    page.getByLabel(new RegExp(`^${label}\\s*\\*$|^${label}$`));

async function fillRequiredProductFields(
    page: Page,
    options: { name: string; sku: string; price: string; quantity?: string }
): Promise<void> {
    await page.getByRole('link', { name: 'General', exact: true }).click();
    await getField(page, 'Name').fill(options.name);
    await getField(page, 'Description').fill('Test product description');
    await getField(page, 'Short Description').fill('Test product');
    await getField(page, 'SKU').fill(options.sku);
    await getField(page, 'Weight').fill('1');
    await getField(page, 'Status').selectOption({ label: 'Enabled' });
    await getField(page, 'Visibility').selectOption({ label: 'Catalog + Search' });

    await page.getByRole('link', { name: 'Prices', exact: true }).click();
    await getField(page, 'Price').fill(options.price);
    await getField(page, 'Tax Class').selectOption({ label: 'Taxable Goods' });

    await page.getByRole('link', { name: 'Inventory', exact: true }).click();
    await getField(page, 'Qty').fill(options.quantity ?? '10');
    await getField(page, 'Stock Availability').selectOption({ label: 'In Stock' });
}

async function saveProductAndWaitForOutcome(page: Page): Promise<'saved' | 'validation'> {
    const validationMessage = page.locator(
        '.error-msg:visible, .messages .error-msg:visible, .validation-advice:visible'
    ).first();

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const outcome = await Promise.race([
        page.waitForURL(/catalog_product\/index/, { timeout: 15000 })
            .then(() => 'saved' as const)
            .catch(() => null),
        validationMessage.waitFor({ state: 'visible', timeout: 15000 })
            .then(() => 'validation' as const)
            .catch(() => null),
    ]);

    if (!outcome) {
        throw new Error('Save did not result in a grid redirect or a visible validation message.');
    }

    return outcome;
}

async function saveQuantityProductAndWait(page: Page): Promise<'saved' | 'validation'> {
    const quantityError = page.locator('#messages .error-msg span')
        .filter({ hasText: /Quantity must be between/i });

    await page.getByRole('button', { name: 'Save', exact: true }).click();

    const outcome = await Promise.race([
        page.waitForURL(/catalog_product\/index/, { timeout: 15000 })
            .then(() => 'saved' as const)
            .catch(() => null),
        quantityError.waitFor({ state: 'visible', timeout: 15000 })
            .then(() => 'validation' as const)
            .catch(() => null),
    ]);

    if (!outcome) {
        const visibleMessages = await page.locator(
            '.error-msg:visible, .messages .error-msg:visible, .validation-advice:visible'
        ).allTextContents();
        throw new Error(
            `Saving Quantity did not redirect to the product grid or show a Quantity validation. ` +
            `Visible messages: ${visibleMessages.join(' | ') || 'none'}`
        );
    }

    return outcome;
}

function isRedColor(color: string): boolean {
    const match = color.match(
        /rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)/
    );

    if (!match) return false;

    const [, r, g, b] = match.map(Number);

    return r >= 150 && g <= 100 && b <= 100;
}

async function clickEditOnRow(rowLocator: Locator): Promise<void> {
    const editLink = rowLocator.locator('td.last a', { hasText: 'Edit' });
    await expect(editLink).toBeVisible();
    await editLink.click();
}

test.describe('Product Management - List Products', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await goToProductGrid(page);
    });

    // =================================================================
    // GROUP 1: ACCESS & VIEW
    // =================================================================
    test.describe('1. Access & View', () => {
        // PROD_MGT_Access_01
        test('PROD_MGT_Access_01: Truy cập trang Quản lý sản phẩm với quyền Admin', async ({ page }) => {

            await expect(page.getByRole('heading', { level: 3 })).toContainText('Manage Products');
            await expect(dataTable(page)).toBeVisible();
        });

        // PROD_MGT_View_01
        test('PROD_MGT_View_01: Kiểm tra giao diện trang Danh sách sản phẩm', async ({ page }) => {
            // Nút thêm sản phẩm có title/text là "Add" (không phải "Add Product")
            await expect(page.getByRole('button', { name: 'Add', exact: true })).toBeVisible();

            const expectedColumns = ['ID', 'Name', 'Type', 'Attrib. Set Name', 'SKU', 'Price', 'Qty', 'Visibility', 'Status', 'Websites', 'Action'];
            const headings = dataTable(page).locator('tr.headings');

            for (const col of expectedColumns) {
                await expect(
                    headings.getByRole('columnheader', { name: col, exact: true }),
                    `Thiếu cột "${col}"`
                ).toBeVisible();
            }

            await expect(grid(page).getByRole('combobox', { name: 'Items per page' })).toBeVisible();
            await expect(grid(page).getByRole('button', { name: 'Reset Filter' })).toBeVisible();
            await expect(searchButton(page)).toBeVisible();
        });
    });

    // =================================================================
    // GROUP 2: SEARCH
    // =================================================================
    test.describe('2. Search', () => {
        // PROD_MGT_Search_01
        test('PROD_MGT_Search_01: Tìm kiếm sản phẩm theo từ khóa chứa một phần Tên (Partial search)', async ({ page }) => {
            await filterField(page, 'name').fill(DATA.partialName);
            await reloadGrid(page, () => searchButton(page).click());

            await expect(dataRows(page).first()).toBeVisible();
            const names = await columnTexts(page, 'name');
            expect(names.length).toBeGreaterThan(0);
            for (const n of names) {
                expect(n.toLowerCase()).toContain(DATA.partialName.toLowerCase());
            }
        });

        // PROD_MGT_Search_02
        test('PROD_MGT_Search_02: Tìm kiếm với từ khóa không tồn tại', async ({ page }) => {
            await filterField(page, 'name').fill(DATA.missingName);
            await reloadGrid(page, () => searchButton(page).click());

            await expect(dataRows(page)).toHaveCount(0);
            await expect(
                grid(page).getByText(/no records found|we couldn't find any records/i)
            ).toBeVisible();
        });

        // PROD_MGT_Search_03
        test('PROD_MGT_Search_03: Tìm kiếm sản phẩm theo mã SKU', async ({ page }) => {
            await filterField(page, 'sku').fill(DATA.sku);
            await reloadGrid(page, () => searchButton(page).click());

            await expect(dataRows(page).first()).toBeVisible();
            const skus = await columnTexts(page, 'sku');
            for (const s of skus) {
                expect(s.toLowerCase()).toContain(DATA.sku.toLowerCase());
            }
        });
    });

    // =================================================================
    // GROUP 3: FILTER
    // =================================================================
    test.describe('3. Filter', () => {
        // PROD_MGT_Filter_01
        test('PROD_MGT_Filter_01: Lọc sản phẩm theo Website', async ({ page }) => {
            await filterField(page, 'websites').selectOption({ label: DATA.website });
            await reloadGrid(page, () => searchButton(page).click());

            await expect(dataRows(page).first()).toBeVisible();
            // Ô Websites dạng "Maho Store, Aurelie" -> chỉ cần chứa tên website
            const websites = await columnTexts(page, 'websites');
            expect(websites.length).toBeGreaterThan(0);
            for (const w of websites) {
                expect(w).toContain(DATA.website);
            }
        });

        // PROD_MGT_Filter_02
        test('PROD_MGT_Filter_02: Lọc sản phẩm theo khoảng giá (Price From - To)', async ({ page }) => {
            await filterField(page, 'price_from').fill(DATA.priceFrom);
            await filterField(page, 'price_to').fill(DATA.priceTo);
            await reloadGrid(page, () => searchButton(page).click());

            await expect(dataRows(page).first()).toBeVisible();
            // Kiểm tra TẤT CẢ dòng, giá dạng "$2,400.00"
            const prices = (await columnTexts(page, 'price')).map(toNumber).filter(n => !isNaN(n));
            expect(prices.length).toBeGreaterThan(0);
            for (const p of prices) {
                expect(p).toBeGreaterThanOrEqual(Number(DATA.priceFrom));
                expect(p).toBeLessThanOrEqual(Number(DATA.priceTo));
            }
        });
    });

    // =================================================================
    // GROUP 4: SORT & PAGINATION
    // =================================================================
    test.describe('4. Sort & Pagination', () => {
        // PROD_MGT_Sort_01
        test('PROD_MGT_Sort_01: Sắp xếp dữ liệu (Sorting) trên các cột (Price)', async ({ page }) => {
            const link = sortLink(page, 'price');


            let current = ((await link.getAttribute('class')) ?? '').includes('sort-arrow-asc') ? 'asc' : 'desc';

            for (let i = 0; i < 2; i++) {
                const expected = current === 'asc' ? 'desc' : 'asc';

                await reloadGrid(page, () => link.click());
                await expect(link).toHaveClass(new RegExp(`sort-arrow-${expected}`));

                const prices = (await columnTexts(page, 'price')).map(toNumber).filter(n => !isNaN(n));
                const sorted = [...prices].sort((a, b) => (expected === 'asc' ? a - b : b - a));
                expect(prices).toEqual(sorted);

                current = expected;
            }
        });

        // PROD_MGT_Paginate_01
        test('PROD_MGT_Paginate_01: Kiểm tra phân trang (Pagination)', async ({ page }) => {
            const pageInput = grid(page).locator('input.page'); // <input name="page">
            const next = grid(page).getByRole('link', { name: 'Go to Next page' });
            const prev = grid(page).getByRole('link', { name: 'Go to Previous page' });

            test.skip(!(await next.isVisible()), 'Dữ liệu không đủ để phân trang');

            await expect(pageInput).toHaveValue('1');
            const firstIdPage1 = (await columnTexts(page, 'entity_id'))[0];


            await reloadGrid(page, () => next.click());
            await expect(pageInput).toHaveValue('2');
            expect((await columnTexts(page, 'entity_id'))[0]).not.toBe(firstIdPage1);


            await reloadGrid(page, () => prev.click());
            await expect(pageInput).toHaveValue('1');
            expect((await columnTexts(page, 'entity_id'))[0]).toBe(firstIdPage1);
        });
    });

});

test.describe('Product Management - Create Product', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await openNewProductForm(page);
    });


    //PROD_MGT_Create_01
    test('PROD_MGT_Create_01: Bỏ trống các trường bắt buộc', async ({ page }) => {
        // Đảm bảo các trường bắt buộc đang trống
        const nameField = getField(page, 'Name');
        const skuField = getField(page, 'SKU');

        // await nameField.clear();
        // await skuField.clear();

        await nameField.fill('');
        await skuField.fill('');

        await expect(nameField).toHaveValue('');
        await expect(skuField).toHaveValue('');

        // Nhấn Save
        await page.getByRole('button', {
            name: 'Save',
            exact: true
        }).click();

        // Kiểm tra lỗi Name
        const nameError = page.locator('tr')
            .filter({ has: nameField })
            .locator('.validation-advice');

        await expect(nameError).toBeVisible();
        await expect(nameError).toHaveText('This is a required field.');

        const skuError = page.locator('tr')
            .filter({ has: skuField })
            .locator('.validation-advice');

        await expect(skuError).toBeVisible();
        await expect(skuError).toHaveText('This is a required field.');


        await page.getByRole('link', {
            name: 'Prices',
            exact: true
        }).click();

        const priceField = getField(page, 'Price');

        await priceField.clear();
        await expect(priceField).toHaveValue('');

        const priceError = page.locator('tr')
            .filter({ has: priceField })
            .locator('.validation-advice');

        await expect(priceError).toBeVisible();
        await expect(priceError).toHaveText('This is a required field.');
    });

    //PROD_MGT_Create_02
    test('PROD_MGT_Create_02: Giá chứa chữ cái và ký tự đặc biệt', async ({ page }) => {
        await page.getByRole('link', { name: 'Prices', exact: true }).click();

        const priceField = getField(page, 'Price');

        await priceField.fill('abc!@#');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const priceRow = page.locator('tr').filter({
            has: priceField
        });

        const priceError = priceRow.locator('.validation-advice');

        await expect(priceError).toBeVisible();

        await expect(priceError).toContainText(
            /Please enter a number 0 or greater in this field./i
        );

        const color = await priceError.evaluate(
            el => window.getComputedStyle(el).color
        );

        expect(isRedColor(color)).toBe(true);

    });

    //PROD_MGT_Create_03
    test('PROD_MGT_Create_03: Giá là số âm', async ({ page }) => {
        await page.getByRole('link', { name: 'Prices', exact: true }).click();

        const priceField = getField(page, 'Price');

        await priceField.fill('-50000');

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        const priceRow = page.locator('tr').filter({
            has: priceField
        });

        const priceError = priceRow.locator('.validation-advice');

        await expect(priceError).toBeVisible();

        await expect(priceError).toContainText(
            /Please enter a number 0 or greater in this field./i
        );

        const color = await priceError.evaluate(
            el => window.getComputedStyle(el).color
        );

        expect(isRedColor(color)).toBe(true);
    });

    //PROD_MGT_Create_04
    test('PROD_MGT_Create_04: Thêm sản phẩm với Giá bằng 0', async ({ page }) => {
        const uniqueSKU = `SP-0-${Date.now()}`;

        // General
        await page.getByRole('link', { name: 'General', exact: true }).click();

        await getField(page, 'Name').fill('Zero Price Product');
        await getField(page, 'Description').fill('Product description');
        await getField(page, 'Short Description').fill('Short product description');
        await getField(page, 'SKU').fill(uniqueSKU);
        await getField(page, 'Weight').fill('1');

        await getField(page, 'Status').selectOption({ label: 'Enabled' });

        await getField(page, 'Visibility').selectOption({
            label: 'Catalog + Search'
        });

        await page.getByRole('link', { name: 'Prices', exact: true }).click();

        await getField(page, 'Price').fill('0');

        await getField(page, 'Tax Class').selectOption({
            label: 'Taxable Goods'
        });


        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await page.waitForURL(/catalog_product\/index/);

        await expect(
            page.getByText(/The product has been saved/i)
        ).toBeVisible({ timeout: 15000 });
    });

    //PROD_MGT_Create_05
    test('PROD_MGT_Create_05: Thêm sản phẩm mới với dữ liệu hợp lệ', async ({ page }) => {
        const uniqueSKU = `TS-${Date.now()}`;
        const productName = `T-Shirt ${Date.now()}`;

        await fillRequiredProductFields(page, {
            name: productName,
            sku: uniqueSKU,
            price: '20',
            quantity: '5',
        });

        await page.getByRole('button', { name: 'Save', exact: true }).click();
        await page.waitForURL(/catalog_product\/index/, { timeout: 15000 });
        await expect(page.getByText(/The product has been saved/i)).toBeVisible({ timeout: 15000 });

        await filterField(page, 'sku').fill(uniqueSKU);
        await reloadGrid(page, () => searchButton(page).click());
        await expect(dataRows(page).filter({ hasText: uniqueSKU })).toHaveCount(1);
        await expect(dataRows(page).filter({ hasText: productName })).toHaveCount(1);
    });

    //PROD_MGT_Create_06
    test('PROD_MGT_Create_06: Thêm mới sản phẩm hợp lệ', async ({ page }) => {
        const uniqueSKU = `SM-${Date.now()}`;

        await page.getByRole('link', { name: 'General', exact: true }).click();
        await page.getByLabel('Name' ).fill('Cotton Shirt');
        await page.getByLabel(/^Description/).fill('A comfortable cotton shirt');
        await page.getByLabel(/^Short Description/).fill('Comfortable cotton shirt');
        await page.getByLabel('SKU' ).fill(uniqueSKU);
        await page.getByLabel('Weight' ).fill('0.5');
        await page.getByLabel(/^Status/).selectOption({ label: 'Enabled' });

        await page.getByRole('link', { name: 'Prices', exact: true }).click();
        await page.getByLabel(/^Price/ ).fill('200000');
        await page.getByLabel('Tax Class').selectOption({ label: 'Taxable Goods' });

        await page.getByRole('link', { name: 'Inventory', exact: true }).click();
        await getField(page, 'Qty').fill('50');
        await page.getByLabel('Stock Availability').selectOption({ label: 'In Stock' });

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await page.waitForURL(/catalog_product\/index/);
        await expect(page.getByText(/The product has been saved/i)).toBeVisible({ timeout: 15000 });
    });

    //PROD_MGT_Create_07
    test('PROD_MGT_Create_07: Hủy bỏ thao tác thêm mới (Back)', async ({ page }) => {
        await page.getByRole('link', { name: 'General', exact: true }).click();
        await page.getByLabel('Name' ).fill('Cancelled Jeans');
        await page.getByLabel('SKU' ).fill('CANCELLED-JEANS-01');

        await page.getByRole('button', { name: 'Back', exact: false }).click();

        await page.waitForURL(/catalog_product\/index/, { timeout: 15000 });
        await expect(page.getByRole('heading', { level: 3 }).filter({ hasText: 'Manage Products' })).toBeVisible();
    });

});

test.describe('Product Management - Create Product Boundary Cases', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await openNewProductForm(page);
    });

    test('PROD_MGT_Create_08: Tạo sản phẩm với SKU đã tồn tại', async ({ page }) => {
        await fillRequiredProductFields(page, {
            name: `Duplicate SKU ${Date.now()}`,
            sku: DATA.sku,
            price: '100',
        });

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await page.getByRole('link', { name: 'General', exact: true }).click();
        const skuField = getField(page, 'SKU');
        const skuError = page.locator('tr')
            .filter({ has: skuField })
            .locator('.validation-advice:visible');

        await expect(skuError).toBeVisible({ timeout: 15000 });
        await expect(skuError).toContainText(/unique|already exists/i);
        await expect(page.locator('body')).not.toContainText(/Integrity constraint|SQLSTATE/i);
    });

    test('PROD_MGT_Create_09: Chuẩn hóa SKU có khoảng trắng và Unicode', async ({ page }) => {
        const suffix = Date.now();
        const cases = [
            { sku: `  SKU-SPACE-${suffix}  `, expectedSku: `SKU-SPACE-${suffix}` },
            { sku: `SKU-CAFE-测试-${suffix}`, expectedSku: `SKU-CAFE-测试-${suffix}` },
        ];

        for (const [index, item] of cases.entries()) {
            const productName = `SKU Boundary ${Date.now()} ${index}`;
            await fillRequiredProductFields(page, {
                name: productName,
                sku: item.sku,
                price: '100',
            });
            const outcome = await saveProductAndWaitForOutcome(page);

            if (outcome === 'saved') {
                await expect(page.getByText(/The product has been saved/i)).toBeVisible({ timeout: 15000 });
                await filterField(page, 'name').fill(productName);
                await reloadGrid(page, () => searchButton(page).click());

                const row = dataRows(page).filter({ hasText: productName }).first();
                await expect(row).toBeVisible();
                const skuIndex = await columnIndex(page, 'sku');
                const actualSku = await row.evaluate((element, index) =>
                    (element.querySelectorAll('td')[index]?.textContent ?? '').trim(), skuIndex);
                expect(actualSku).toBe(item.expectedSku);
            } else {
                await page.locator('#loading-mask').waitFor({ state: 'hidden' }).catch(() => {});
                await page.getByRole('link', { name: 'General', exact: true }).click();
                const skuField = getField(page, 'SKU');
                const skuError = page.locator('tr')
                    .filter({ has: skuField })
                    .locator('.validation-advice:visible');
                await expect(skuError).toBeVisible({ timeout: 10000 });
            }

            await expect(page.locator('body')).not.toContainText(/Integrity constraint|SQLSTATE/i);
            if (index < cases.length - 1) await openNewProductForm(page);
        }
    });

    test('PROD_MGT_Create_10: Quantity âm, thập phân và giá trị quá lớn', async ({ page }) => {
        for (const [index, quantity] of ['-1', '1.5', '999999999999999'].entries()) {
            await fillRequiredProductFields(page, {
                name: `Quantity Boundary ${Date.now()} ${index}`,
                sku: `QTY-${Date.now()}-${index}`,
                price: '100',
                quantity,
            });
            const outcome = await saveQuantityProductAndWait(page);

            if (quantity === '999999999999999') {
                expect(outcome, 'Quantity above the supported range must be rejected').toBe('validation');
                await expect(
                    page.locator('#messages .error-msg span')
                        .filter({ hasText: /Quantity must be between/i })
                ).toContainText(/Quantity must be between -99999999\.9999 and 99999999\.9999/i);
            } else {
                expect(outcome, `Quantity ${quantity} is within the range shown by the application`).toBe('saved');
                await expect(page.getByText(/The product has been saved/i)).toBeVisible({ timeout: 15000 });
            }

            await expect(page.locator('body')).not.toContainText(/overflow|SQLSTATE/i);
            if (index < 2) await openNewProductForm(page);
        }
    });
    test('PROD_MGT_Create_11: Price thập phân và giá trị quá lớn', async ({ page }) => {
        for (const [index, price] of ['0.001', '12.345', '999999999999999'].entries()) {
            await fillRequiredProductFields(page, {
                name: `Price Boundary ${Date.now()} ${index}`,
                sku: `PRICE-${Date.now()}-${index}`,
                price,
            });
            await page.getByRole('button', { name: 'Save', exact: true }).click();

            const feedback = page.locator(
                '.error-msg:visible, .messages .error-msg:visible, .validation-advice:visible, .success-msg:visible'
            ).first();
            await expect(feedback).toBeVisible({ timeout: 15000 });
            await expect(page.locator('body')).not.toContainText(/overflow|SQLSTATE|e\+/i);

            if (await page.locator('.success-msg').isVisible().catch(() => false)) {
                await openNewProductForm(page);
            }
        }
    });

});

test.describe('Product Management - List Products (Filter and Reset)', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
    });

    test('PROD_MGT_Filter_03: Kết hợp filter, sort, pagination và reset', async ({ page }) => {
        await goToProductGrid(page);

        await filterField(page, 'name').fill(DATA.partialName);
        await reloadGrid(page, () => searchButton(page).click());

        await sortLink(page, 'price').click();
        await page.waitForLoadState('domcontentloaded');

        const pageSize = grid(page).getByRole('combobox', { name: 'Items per page' });
        if (await pageSize.isVisible()) {
            await pageSize.selectOption({ label: '50' });
            await page.waitForLoadState('domcontentloaded');
        }

        await grid(page).getByRole('button', { name: 'Reset Filter' }).click();
        await page.waitForLoadState('domcontentloaded');

        await expect(filterField(page, 'name')).toHaveValue('');
        await expect(dataRows(page).first()).toBeVisible();
    });
});


test.describe('Product Management - Update Product', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await goToProductGrid(page);
    });

    // PROD_MGT_Update_01
    test('PROD_MGT_Update_01: Kiểm tra cập nhật thông tin (Edit) sản phẩm', async ({ page }) => {
        await filterField(page, 'sku').fill('S-GIFT-CARD');
        await reloadGrid(page, () => searchButton(page).click());

        const targetRow = dataRows(page).filter({ hasText: 'S-GIFT-CARD' });
        await expect(targetRow, 'Không tìm thấy sản phẩm có SKU S-GIFT-CARD').toHaveCount(1);
        await clickEditOnRow(targetRow);

        const pricesTab = page.locator('a.tab-item-link[title="Prices"]');
        await expect(pricesTab).toBeVisible();
        await pricesTab.click();

        const priceInput = page.locator('#price');
        await expect(priceInput).toBeVisible({ timeout: 5000 });

        const newPrice = DATA.newPrice;
        await priceInput.fill(newPrice);

        await page.getByRole('button', { name: 'Save', exact: true }).click();

        await expect(page.locator('.success-msg')).toContainText(/The product has been saved/i, { timeout: 15000 });
        await page.waitForURL(/catalog_product\/index/, { timeout: 15000 });
        await filterField(page, 'sku').fill('S-GIFT-CARD');
        await reloadGrid(page, () => searchButton(page).click());

        const updatedRow = dataRows(page).filter({ hasText: 'S-GIFT-CARD' });
        await expect(updatedRow).toHaveCount(1);
        const priceColumn = await columnIndex(page, 'price');
        const displayedPrice = await updatedRow.evaluate((row, index) =>
            row.querySelectorAll('td')[index]?.textContent?.trim() ?? '', priceColumn);
        expect(toNumber(displayedPrice)).toBe(Number(newPrice));
    });


    // PROD_MGT_Update_02
    test('PROD_MGT_Update_02: Kiểm tra thay đổi trạng thái sản phẩm SKU S-GIFT-CARD (Disable)', async ({ page }) => {
        await filterField(page, 'sku').fill('S-GIFT-CARD');
        await reloadGrid(page, () => searchButton(page).click());

        const targetRow = dataRows(page).filter({ hasText: 'S-GIFT-CARD' });
        await expect(targetRow, 'Không tìm thấy sản phẩm có SKU S-GIFT-CARD').toHaveCount(1);
        await clickEditOnRow(targetRow);


        await page.getByRole('link', {
            name: 'General',
            exact: true
        }).click();


        const statusSelect = getField(page, 'Status');

        await expect(statusSelect).toBeVisible();

        await statusSelect.selectOption({
            label: 'Disabled'
        });

        await page.getByRole('button', {
            name: 'Save',
            exact: true
        }).click();

        // await page.waitForURL(/catalog_product\/index/);

        const successMsg = page.locator(
            '.messages .success-msg, .message-success'
        );

        await expect(successMsg).toBeVisible();
    });

    test('PROD_MGT_Update_03: Thay đổi Attribute Set cho nhiều sản phẩm qua Mass Action', async ({ page }) => {
        const productRows = page.locator('#productGrid_table tbody tr')
            .filter({ hasNot: page.locator('.empty-text') });
        const checkboxes = productRows.locator('.massaction-checkbox');

        test.skip((await checkboxes.count()) < 3, 'Grid không có đủ ít nhất 3 sản phẩm để test Mass Action');

        const targetIds: string[] = [];
        for (let i = 0; i < 3; i++) {
            const id = await productRows.nth(i).locator('td:nth-child(2)').innerText();
            targetIds.push(id.trim());
            await checkboxes.nth(i).check();
        }

        await page.locator('#productGrid_massaction-select').selectOption('change_attribute_set');

        const targetAttributeName = 'Electronics';
        const attributeSetSelect = page.locator(
            '#productGrid_massaction-form-additional select[name="attribute_set"]'
        );
        await expect(attributeSetSelect).toBeVisible();
        await attributeSetSelect.selectOption('12');

        page.once('dialog', async dialog => {
            await dialog.accept();
        });

        await Promise.all([
            page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
            page.getByRole('button', { name: 'Submit', exact: true }).click(),
        ]);

        const successMsg = page.locator('.success-msg');
        await expect(successMsg).toBeVisible();
        await expect(successMsg).toContainText(/3 product\(s\) were updated/i);

        for (const id of targetIds) {
            const targetRow = page.locator('#productGrid_table tbody tr').filter({
                has: page.locator('td:nth-child(2)', { hasText: new RegExp(`^\\s*${id}\\s*$`) }),
            }).first();
            await expect(targetRow.locator('td:nth-child(5)')).toContainText(targetAttributeName);
        }
    });
});


test.describe('Product Management - Delete Product', () => {

    test.beforeEach(async ({ page }) => {
        await loginToAdmin(page);
        await goToProductGrid(page);
    });


    // PROD_MGT_Delete_01
    test('PROD_MGT_Delete_01: Kiểm tra xóa sản phẩm SKU S-GIFT-CARD', async ({ page }) => {
        await filterField(page, 'sku').fill('S-GIFT-CARD');
        await reloadGrid(page, () => searchButton(page).click());

        const targetRow = dataRows(page).filter({ hasText: 'S-GIFT-CARD' });
        await expect(targetRow, 'Không tìm thấy sản phẩm có SKU S-GIFT-CARD').toHaveCount(1);
        await clickEditOnRow(targetRow);

        let dialogMessage = '';

        page.once('dialog', async dialog => {
            dialogMessage = dialog.message();
            await dialog.accept();
        });

        const deleteBtn = page.getByRole('button', {
            name: 'Delete',
            exact: true
        });

        await expect(deleteBtn).toBeVisible();
        await deleteBtn.click();

        expect(dialogMessage).toMatch(/are you sure/i);

        await page.waitForURL(/catalog_product\/index/);

        const successMsg = page.locator(
            '.messages .success-msg, .message-success'
        );

        await expect(successMsg).toBeVisible();
    });


    // PROD_MGT_Delete_02
    test('PROD_MGT_Delete_02: Kiểm tra hủy xác nhận khi hệ thống cảnh báo xóa', async ({ page }) => {

        const firstRow = dataRows(page).first();

        await expect(
            firstRow,
            'Bảng sản phẩm không có dữ liệu'
        ).toBeVisible();

        await clickEditOnRow(firstRow);


        const editUrl = page.url();

        let dialogTriggered = false;
        let dialogMessage = '';

        page.once('dialog', async dialog => {
            dialogTriggered = true;
            dialogMessage = dialog.message();
            await dialog.dismiss();
        });

        const deleteBtn = page.getByRole('button', {
            name: 'Delete',
            exact: true
        });

        await expect(deleteBtn).toBeVisible();
        await deleteBtn.click();

        expect(dialogTriggered).toBe(true);
        expect(dialogMessage).toMatch(/are you sure/i);

        await expect(page).toHaveURL(editUrl);

        await expect(deleteBtn).toBeVisible();
    });


    // PROD_MGT_Delete_03
    test('PROD_MGT_Delete_03: Kiểm tra xóa nhiều sản phẩm cùng lúc (Mass Action Delete)', async ({ page }) => {

        const rows = dataRows(page);

        const totalRows = await rows.count();

        test.skip(
            totalRows < 3,
            'Cần ít nhất 3 sản phẩm trên grid để thực hiện Mass Delete'
        );

        for (let i = 0; i < 3; i++) {

            const checkbox = rows
                .nth(i)
                .getByRole('checkbox');

            await expect(checkbox).toBeVisible();

            await checkbox.check();

            await expect(checkbox).toBeChecked();
        }

        const massActionSelect = page.locator(
            '#productGrid_massaction-select'
        );

        await expect(massActionSelect).toBeVisible();

        await massActionSelect.selectOption({
            label: 'Delete'
        });

        let dialogMessage = '';

        page.once('dialog', async dialog => {
            dialogMessage = dialog.message();
            await dialog.accept();
        });

        const submitBtn = page.getByRole('button', {
            name: 'Submit',
            exact: true
        });

        await expect(submitBtn).toBeVisible();
        await submitBtn.click();

        expect(dialogMessage).toMatch(/are you sure/i);

        await page.waitForLoadState('domcontentloaded');

        const successMsg = page.locator(
            '.messages .success-msg, .message-success'
        );

        await expect(successMsg).toBeVisible();
    });

});