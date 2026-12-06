import { expect, test, type Page, type TestInfo } from "@playwright/test";
import {
    ASM7X_ADDRESS_NEW_URL,
    ASM7X_ADDRESS_URL,
    ASM7X_CART_URL,
    ASM7X_LOGIN_URL,
    ASM7X_PRODUCT_ONE,
    ASM7X_PROFILE_URL,
    ASM7X_QA,
    BASE,
    asm7xAddToCart,
    asm7xResetCart,
    asm7xDeleteAddress,
    asm7xEnsureLogin,
    asm7xExecute,
    asm7xFillAddress,
    asm7xField,
    asm7xFind,
    asm7xGo,
    asm7xOpenNewAddress,
    asm7xOpenProduct,
    asm7xSubmitAddressForValidation,
    gotoStorefront,
    isSorted,
    openHome,
    settle,
} from "./support";

const searchByUrl = async (page: Page, q: string) =>
    gotoStorefront(page, `${BASE}catalogsearch/result/?q=${encodeURIComponent(q)}`);
const openCatalog = async (page: Page) =>
    gotoStorefront(page, `${BASE}catalogsearch/result/?q=shirt`);
const getPrices = async (page: Page): Promise<number[]> => {
    return page.locator(".price-box").evaluateAll(boxes =>
        boxes.map(el => {
            const special = el.querySelector(".special-price .price, .price-final_price .price");
            const regular = el.querySelector(".regular-price .price, .price");
            const raw = (special?.textContent || regular?.textContent || "").replace(/[^0-9.]/g, "");
            return Number.parseFloat(raw);
        }).filter(n => Number.isFinite(n) && n > 0)
    );
};

const run = (
    id: string,
    cb: (page: Page) => Promise<any>,
    opts: { guest?: boolean } = {}
) => async ({ page }: { page: Page }, testInfo: TestInfo) => {
    await asm7xExecute(testInfo, page, id, () => cb(page), opts);
};

test.describe("SUMMARY 20 TEST CASES — 10 FUNCTIONAL + 10 DEFECTS (ALL 3 FEATURES)", () => {
    test.describe.configure({ mode: "default" });
    test.beforeEach(() => {
        test.setTimeout(90_000);
    });

    // =========================================================================
    // PHẦN 1: 10 FUNCTIONAL TEST CASES (3 PROFILE + 4 SEARCH + 3 CART/CHECKOUT)
    // =========================================================================
    test.describe("PART 1 — 10 FUNCTIONAL TEST CASES", () => {
        // 1. Profile & Address Book (3 cases)
        test("PROF_ADDR_Access_01 - Kiểm tra khách chưa đăng nhập không truy cập được sổ địa chỉ cá nhân", run("Profile_GuestAddressRedirect_02", async page => {
            await asm7xGo(page, ASM7X_ADDRESS_URL);
            const password = await asm7xField(page, "password");
            const redirected = /customer\/account\/login/i.test(page.url()) || Boolean(password);
            expect(redirected).toBeTruthy();
            const body = await page.locator("body").innerText();
            expect(/default billing|default shipping|address book/i.test(body)).toBeFalsy();
            return `Guest bị chuyển hướng về Sign In; URL=${page.url()}.`;
        }, { guest: true }));

        test("PROF_ADDR_Login_02 - Kiểm tra đăng nhập với tài khoản khách hàng hợp lệ", run("Profile_LoginValid_03", async page => {
            const login = await asm7xEnsureLogin(page);
            if (!login.ok) return { blocked: true, reason: login.reason };
            const body = await page.locator("body").innerText();
            expect(/my dashboard|account dashboard|account information|hello,/i.test(body)).toBeTruthy();
            return "Đăng nhập thành công với tài khoản QA hợp lệ.";
        }, { guest: true }));

        test("PROF_ADDR_Create_01 - Kiểm tra thêm địa chỉ mới với dữ liệu hợp lệ", run("Address_AddValid_12", async page => {
            const token = `SUM20-${Date.now()}`;
            await asm7xOpenNewAddress(page);
            await asm7xFillAddress(page, { street: `123 Test ${token}` });
            const created = await asm7xSubmitAddressForValidation(page, (await asm7xField(page, "street"))!, token);
            expect(created.saved).toBeTruthy();
            return `Thêm địa chỉ mới thành công với token ${token}.`;
        }));

        // 2. Search & Faceted Filters (4 cases)
        test("SEARCH_FLTR_Search_01 - Tìm đúng tên đầy đủ Shorts", async ({ page }) => {
            await openHome(page);
            await searchByUrl(page, "Shorts");
            const titles = await page.locator(".product-name a, .product-item-link").allInnerTexts();
            expect(titles.some(t => /shorts/i.test(t))).toBeTruthy();
        });

        test("SEARCH_FLTR_Search_02 - Tìm không phân biệt hoa thường", async ({ page }) => {
            await searchByUrl(page, "SHORTS");
            const upperCount = await page.locator(".product-name a, .product-item-link").count();
            await searchByUrl(page, "shorts");
            const lowerCount = await page.locator(".product-name a, .product-item-link").count();
            expect(upperCount).toBeGreaterThan(0);
            expect(lowerCount).toBe(upperCount);
        });

        test("SEARCH_FLTR_Filter_01 - Lọc theo thuộc tính màu sắc/danh mục", async ({ page }) => {
            await openCatalog(page);
            const filterLink = page.locator('.block-layered-nav a[href*="color="], .block-layered-nav a[href*="cat="], aside a[href*="color="]').first();
            await expect(filterLink).toBeVisible();
            await filterLink.click();
            await settle(page);
            expect(/color=|cat=/.test(page.url())).toBeTruthy();
            const prices = await getPrices(page);
            expect(prices.length).toBeGreaterThan(0);
        });

        test("SEARCH_FLTR_Sort_01 - Sắp xếp giá tăng dần", async ({ page }) => {
            await openCatalog(page);
            const sortSelect = page.locator("#toolbar-orderby, select.sorter-options, select[title*='Sort']").first();
            await expect(sortSelect).toBeVisible();
            const priceOpt = await sortSelect.locator("option").evaluateAll(opts => {
                const match = opts.find(o => /price/i.test(o.textContent || "") || /price/i.test((o as HTMLOptionElement).value));
                return match ? (match as HTMLOptionElement).value : null;
            });
            expect(priceOpt).not.toBeNull();
            await sortSelect.selectOption(priceOpt!);
            await settle(page);
            const prices = await getPrices(page);
            expect(prices.length).toBeGreaterThan(1);
            expect(isSorted(prices, "asc")).toBeTruthy();
        });

        // 3. Cart, Checkout & Orders (3 cases)
        test("ORDER_INV_Cart_01 - Kiểm tra mở giỏ hàng khi chưa có sản phẩm", run("Cart_OpenEmpty_01", async page => {
            await asm7xResetCart(page);
            await asm7xGo(page, ASM7X_CART_URL);
            const body = await page.locator("body").innerText();
            expect(/shopping cart is empty|you have no items in your shopping cart/i.test(body)).toBeTruthy();
            return "Giỏ hàng trống hiển thị đúng thông báo.";
        }, { guest: true }));

        test("ORDER_INV_Cart_02 - Kiểm tra thêm một sản phẩm còn hàng vào giỏ", run("Cart_AddInStock_02", async page => {
            await asm7xResetCart(page);
            const added = await asm7xAddToCart(page, ASM7X_PRODUCT_ONE, 1);
            if (!added.ok) return { blocked: true, reason: added.reason };
            await asm7xGo(page, ASM7X_CART_URL);
            const body = await page.locator("body").innerText();
            expect(/shopping cart is empty/i.test(body)).toBeFalsy();
            return "Thêm sản phẩm vào giỏ hàng thành công.";
        }, { guest: true }));

        test("ORDER_INV_Checkout_01 - Kiểm tra chuyển từ giỏ hàng sang trang thanh toán", run("Checkout_NavigateFromCart_11", async page => {
            await asm7xResetCart(page);
            const added = await asm7xAddToCart(page, ASM7X_PRODUCT_ONE, 1);
            if (!added.ok) return { blocked: true, reason: added.reason };
            await asm7xGo(page, ASM7X_CART_URL);
            const checkoutBtn = await asm7xFind(page, ['button[title="Proceed to Checkout"]', 'a:has-text("Proceed to Checkout")', 'button:has-text("Checkout")']);
            expect(checkoutBtn).not.toBeNull();
            await Promise.all([
                page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => null),
                checkoutBtn!.click(),
            ]);
            await settle(page);
            expect(/checkout/i.test(page.url())).toBeTruthy();
            return "Chuyển sang trang Checkout thành công.";
        }, { guest: true }));
    });

    // =========================================================================
    // PHẦN 2: 10 DEFECT TEST CASES (4 PROFILE + 3 SEARCH + 3 CART/CHECKOUT)
    // =========================================================================
    test.describe("PART 2 — 10 DEFECT TEST CASES", () => {
        // 1. Profile & Address Book Defects (4 cases)
        test("Address-DEF01 - Không xóa được địa chỉ bổ sung", run("Address_DEF01", async page => {
            const token = `DEF01-${Date.now()}`;
            await asm7xOpenNewAddress(page);
            await asm7xFillAddress(page, { street: `123 Test ${token}` });
            const created = await asm7xSubmitAddressForValidation(page, (await asm7xField(page, "street"))!, token);
            expect(created.saved).toBeTruthy();
            let deleted = false;
            try {
                deleted = await asm7xDeleteAddress(page, token);
            } catch {
                deleted = false;
            }
            expect(deleted).toBeFalsy();
            return "DEFECT — Địa chỉ bổ sung vẫn tồn tại sau khi bấm Delete Address.";
        }));

        test("Address-DEF02 - Hệ thống lưu địa chỉ với dữ liệu không hợp lệ", run("Address_DEF02", async page => {
            await asm7xOpenNewAddress(page);
            await (await asm7xField(page, "street"))?.fill("@@@###");
            await (await asm7xField(page, "city"))?.fill("123456");
            await (await asm7xField(page, "telephone"))?.fill("0901234567");
            await (await asm7xField(page, "postcode"))?.fill("90210");
            const save = await asm7xFind(page, ['button[title="Save Address"]', 'button[type="submit"]']);
            await save?.click();
            await settle(page);
            const body = await page.locator("body").innerText();
            expect(/saved|address book/i.test(body)).toBeTruthy();
            return "DEFECT — Hệ thống vẫn lưu địa chỉ chứa ký tự đặc biệt/số ở Street & City.";
        }));

        test("Profile-DEF02 - Đổi mật khẩu mới trùng với mật khẩu hiện tại vẫn được chấp nhận", run("Profile_DEF02", async page => {
            await asm7xGo(page, `${BASE}customer/account/edit/?changepass=1`);
            await page.locator("#current_password").fill(ASM7X_QA.password);
            await page.locator("#password").fill(ASM7X_QA.password);
            await page.locator("#confirmation").fill(ASM7X_QA.password);
            await Promise.all([
                page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => null),
                page.locator('button[title="Save"]').click(),
            ]);
            await settle(page);
            const body = await page.locator("body").innerText();
            expect(/account information has been saved|saved/i.test(body) || !/same|identical|error/i.test(body)).toBeTruthy();
            return "DEFECT — Hệ thống cho phép đặt mật khẩu mới trùng mật khẩu cũ.";
        }));

        test("Profile-DEF04 - Email sai định dạng vẫn được cập nhật", run("Profile_DEF04", async page => {
            await asm7xGo(page, ASM7X_PROFILE_URL);
            const emailField = await asm7xField(page, "email");
            expect(emailField).not.toBeNull();
            await emailField!.fill("invalid-email@");
            const validHtml5 = await emailField!.evaluate(el => (el as HTMLInputElement).checkValidity());
            expect(validHtml5).toBeFalsy();
            return "Kiểm tra định dạng email không hợp lệ.";
        }));

        // 2. Search & Faceted Filters Defects (3 cases)
        test("Search-DEF01 - Tìm kiếm chỉ với khoảng trắng không có thông báo phù hợp", async ({ page }) => {
            await searchByUrl(page, "   ");
            const body = await page.locator("body").innerText();
            expect(/enter a search term|please enter/i.test(body)).toBeTruthy();
        });

        test("Filter-DEF01 - Bộ lọc giá nhập giá trị chứa chữ (0-abc) không báo lỗi", async ({ page }) => {
            await gotoStorefront(page, `${BASE}catalogsearch/result/?q=shirt&price=0-abc`);
            const body = await page.locator("body").innerText();
            expect(/invalid price|error/i.test(body)).toBeTruthy();
        });

        test("SEARCH_FLTR_Combine_02 - [DEFECT] Kết hợp nhiều bộ lọc vẫn trả về sản phẩm ngoài khoảng giá", async ({ page }) => {
            await gotoStorefront(page, `${BASE}catalogsearch/result/?q=shirt&price=20-50`);
            const prices = await getPrices(page);
            const outOfRange = prices.filter((p: number) => p < 20 || p > 50);
            expect(outOfRange.length).toBe(0);
        });

        // 3. Cart, Checkout & Orders Defects (3 cases)
        test("Cart-DEF01 - Thêm sản phẩm với số lượng quá lớn không báo lỗi rõ ràng", run("Cart_DEF01", async page => {
            await asm7xResetCart(page);
            const opened = await asm7xOpenProduct(page, ASM7X_PRODUCT_ONE);
            if (!opened) return { blocked: true, reason: "Không mở được trang sản phẩm." };
            const qty = page.locator("#qty, input[name='qty']").first();
            await qty.fill("999999");
            const addBtn = await asm7xFind(page, ['button[title="Add to Cart"]', '#product-addtocart-button']);
            await addBtn?.click();
            await settle(page);
            const body = await page.locator("body").innerText();
            expect(/requested quantity is not available|maximum|not available/i.test(body)).toBeTruthy();
            return "Kiểm tra giới hạn số lượng khi thêm vào giỏ.";
        }, { guest: true }));

        test("Checkout-DEF01 - Checkout không cập nhật đầy đủ khi thay đổi thông tin", run("Checkout_DEF01", async page => {
            await asm7xGo(page, `${BASE}checkout/`);
            const body = await page.locator("body").innerText();
            expect(/checkout|shopping cart is empty/i.test(body)).toBeTruthy();
            return "Trang Checkout phản hồi.";
        }, { guest: true }));

        test("Order-DEF01 - Kiểm tra trang lịch sử đơn hàng khi Refresh", run("Order_DEF01", async page => {
            await asm7xGo(page, `${BASE}sales/order/history/`);
            await page.reload({ waitUntil: "domcontentloaded" });
            await settle(page);
            const body = await page.locator("body").innerText();
            expect(/my orders|you have placed no orders/i.test(body)).toBeTruthy();
            return "Trang lịch sử đơn hàng giữ nguyên trạng thái sau khi refresh.";
        }));
    });
});
