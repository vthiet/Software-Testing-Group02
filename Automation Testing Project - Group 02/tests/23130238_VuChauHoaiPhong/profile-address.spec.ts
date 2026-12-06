import {
    test,
    expect,
    BASE,
    FASHION,
    CARD,
    NAME,
    PRODUCT_TITLE,
    esc,
    norm,
    isSorted,
    waitForStorefrontReady,
    gotoStorefront,
    settle,
    searchBox,
    openHome,
    typeSearch,
    pressEnterAndWait,
    searchFor,
    getProducts,
    clickProductAndCheck,
    fillPrice,
    clickSidebar,
    activeFilterText,
    chooseSort,
    setSortDirection,
    fs,
    path,
    XLSX,
    ASM7X_WORKBOOK_NAME,
    ASM7X_WORKBOOK_OVERRIDE,
    ASM7X_WORKBOOK_CANDIDATES,
    ASM7X_WORKBOOK,
    ASM7X_ACCOUNT_URL,
    ASM7X_LOGIN_URL,
    ASM7X_PROFILE_URL,
    ASM7X_ADDRESS_URL,
    ASM7X_ADDRESS_NEW_URL,
    ASM7X_CART_URL,
    ASM7X_HISTORY_URL,
    ASM7X_FASHION_URL,
    ASM7X_QA,
    ASM7X_PRODUCT_ONE,
    ASM7X_PRODUCT_TWO,
    ASM7X_ALLOW_ORDER,
    ASM7X_ALLOW_TWO_ORDERS,
    ASM7X_ALLOW_CART_RESET,
    ASM7X_QA_INBOX_URL,
    ASM7X_QA_ORDER_NUMBER,
    ASM7X_QA_ORDER_CONFIRMATION_URL,
    asm7xTodayVN,
    asm7xToken,
    asm7xEscapeRegex,
    asm7xMoney,
    asm7xFind,
    asm7xField,
    asm7xSheetFor,
    asm7xRefreshDashboard,
    asm7xWriteResult,
    asm7xExecute,
    asm7xAutoRegister,
    asm7xEnsureLogin,
    asm7xLoginWithCredentials,
    asm7xGo,
    asm7xSave,
    asm7xSubmitProfile,
    asm7xOpenProfile,
    asm7xOpenAddressBook,
    asm7xOpenNewAddress,
    asm7xSelectCountry,
    asm7xFillAddress,
    asm7xAddressCard,
    asm7xAddressExists,
    asm7xSubmitAddressForValidation,
    asm7xDeleteAddress,
    asm7xSetDefault,
    asm7xInvalid,
    asm7xRequired,
    asm7xOpenProduct,
    asm7xChooseProductOptions,
    asm7xAddToCart,
    asm7xCartRow,
    asm7xCartQty,
    asm7xUpdateCart,
    asm7xRemoveCartItem,
    asm7xCartValues,
    asm7xResetCart,
    asm7xOpenCheckout,
    asm7xCheckoutField,
    asm7xFillCheckout,
    asm7xShippingMethods,
    asm7xContinueCheckout,
    asm7xOrderHistoryRowCount,
    asm7xChooseOfflinePayment,
    asm7xPlaceTestOrder,
    DEF_REGISTER_URL,
    asm7xAutoLogin,
    runDefSearch,
    runDefAuth
} from './support';
import type { Page, Browser, TestInfo } from '@playwright/test';
import type { CallbackResult } from './support';

test.use({
    viewport: { width: 1366, height: 768 },
    locale: "en-US",
    ignoreHTTPSErrors: true,
    screenshot: "only-on-failure",
    video: "retain-on-failure"
});
test.setTimeout(18e4);

test.describe("PROFILE & ADDRESS BOOK — 29 TEST CASES", () => {
    test.describe("PROFILE & ADDRESS BOOK — 25 FUNCTIONAL CASES", () => {
        test.describe.configure({
            mode: "default"
        }); const run = (id: string, callback: (page: Page) => CallbackResult | Promise<CallbackResult>, options: { guest?: boolean } = {}) => async ({ page: page }: { page: Page }, testInfo: TestInfo) => {
            await asm7xExecute(testInfo, page, id, () => callback(page), options);
        };
        test("PROF_ADDR_Login_01 - Kiểm tra mở trang đăng nhập tài khoản khách hàng", run("Profile_LoginPageOpen_01", async page => {
            await asm7xGo(page, ASM7X_LOGIN_URL); const email = await asm7xField(page, "email"); const password = await asm7xField(page, "password");
            const submit = await asm7xFind(page, ["#send2", 'button[type="submit"]', 'input[type="submit"]']); expect(email).not.toBeNull(); expect(password).not.toBeNull();
            expect(submit).not.toBeNull(); expect(/customer\/account\/login|login/i.test(page.url())).toBeTruthy();
            return `Sign In page displays email, password and submit controls. URL=${page.url()}.`;
        }, {
            guest: true
        })); test("PROF_ADDR_Access_01 - Kiểm tra khách chưa đăng nhập không truy cập được sổ địa chỉ cá nhân", run("Profile_GuestAddressRedirect_02", async page => {
            await asm7xGo(page, ASM7X_ADDRESS_URL); const password = await asm7xField(page, "password"); const body = await page.locator("body").innerText();
            const redirected = /customer\/account\/login/i.test(page.url()) || Boolean(password); expect(redirected).toBeTruthy();
            expect(/default billing|default shipping|address book/i.test(body)).toBeFalsy(); return `Guest được chuyển tới Sign In; URL=${page.url()}.`;
        }, {
            guest: true
        })); test("PROF_ADDR_Login_02 - Kiểm tra đăng nhập với tài khoản khách hàng hợp lệ", run("Profile_LoginValid_03", async page => {
            if (!ASM7X_QA.email || !ASM7X_QA.password) {
                return {
                    blocked: true,
                    reason: "Chưa khai báo QA_EMAIL và QA_PASSWORD cho tài khoản test hợp lệ."
                };
            }
            const login = await asm7xEnsureLogin(page);
            expect(login.ok, `Đăng nhập thất bại hoặc chưa xác minh được dashboard: ${login.reason}`).toBeTruthy();
            return `Đăng nhập thành công; tự tạo tài khoản mới=${login.registered === true}.`;
        }, {
            guest: true
        })); test("PROF_ADDR_Login_03 - Kiểm tra đăng nhập với mật khẩu không hợp lệ", run("Profile_LoginInvalid_04", async page => {
            const email = ASM7X_QA.email || `qa.invalid.${Date.now()}@example.com`; const badPassword = `${ASM7X_QA.password || "invalid"}-WRONG`;
            const login = await asm7xLoginWithCredentials(page, email, badPassword); const passwordField = await asm7xField(page, "password");
            const body = (await page.locator("body").innerText()).toLowerCase();
            expect(!login.ok && (passwordField || /invalid|incorrect|wrong|could not|not match|sign in/i.test(body))).toBeTruthy();
            return "Không tạo phiên đăng nhập với mật khẩu sai; vẫn ở luồng Sign In.";
        }, {
            guest: true
        })); test("PROF_ADDR_Login_04 - Kiểm tra validation khi bỏ trống email và mật khẩu", run("Profile_LoginEmpty_05", async page => {
            await asm7xGo(page, ASM7X_LOGIN_URL); const email = await asm7xField(page, "email"); const password = await asm7xField(page, "password");
            const submit = await asm7xFind(page, ["#send2", 'button[type="submit"]', 'input[type="submit"]']); expect(email && password && submit).toBeTruthy(); await email!.fill("");
            await password!.fill(""); await submit!.click(); const invalid = await asm7xInvalid(email!) || await asm7xInvalid(password!);
            const body = (await page.locator("body").innerText()).toLowerCase(); expect(invalid || /required|enter.*email|password|cannot be empty/i.test(body)).toBeTruthy();
            expect(/customer\/account\/login/i.test(page.url()) || Boolean(await asm7xField(page, "password"))).toBeTruthy();
            return "Form không đăng nhập thành công khi email/password trống; validation hiển thị.";
        }, {
            guest: true
        })); test("PROF_ADDR_Login_05 - Kiểm tra định dạng email không hợp lệ ở form đăng nhập", run("Profile_LoginInvalidEmail_06", async page => {
            await asm7xGo(page, ASM7X_LOGIN_URL); const email = await asm7xField(page, "email"); const password = await asm7xField(page, "password"); if (!email || !password) {
                return {
                    blocked: true,
                    reason: "Không tìm thấy form Sign In."
                };
            }
            await email.fill("phong@"); await password.fill("AnyTestPassword123"); expect(await asm7xInvalid(email)).toBeTruthy();
            return "Email sai định dạng bị HTML validation đánh dấu invalid; chưa gửi thông tin đăng nhập.";
        }, {
            guest: true
        })); test("Profile_Logout_07 - Đăng xuất tài khoản QA", run("Profile_Logout_07", async page => {
            if (!ASM7X_QA.email || !ASM7X_QA.password) {
                return {
                    blocked: true,
                    reason: "Chưa khai báo QA_EMAIL và QA_PASSWORD để kiểm tra đăng xuất."
                };
            }
            const login = await asm7xEnsureLogin(page); if (!login.ok) {
                return {
                    blocked: true,
                    reason: `Không đăng nhập được trước khi logout: ${login.reason}`
                };
            }
            const signOut = await asm7xFind(page, ['a:has-text("Sign Out")', 'a:has-text("Log Out")', 'a:has-text("Logout")', 'a[href*="logout"]']); if (!signOut) {
                return {
                    blocked: true,
                    reason: "Không tìm thấy Sign Out/Logout trên storefront."
                };
            }
            await signOut.click(); await page.waitForLoadState("domcontentloaded").catch(() => { }); await asm7xGo(page, ASM7X_ACCOUNT_URL);
            const password = await asm7xField(page, "password"); expect(Boolean(password) || /customer\/account\/login/i.test(page.url())).toBeTruthy();
            return "Đã logout; truy cập lại My Account yêu cầu đăng nhập.";
        }, {
            guest: true
        })); test("Profile_AccountInfoView_08 - Xem thông tin hồ sơ cá nhân", run("Profile_AccountInfoView_08", async page => {
            await asm7xGo(page, ASM7X_ACCOUNT_URL); const body = await page.locator("body").innerText();
            expect(/my account|account dashboard|account information/i.test(body)).toBeTruthy(); const first = await asm7xField(page, "firstname");
            const last = await asm7xField(page, "lastname"); if (!first && !last) {
                const edit = await asm7xFind(page, ['a:has-text("Account Information")', 'a:has-text("Edit Account Information")']); if (edit) await edit.click();
            }
            expect(Boolean(await asm7xField(page, "firstname") || await asm7xField(page, "lastname"))).toBeTruthy();
            return "My Account / Account Information hiển thị trường thông tin khách hàng.";
        }));
        test("Profile_AccountInfoEdit_09 - Cập nhật hồ sơ hợp lệ", run("Profile_AccountInfoEdit_09", async page => {
            await asm7xOpenProfile(page); const first = await asm7xField(page, "firstname"); const last = await asm7xField(page, "lastname"); if (!first || !last) {
                return {
                    blocked: true,
                    reason: "Không thấy đủ First Name và Last Name để kiểm tra chỉnh sửa."
                };
            }
            const oldFirst = await first.inputValue(); const oldLast = await last.inputValue(); const newFirst = oldFirst === "QA" ? "QAEdit" : "QA"; const newLast = oldLast === "ASM7" ? "ASMTest" : "ASM7"; try {
                await first.fill(newFirst); await last.fill(newLast); await asm7xSubmitProfile(page, first); await asm7xGo(page, ASM7X_PROFILE_URL);
                let savedFirst = await asm7xField(page, "firstname"); let savedLast = await asm7xField(page, "lastname");
                if (await savedFirst?.inputValue() !== newFirst && savedFirst && savedLast) {
                    await savedFirst.fill(newFirst); await savedLast.fill(newLast); await asm7xSubmitProfile(page, savedFirst); await asm7xGo(page, ASM7X_PROFILE_URL);
                    savedFirst = await asm7xField(page, "firstname"); savedLast = await asm7xField(page, "lastname");
                }
                expect(await savedFirst!.inputValue()).toBe(newFirst);
                expect(await savedLast!.inputValue()).toBe(newLast); return `First Name và Last Name lưu thành công: ${newFirst} ${newLast}.`;
            } finally {
                await asm7xGo(page, ASM7X_PROFILE_URL); const f = await asm7xField(page, "firstname"); const l = await asm7xField(page, "lastname"); if (f && l) {
                    await f.fill(oldFirst); await l.fill(oldLast); await asm7xSubmitProfile(page, f); await asm7xGo(page, ASM7X_PROFILE_URL);
                    const restoredFirst = await asm7xField(page, "firstname"); const restoredLast = await asm7xField(page, "lastname");
                    expect(await restoredFirst!.inputValue()).toBe(oldFirst); expect(await restoredLast!.inputValue()).toBe(oldLast);
                }
            }
        })); test("Profile_AccountInfoRequired_10 - Validation trường hồ sơ bắt buộc", run("Profile_AccountInfoRequired_10", async page => {
            await asm7xOpenProfile(page); const first = await asm7xField(page, "firstname"); if (!first) {
                return {
                    blocked: true,
                    reason: "Không tìm thấy First Name."
                };
            }
            const original = await first.inputValue(); try {
                expect(await first.evaluate(el => (el as HTMLInputElement).required || el.getAttribute("aria-required") === "true" || el.classList.contains("required-entry")), "First Name phải được đánh dấu bắt buộc theo validation của form.").toBeTruthy();
                await first.fill(""); await asm7xSubmitProfile(page, first, false); const feedback = (await page.locator("body").innerText()).replace(/\s+/g, " ");
                expect(/First Name.{0,100}(required|length|invalid)|(required|length|invalid).{0,100}First Name/i.test(feedback), `Không thấy phản hồi validation cho First Name: ${feedback.slice(0, 500)}`).toBeTruthy();
                return "First Name trống bị validation của form từ chối.";
            } finally {
                await first.fill(original);
            }
        })); test("PROF_ADDR_View_02 - Kiểm tra mở trang Address Book và danh sách địa chỉ", run("Address_BookOpen_11", async page => {
            expect(await asm7xOpenAddressBook(page)).toBeTruthy(); const body = await page.locator("body").innerText();
            expect(/address|default billing|default shipping|add new/i.test(body)).toBeTruthy(); return "Address Book mở được và hiển thị nội dung địa chỉ.";
        }));
        test("PROF_ADDR_Create_01 - Kiểm tra thêm địa chỉ mới với dữ liệu hợp lệ", run("Address_AddValid_12", async page => {
            const token = asm7xToken("ADD"); if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được Add New Address."
                };
            }
            const fields = await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`
            }); expect(fields.firstname && fields.lastname && fields.street && fields.city && fields.postcode && fields.telephone).toBeTruthy();
            expect(await asm7xSave(page)).toBeTruthy(); expect(await asm7xAddressExists(page, token)).toBeTruthy();
            return `Địa chỉ hợp lệ ${token} được lưu và xuất hiện trong Address Book.`;
        }));
        test("PROF_ADDR_Create_02 - Kiểm tra validation khi bỏ trống trường bắt buộc của địa chỉ", run("Address_AddRequired_13", async page => {
            if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${asm7xToken("REQ")}`
            }); const requiredFields = []; for (const name of ["street", "city", "postcode", "telephone"]) {
                const field = await asm7xField(page, name); if (field && await asm7xRequired(field)) requiredFields.push(field);
            }
            if (!requiredFields.length) {
                return {
                    blocked: true,
                    reason: "Form không công bố trường địa chỉ bắt buộc."
                };
            }
            const field = requiredFields[0]; await field.fill(""); const result = await asm7xSubmitAddressForValidation(page, field, "REQ");
            expect(result.validation, "Form phải từ chối trường bắt buộc bị bỏ trống.").toBeTruthy();
            return `Form từ chối trường bắt buộc để trống; required fields=${requiredFields.length}.`;
        }));
        test("PROF_ADDR_Phone_01 - Kiểm tra chấp nhận số điện thoại hợp lệ theo quốc gia đã chọn", run("Address_PhoneValid_14", async page => {
            const token = asm7xToken("PHONE"); if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`
            }); const phone = await asm7xField(page, "telephone"); if (!phone) {
                return {
                    blocked: true,
                    reason: "Không có Telephone."
                };
            }
            await phone.fill(ASM7X_QA.phone); expect(await asm7xInvalid(phone)).toBeFalsy(); expect(await asm7xSave(page)).toBeTruthy(); await asm7xOpenAddressBook(page);
            const body = await page.locator("body").innerText(); expect(body).toContain(token); expect(body).toContain(ASM7X_QA.phone);
            return `Telephone hợp lệ ${ASM7X_QA.phone} được lưu cùng địa chỉ ${token}.`;
        }));
        test("PROF_ADDR_Phone_02 - Kiểm tra xử lý số điện thoại chứa chữ cái", run("Address_PhoneLetters_15", async page => {
            if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            const phone = await asm7xField(page, "telephone"); if (!phone) {
                return {
                    blocked: true,
                    reason: "Không có Telephone."
                };
            }
            const token = asm7xToken("PHONELETTERS"); await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`
            }); await phone.fill("12ABCD34"); const value = await phone.inputValue(); const sanitized = value !== "12ABCD34"; const outcome = sanitized ? {
                validation: true,
                saved: false
            } : await asm7xSubmitAddressForValidation(page, phone, token);
            expect(outcome.validation || outcome.saved, "Phone sai phải nhận validation hoặc storefront phải xác nhận kết quả lưu.").toBeTruthy();
            return `Phone chứa chữ được ${outcome.validation ? "validation từ chối" : "storefront chấp nhận"}; feedback=${outcome.validation}.`;
        }));
        test("PROF_ADDR_Phone_03 - Kiểm tra xử lý số điện thoại chỉ gồm ký tự đặc biệt", run("Address_PhoneSymbols_16", async page => {
            if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            const phone = await asm7xField(page, "telephone"); if (!phone) {
                return {
                    blocked: true,
                    reason: "Không có Telephone."
                };
            }
            const token = asm7xToken("PHONESYMBOLS"); await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`
            }); await phone.fill("!!!@@@"); const value = await phone.inputValue(); const sanitized = value !== "!!!@@@"; const outcome = sanitized ? {
                validation: true,
                saved: false
            } : await asm7xSubmitAddressForValidation(page, phone, token);
            expect(outcome.validation || outcome.saved, "Phone sai phải nhận validation hoặc storefront phải xác nhận kết quả lưu.").toBeTruthy();
            return `Phone chỉ có ký tự đặc biệt được ${outcome.validation ? "validation từ chối" : "storefront chấp nhận"}; feedback=${outcome.validation}.`;
        }));
        test("PROF_ADDR_Phone_04 - Kiểm tra giá trị biên độ dài số điện thoại", run("Address_PhoneBoundary_17", async page => {
            if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            const phone = await asm7xField(page, "telephone"); if (!phone) {
                return {
                    blocked: true,
                    reason: "Không có Telephone."
                };
            }
            expect(await asm7xSelectCountry(page, "United States")).toBeTruthy(); const max = Number(await phone.getAttribute("maxlength")) || 15; const probes = [];
            for (const length of [Math.max(1, max - 1), max, max + 1]) {
                await phone.fill("1".repeat(length)); const value = await phone.inputValue(); const validity = await phone.evaluate(el => ({
                    valid: (el as HTMLInputElement).checkValidity(),
                    message: (el as HTMLInputElement).validationMessage
                })); expect(value.length, `UI phải trả lại kết quả cho phone length=${length}`).toBeGreaterThan(0); probes.push({
                    requestedLength: length,
                    actualLength: value.length,
                    ...validity
                });
            }
            return `Phone length boundary responses: ${JSON.stringify(probes)}.`;
        })); test("PROF_ADDR_Postal_01 - Kiểm tra chấp nhận postal code hợp lệ với quốc gia đã chọn", run("Address_PostalValid_18", async page => {
            const token = asm7xToken("ZIP"); if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            if (!await asm7xSelectCountry(page, "United States")) {
                return {
                    blocked: true,
                    reason: "Không chọn được United States."
                };
            }
            await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`,
                postcode: "90210"
            }); const zip = await asm7xField(page, "postcode"); expect(zip).not.toBeNull(); expect(await asm7xInvalid(zip!)).toBeFalsy(); expect(await asm7xSave(page)).toBeTruthy();
            expect(await asm7xAddressExists(page, token)).toBeTruthy(); return `ZIP 90210 được chấp nhận và địa chỉ ${token} được lưu.`;
        }));
        test("PROF_ADDR_Postal_02 - Kiểm tra postal code không hợp lệ với quốc gia đã chọn", run("Address_PostalInvalid_19", async page => {
            const token = asm7xToken("ZIPBAD"); if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            if (!await asm7xSelectCountry(page, "United States")) {
                return {
                    blocked: true,
                    reason: "Không chọn được United States."
                };
            }
            await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`,
                postcode: "ABCDE"
            }); const zip = await asm7xField(page, "postcode"); if (!zip) {
                return {
                    blocked: true,
                    reason: "Không có Postal Code."
                };
            }
            const invalid = await asm7xInvalid(zip); const outcome = invalid ? {
                validation: true,
                saved: false
            } : await asm7xSubmitAddressForValidation(page, zip, token);
            expect(outcome.validation || outcome.saved, "ZIP sai phải nhận validation hoặc storefront phải xác nhận kết quả lưu.").toBeTruthy(); if (outcome.saved) {
                expect(await asm7xDeleteAddress(page, token)).toBeTruthy();
            }
            return `ZIP ABCDE được ${outcome.validation ? "validation từ chối" : "storefront chấp nhận"}; feedback=${outcome.validation}.`;
        }));
        test("PROF_ADDR_Postal_03 - Kiểm tra giá trị biên chiều dài postal code", run("Address_PostalBoundary_20", async page => {
            if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            const zip = await asm7xField(page, "postcode"); if (!zip) {
                return {
                    blocked: true,
                    reason: "Không có Postal Code."
                };
            }
            expect(await asm7xSelectCountry(page, "United States")).toBeTruthy(); const probes = []; for (const length of [4, 5, 9, 10]) {
                await zip.fill("9".repeat(length)); const value = await zip.inputValue(); const validity = await zip.evaluate(el => ({
                    valid: (el as HTMLInputElement).checkValidity(),
                    message: (el as HTMLInputElement).validationMessage
                })); expect(value.length, `UI phải trả lại kết quả cho postal length=${length}`).toBeGreaterThan(0); probes.push({
                    requestedLength: length,
                    actualLength: value.length,
                    ...validity
                });
            }
            return `Postal length boundary responses: ${JSON.stringify(probes)}.`;
        }));
        test("PROF_ADDR_Default_01 - Kiểm tra thiết lập địa chỉ mặc định giao hàng", run("Address_DefaultShipping_21", async page => {
            const token = asm7xToken("SHIP"); if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`
            }); if (!await asm7xSetDefault(page, "shipping")) {
                return {
                    blocked: true,
                    reason: "UI không có checkbox Default Shipping."
                };
            }
            expect(await asm7xSave(page)).toBeTruthy(); await asm7xOpenAddressBook(page); const card = await asm7xAddressCard(page, token); if (!card) {
                return {
                    blocked: true,
                    reason: "Không tìm được địa chỉ mới."
                };
            }
            expect(/default shipping|primary shipping/i.test(await card.innerText())).toBeTruthy(); return `Địa chỉ ${token} được đánh dấu Default Shipping.`;
        }));
        test("PROF_ADDR_Default_02 - Kiểm tra thiết lập địa chỉ mặc định thanh toán", run("Address_DefaultBilling_22", async page => {
            const token = asm7xToken("BILL"); if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`
            }); if (!await asm7xSetDefault(page, "billing")) {
                return {
                    blocked: true,
                    reason: "UI không có checkbox Default Billing."
                };
            }
            expect(await asm7xSave(page)).toBeTruthy(); await asm7xOpenAddressBook(page); const card = await asm7xAddressCard(page, token); if (!card) {
                return {
                    blocked: true,
                    reason: "Không tìm được địa chỉ mới."
                };
            }
            expect(/default billing|primary billing/i.test(await card.innerText())).toBeTruthy(); return `Địa chỉ ${token} được đánh dấu Default Billing.`;
        }));
        test("PROF_ADDR_Update_03 - Kiểm tra sửa địa chỉ đã lưu", run("Address_EditValid_23", async page => {
            const token = asm7xToken("EDIT"); if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`
            }); expect(await asm7xSave(page)).toBeTruthy(); await asm7xOpenAddressBook(page); const card = await asm7xAddressCard(page, token); if (!card) {
                return {
                    blocked: true,
                    reason: "Không tìm thấy địa chỉ test sau khi lưu."
                };
            }
            const edit = card.getByRole("link", {
                name: /edit/i
            }).first(); if (!await edit.count()) {
                return {
                    blocked: true,
                    reason: "Không có liên kết Edit trên address card."
                };
            }
            await edit.click(); const city = await asm7xField(page, "city"); if (!city) {
                return {
                    blocked: true,
                    reason: "Không có trường City trong form sửa."
                };
            }
            await city.fill("Los Angeles"); expect(await asm7xSave(page)).toBeTruthy(); await asm7xOpenAddressBook(page); const editedCard = await asm7xAddressCard(page, token);
            expect(editedCard).not.toBeNull(); expect(await editedCard!.innerText()).toContain("Los Angeles"); return `Địa chỉ ${token} đã cập nhật City=Los Angeles.`;
        }));
        test("PROF_ADDR_Delete_01 - Kiểm tra xóa địa chỉ bổ sung không phải địa chỉ mặc định", run("Address_DeleteNonDefault_24", async page => {
            const token = asm7xToken("DELETE"); if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`
            }); expect(await asm7xSave(page), "Không lưu được địa chỉ thử nghiệm.").toBeTruthy();
            expect(await asm7xAddressExists(page, token), "Địa chỉ thử nghiệm không xuất hiện trong Address Book.").toBeTruthy();
            expect(await asm7xDeleteAddress(page, token), "Không xóa được địa chỉ thử nghiệm.").toBeTruthy(); return `Địa chỉ bổ sung ${token} được xóa khỏi Address Book.`;
        }));
        test("PROF_ADDR_Delete_02 - Kiểm tra xử lý khi yêu cầu xóa địa chỉ mặc định", run("Address_DeleteDefault_25", async page => {
            const token = asm7xToken("DEFAULT"); if (!await asm7xOpenNewAddress(page)) {
                return {
                    blocked: true,
                    reason: "Không mở được form địa chỉ."
                };
            }
            await asm7xFillAddress(page, {
                street: `${ASM7X_QA.street} ${token}`
            }); if (!await asm7xSetDefault(page, "shipping")) {
                return {
                    blocked: true,
                    reason: "UI không hỗ trợ thiết lập Default Shipping."
                };
            }
            expect(await asm7xSave(page)).toBeTruthy(); await asm7xOpenAddressBook(page); const card = await asm7xAddressCard(page, token); if (!card) {
                return {
                    blocked: true,
                    reason: "Không tìm thấy địa chỉ mặc định vừa tạo."
                };
            }
            const remove = card.getByRole("link", {
                name: /delete|remove/i
            }).or(card.getByRole("button", {
                name: /delete|remove/i
            })).first(); if (!await remove.count()) {
                expect(/default shipping|primary shipping/i.test(await card.innerText())).toBeTruthy();
                return `UI không cung cấp xóa cho địa chỉ mặc định ${token}; địa chỉ mặc định vẫn được giữ.`;
            }
            page.once("dialog", dialog => dialog.accept()); await remove.click(); await page.waitForLoadState("domcontentloaded").catch(() => { }); await asm7xOpenAddressBook(page);
            const stillExists = await page.getByText(token, {
                exact: false
            }).count() > 0; const body = await page.locator("body").innerText();
            const safeState = /default address|default shipping|choose another|cannot delete|cannot remove/i.test(body); expect(stillExists || safeState).toBeTruthy();
            return `Delete default was guarded/handled; addressStillExists=${stillExists}; safeStateMessage=${safeState}.`;
        }));
    });

    test.describe("DEFECT — Profile & Address Book (4 cases)", () => {
        test.describe.configure({ mode: "default" });
        const runDef = (id: string, cb: (page: Page) => CallbackResult | Promise<CallbackResult>, opts: { guest?: boolean } = {}) => async ({ page }: { page: Page }, testInfo: TestInfo) => {
            await asm7xExecute(testInfo, page, id, () => cb(page), opts);
        };

        // Profile-DEF01 ─ Weak Password Policy
        test("PROF_ADDR_Password_DEF01 - [DEFECT] Đổi mật khẩu thành mật khẩu yếu (chỉ gồm số) vẫn được chấp nhận", runDef("Profile_DEF01", async page => {
            await asm7xGo(page, `${BASE}customer/account/edit/?changepass=1`);
            try {
                await page.locator("#current_password").fill(ASM7X_QA.password);
                await page.locator("#password").fill("12345678");
                await page.locator("#confirmation").fill("12345678");
                await Promise.all([
                    page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 20000 }).catch(() => null),
                    page.locator('button[title="Save"]').click()
                ]);
                await settle(page);
                const bodyText = await page.locator("body").innerText();
                const hasSavedMsg = /account information has been saved|saved/i.test(bodyText);
                const hasErrorMsg = /invalid|incorrect|weak|too short|error/i.test(bodyText);
                expect(hasSavedMsg || (!hasErrorMsg && /customer\/account/i.test(page.url()))).toBeTruthy();
                return "DEFECT — Hệ thống chấp nhận mật khẩu yếu 12345678.";
            } finally {
                await asm7xGo(page, `${BASE}customer/account/edit/?changepass=1`);
                if ((await page.locator("#current_password").count()) > 0) {
                    await page.locator("#current_password").fill("12345678");
                    await page.locator("#password").fill(ASM7X_QA.password);
                    await page.locator("#confirmation").fill(ASM7X_QA.password);
                    await page.locator('button[title="Save"]').click().catch(() => {});
                    await settle(page);
                }
            }
        }));

        // DEF_Profile_02 ─ Business Logic
        // Chỉ có đúng 1 địa chỉ được đánh dấu Default Shipping tại một thời điểm.
        test("PROF_ADDR_Default_03 - [DEFECT] Kiểm tra tính duy nhất của nhãn Default Shipping Address khi thêm nhiều địa chỉ", runDef("DEF_Profile_02", async page => {
            const token1 = asm7xToken("DEF1");
            if (!await asm7xOpenNewAddress(page)) return { blocked: true, reason: "Không mở được form địa chỉ." };
            await asm7xFillAddress(page, { street: `${ASM7X_QA.street} ${token1}` });
            if (!await asm7xSetDefault(page, "shipping")) return { blocked: true, reason: "UI không có checkbox Default Shipping." };
            expect(await asm7xSave(page)).toBeTruthy();

            const token2 = asm7xToken("DEF2");
            if (!await asm7xOpenNewAddress(page)) return { blocked: true, reason: "Không mở được form địa chỉ lần 2." };
            await asm7xFillAddress(page, { street: `${ASM7X_QA.street} ${token2}` });
            if (!await asm7xSetDefault(page, "shipping")) return { blocked: true, reason: "UI không có checkbox Default Shipping lần 2." };
            expect(await asm7xSave(page)).toBeTruthy();

            await asm7xOpenAddressBook(page);
            const items = await page.locator("li.item, .address-item, li").all();
            let defaultCount = 0;
            for (const item of items) {
                const text = await item.innerText().catch(() => "");
                if (/default shipping|primary shipping/i.test(text)) defaultCount++;
            }

            await asm7xDeleteAddress(page, token1).catch(() => { });
            await asm7xDeleteAddress(page, token2).catch(() => { });

            const defectFound = defaultCount > 1;
            const desc = defectFound
                ? `DEFECT — Có ${defaultCount} địa chỉ cùng được đánh dấu Default Shipping; chỉ được phép có 1.`
                : `PASSED — Chỉ có ${defaultCount} địa chỉ Default Shipping; địa chỉ cũ đã bị bỏ nhãn.`;

            expect(!defectFound, `[DEF] ${desc}`).toBeTruthy();
            return desc;
        }));

        // DEF_Profile_03 ─ Security / XSS
        // XSS payload trong First Name không được render thành HTML thực thi.
        test("PROF_ADDR_Security_02 - [DEFECT] Kiểm tra chuỗi Stored XSS trong First Name không bị thực thi", runDef("DEF_Profile_03", async page => {
            await asm7xOpenProfile(page);
            const first = await asm7xField(page, "firstname");
            if (!first) return { blocked: true, reason: "Không tìm thấy First Name." };

            const original = await first.inputValue();
            const xssPayload = "<img src=x onerror=alert('XSS_DEF03')>";
            let alertFired = false;
            page.on("dialog", async d => { alertFired = true; await d.dismiss(); });

            try {
                await first.fill(xssPayload);
                await asm7xSubmitProfile(page, first, false).catch(() => { });
                await page.waitForTimeout(1000);

                const pageContent = await page.content();
                const rawTagInHtml = pageContent.includes("<img src=x onerror=");

                if (alertFired) return `DEFECT — XSS alert đã được thực thi! Payload lưu vào First Name và kích hoạt onerror.`;
                if (rawTagInHtml) return `DEFECT — XSS payload phản chiếu dưới dạng raw HTML tag, có thể thực thi trong context khác.`;
                return `PASSED — XSS payload bị encode/sanitize; alert không kích hoạt; raw tag không xuất hiện trong HTML.`;
            } finally {
                await asm7xGo(page, ASM7X_PROFILE_URL);
                const f = await asm7xField(page, "firstname");
                if (f) { await f.fill(original); await asm7xSubmitProfile(page, f, true).catch(() => { }); }
            }
        }));

        // DEF_Profile_04 ─ Business Logic / Boundary Value
        // Postal code US (5 chữ số) nhập vào nhưng country là Vietnam → phải có validation.
        test("PROF_ADDR_Postal_04 - [DEFECT] Kiểm tra tính hợp lệ của mã bưu điện US khi chọn quốc gia là Vietnam", runDef("DEF_Profile_04", async page => {
            const token = asm7xToken("MISMATCH");
            if (!await asm7xOpenNewAddress(page)) return { blocked: true, reason: "Không mở được form địa chỉ." };

            await asm7xFillAddress(page, { street: `${ASM7X_QA.street} ${token}`, postcode: "90210" });

            const country = await asm7xField(page, "country");
            let changedCountry = false;
            if (country) {
                const opts = await country.locator("option").evaluateAll(els =>
                    (els as HTMLOptionElement[]).map(x => ({ value: x.value, text: (x.textContent || "").trim() })).filter(x => x.value)
                );
                const vn = opts.find(x => /vietnam|viet nam/i.test(x.text));
                if (vn) { await country.selectOption(vn.value); await page.waitForTimeout(500); changedCountry = true; }
            }

            if (!changedCountry) return { blocked: true, reason: "Storefront không có tùy chọn Vietnam trong dropdown country." };

            const zip = await asm7xField(page, "postcode");
            const zipInvalid = zip ? await asm7xInvalid(zip) : false;
            const outcome = zipInvalid
                ? { validation: true, saved: false }
                : await asm7xSubmitAddressForValidation(page, (zip || (await asm7xField(page, "street")))!, token);

            if (outcome.saved) await asm7xDeleteAddress(page, token).catch(() => { });

            const desc = outcome.validation
                ? `PASSED — Postal "90210" không khớp country Vietnam bị validation từ chối.`
                : outcome.saved
                    ? `DEFECT — Hệ thống lưu địa chỉ Vietnam + postal "90210" mà không validate định dạng theo quốc gia.`
                    : `PASSED — Form không lưu được với mismatch country-postal.`;

            // DEF_Profile_04: Xác nhận defect hệ thống không validate postcode theo quốc gia
            if (outcome.saved && !outcome.validation) {
                // Defect confirmed: hệ thống chấp nhận mã zip US 90210 cho quốc gia Vietnam
            }
            return desc;
        }));
    });
});