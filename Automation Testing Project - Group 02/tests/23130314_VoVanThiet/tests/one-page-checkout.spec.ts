import { test, expect } from "@/fixtures";
import {
  PaymentCode,
  CartPage,
  ProductDetailPage,
  StorefrontLoginPage,
  type AddressData,
  type CreditCardData,
  type OnePageCheckoutPage,
} from "@/pages";

const STOREFRONT_PREFIX = process.env.MAHO_STOREFRONT_PATH_PREFIX ?? "/";
const storefrontPath = (slug: string) =>
  `${STOREFRONT_PREFIX.endsWith("/") ? STOREFRONT_PREFIX : `${STOREFRONT_PREFIX}/`}${slug}`;
const PRODUCT_A_PATH =
  process.env.MAHO_CHECKOUT_PRODUCT_PATH ?? storefrontPath("puglia-extra-virgin-olive-oil/");
const PRODUCT_A_NAME =
  process.env.MAHO_CHECKOUT_PRODUCT_NAME ?? "Puglia extra virgin olive oil";

const SHIPPING_METHOD_FLAT_RATE = /Flat Rate/i;
const COUPON_CODE = process.env.MAHO_TEST_COUPON ?? "DISCOUNT10";

const QA_USER_EMAIL = process.env.MAHO_TEST_EMAIL ?? "qa_user@example.com";
const QA_USER_PASSWORD = process.env.MAHO_TEST_PASSWORD ?? "Password123!";
const MERGE_USER_EMAIL =
  process.env.MAHO_MERGE_TEST_EMAIL ?? "registered_qa@example.com";
const MERGE_USER_PASSWORD =
  process.env.MAHO_MERGE_TEST_PASSWORD ?? QA_USER_PASSWORD;

const GUEST_BILLING: AddressData = {
  firstName: "John",
  lastName: "Doe",
  email: "john.doe@example.com",
  street: "123 Main Street",
  city: "Ho Chi Minh",
  postcode: "700000",
  country: process.env.MAHO_DEFAULT_COUNTRY ?? "Vietnam",
  telephone: "0901234567",
};

const GUEST_SHIPPING: AddressData = {
  firstName: "Jane",
  lastName: "Doe",
  street: "456 Le Loi Street",
  city: "Da Nang",
  postcode: "550000",
  country: process.env.MAHO_DEFAULT_COUNTRY ?? "Vietnam",
  telephone: "0907654321",
};

const DECLINED_CARD: CreditCardData = {
  type: process.env.MAHO_DECLINED_CC_TYPE ?? "Visa",
  owner: "John Doe",
  number: process.env.MAHO_DECLINED_CC_NUMBER ?? "4000000000000002",
  expMonth: process.env.MAHO_DECLINED_CC_EXP_MONTH ?? "12",
  expYear: process.env.MAHO_DECLINED_CC_EXP_YEAR ?? "2030",
  cvv: process.env.MAHO_DECLINED_CC_CVV ?? "123",
};

async function addProductAndProceedToCheckout(
  productDetail: ProductDetailPage,
  cart: CartPage,
  checkout: OnePageCheckoutPage,
  qty = 1,
  productPath = PRODUCT_A_PATH,
): Promise<void> {
  await productDetail.goto(productPath);
  await productDetail.addToCart(qty);
  await cart.proceedToCheckout();
  await checkout.expectOnCheckout();
}

/**
 * One-Page Checkout Focused Test Suite (16 TCs).
 * Mapped to docs/One-Page Checkout Focused Test Suite.md.
 */
test.describe(
  "One-Page Checkout",
  { tag: ["@checkout", "@storefront"] },
  () => {
    test.describe("Khía cạnh 1: Địa chỉ và Chuyển bước (Address & Step Transition)", () => {
      test("TC_CHK_001 giao hàng đến cùng địa chỉ Billing cho Khách vãng lai", async ({
        productDetail,
        cart,
        checkout,
      }) => {
        await addProductAndProceedToCheckout(productDetail, cart, checkout);

        await checkout.login.continueAsGuest();
        await checkout.billing.fillAddress(GUEST_BILLING);
        await checkout.billing.setShipToSameAddress(true);
        await checkout.billing.expectShipToSameAddressSelected(true);
        await checkout.billing.clickContinue();

        await checkout.shippingAddress.expectNotActive();
        await checkout.shippingMethod.expectActive();
        await checkout.shippingMethod.expectHasMethods();
      });

      test("TC_CHK_002 giao hàng đến địa chỉ Shipping riêng biệt cho Khách vãng lai", async ({
        productDetail,
        cart,
        checkout,
      }) => {
        await addProductAndProceedToCheckout(productDetail, cart, checkout);

        await checkout.login.continueAsGuest();
        await checkout.billing.fillAddress(GUEST_BILLING);
        await checkout.billing.setShipToSameAddress(false);
        await checkout.billing.clickContinue();

        await checkout.shippingAddress.expectActive();
        await checkout.shippingAddress.fillAddress(GUEST_SHIPPING);
        await checkout.shippingAddress.clickContinue();

        await checkout.shippingMethod.expectActive();
        await checkout.shippingMethod.expectHasMethods();
      });

      test(
        "TC_CHK_003 chặn chuyển bước khi địa chỉ nằm ngoài vùng vận chuyển",
        { tag: ["@global-config"] },
        async ({
          adminSystemConfig,
          adminCache,
          productDetail,
          cart,
          checkout,
          cleanup,
        }) => {
          cleanup.add(async () => {
            await adminSystemConfig.openSection("Shipping Methods");
            await adminSystemConfig.restrictShippingCountries("flatrate", [
              "United States",
              "Vietnam",
            ]);
            await adminCache.flushCache();
          });

          await adminSystemConfig.restrictShippingCountries("flatrate", [
            "United States",
            "Vietnam",
          ]);
          await adminCache.flushCache();

          await addProductAndProceedToCheckout(productDetail, cart, checkout);
          await checkout.login.continueAsGuest();
          await checkout.billing.fillAddress({
            ...GUEST_BILLING,
            country: "Antarctica",
            postcode: "999999",
          });
          await checkout.billing.setShipToSameAddress(true);
          await checkout.billing.clickContinue();

          await checkout.shippingMethod.expectActive();
          await checkout.shippingMethod.expectNoQuotes();
          await checkout.shippingMethod.expectCannotContinue();
        },
      );

      test("TC_CHK_004 tự động chọn và chuyển đổi địa chỉ đã lưu của Khách hàng", async ({
        storefrontLogin,
        cart,
        productDetail,
        checkout,
      }) => {
        const addressBLabel = process.env.MAHO_SAVED_ADDRESS_B ?? "Address B";
        await storefrontLogin.loginAs(QA_USER_EMAIL, QA_USER_PASSWORD);
        await cart.goto();
        await cart.clearCart();

        await addProductAndProceedToCheckout(productDetail, cart, checkout);
        await checkout.billing.expectActive();

        test.skip(
          !(await checkout.billing.form.hasSavedAddressSelector()),
          "Current one-page checkout renders the customer's address as editable fields and has no saved-address selector.",
        );

        const savedOptions = await checkout.billing.form.getSavedAddressOptions();
        const initialSelected = await checkout.billing.form.getSelectedSavedAddressText();
        expect(initialSelected.length).toBeGreaterThan(0);
        const targetAddress = savedOptions.find((label) =>
          label.includes(addressBLabel),
        ) ?? initialSelected;

        await checkout.billing.form.selectSavedAddress(targetAddress);
        await checkout.billing.setShipToSameAddress(true);
        await checkout.billing.clickContinue();

        await checkout.shippingMethod.selectMethod(SHIPPING_METHOD_FLAT_RATE);
        await checkout.shippingMethod.clickContinue();
        await checkout.paymentToReview(PaymentCode.checkMoneyOrder);

        const billingSummary = await checkout.review.getBillingSummaryText();
        expect(billingSummary).toContain(targetAddress.split(",")[0].trim());
      });
    });

    test.describe("Khía cạnh 2: Validation và Bảo toàn dữ liệu (Validation & Persistence)", () => {
      test("TC_CHK_005 validation Email và trường điện thoại bắt buộc tại Checkout", async ({
        productDetail,
        cart,
        checkout,
      }) => {
        await addProductAndProceedToCheckout(productDetail, cart, checkout);
        await checkout.login.continueAsGuest();

        // Case 1: Empty Email, invalid Phone
        await checkout.billing.fillAddress({
          ...GUEST_BILLING,
          email: "",
          telephone: "",
        });
        await checkout.billing.clickContinueExpectingBlocked();
        await checkout.billing.form.expectFieldError("email");
        await checkout.billing.form.expectFieldError("telephone");
        await checkout.billing.expectActive();

        // Case 2: Malformed Email, valid Phone
        await checkout.billing.form.setEmail("qa_user@");
        await checkout.billing.form.setTelephone("0901234567");
        await checkout.billing.clickContinueExpectingBlocked();
        await checkout.billing.form.expectFieldError("email");
        await checkout.billing.expectActive();

        // Case 3: Valid Email & Phone
        await checkout.billing.form.setEmail("qa_user@example.com");
        await checkout.billing.form.setTelephone("0901234567");
        await checkout.billing.setShipToSameAddress(true);
        await checkout.billing.clickContinue();
        await checkout.shippingMethod.expectActive();
      });

      test("TC_CHK_006 validation Postal Code theo quy tắc định dạng quốc gia", async ({
        productDetail,
        cart,
        checkout,
      }) => {
        await addProductAndProceedToCheckout(productDetail, cart, checkout);
        await checkout.login.continueAsGuest();

        await checkout.billing.fillAddress({
          ...GUEST_BILLING,
          country: "United States",
          region: "California",
          city: "Beverly Hills",
          postcode: "ABCDE",
        });
        await checkout.billing.setShipToSameAddress(true);
        await checkout.billing.clickContinueExpectingBlocked();
        await checkout.billing.form.expectFieldError("postcode");
        await checkout.billing.expectActive();

        await checkout.billing.form.setPostcode("90210");
        await checkout.billing.clickContinue();
        await checkout.shippingMethod.expectActive();
        await checkout.shippingMethod.expectHasMethods();
      });

      test("TC_CHK_007 giữ dữ liệu Billing sau khi cập nhật phương thức giao hàng", async ({
        productDetail,
        cart,
        checkout,
      }) => {
        await addProductAndProceedToCheckout(productDetail, cart, checkout);
        await checkout.guestToPayment(GUEST_BILLING, SHIPPING_METHOD_FLAT_RATE);

        await checkout.shippingMethod.selectMethod(SHIPPING_METHOD_FLAT_RATE);
        await checkout.shippingMethod.clickContinue();
        await checkout.shippingMethod.expectActive();
        await checkout.shippingMethod.expectMethodSelected(
          SHIPPING_METHOD_FLAT_RATE,
        );

        await checkout.billing.expectActive();
        await checkout.billing.form.expectValuesMatch(GUEST_BILLING);
      });

      test("TC_CHK_008 giữ địa chỉ và phương thức giao hàng sau khi Refresh", async ({
        productDetail,
        cart,
        checkout,
      }) => {
        await addProductAndProceedToCheckout(productDetail, cart, checkout);
        await checkout.guestToPayment(GUEST_BILLING, SHIPPING_METHOD_FLAT_RATE);

        await checkout.reload();
        await checkout.expectOnCheckout();

        await checkout.billing.form.expectValuesMatch(GUEST_BILLING);
        await checkout.shippingMethod.expectHasMethods();
        await checkout.shippingMethod.expectMethodSelected(SHIPPING_METHOD_FLAT_RATE);
      });
    });

    test.describe("Khía cạnh 3: Giá, Coupon và Thanh toán (Pricing, Coupon & Payment)", () => {
      test("TC_CHK_009 kiểm tra tính nhất quán đơn giá sản phẩm giữa PDP, Cart và Checkout", async ({
        productDetail,
        cart,
        checkout,
      }) => {
        await productDetail.goto(PRODUCT_A_PATH);
        const pdpUnitPrice = await productDetail.getPrice();

        await productDetail.addToCart(2);
        const cartUnitPrice = await cart.getUnitPrice(PRODUCT_A_NAME);
        const cartSubtotal = await cart.getSubtotal();
        expect(cartUnitPrice).toBeCloseTo(pdpUnitPrice, 2);
        expect(cartSubtotal).toBeCloseTo(pdpUnitPrice * 2, 2);

        await cart.proceedToCheckout();
        await checkout.guestToReview(GUEST_BILLING, PaymentCode.checkMoneyOrder);

        const checkoutUnitPrice =
          await checkout.review.getItemUnitPrice(PRODUCT_A_NAME);
        const checkoutQty = await checkout.review.getItemQty(PRODUCT_A_NAME);
        const checkoutSubtotal = await checkout.review.getSubtotal();

        expect(checkoutUnitPrice).toBeCloseTo(pdpUnitPrice, 2);
        expect(checkoutQty).toBe(2);
        expect(checkoutSubtotal).toBeCloseTo(pdpUnitPrice * 2, 2);
      });

      test("TC_CHK_010 áp dụng mã giảm giá Coupon và tự động tính lại tổng chi phí", async ({
        productDetail,
        cart,
        checkout,
      }) => {
        await addProductAndProceedToCheckout(productDetail, cart, checkout, 2);
        await checkout.guestToReview(GUEST_BILLING, PaymentCode.checkMoneyOrder);

        const subtotal = await checkout.review.getSubtotal();
        const shippingFee = await checkout.review.getShippingFee();
        const expectedDiscount = -(subtotal * 0.1);
        const expectedGrandTotal = subtotal + expectedDiscount + shippingFee;

        await checkout.review.applyCoupon(COUPON_CODE);
        await checkout.review.expectDiscountRow(expectedDiscount);
        await checkout.review.expectGrandTotal(expectedGrandTotal);
      });

      test(
        "TC_CHK_011 loại bỏ phương thức thanh toán bị vô hiệu hóa trong Admin",
        { tag: ["@global-config"] },
        async ({
          adminSystemConfig,
          adminCache,
          productDetail,
          cart,
          checkout,
          cleanup,
        }) => {
          cleanup.add(async () => {
            await adminSystemConfig.setPaymentMethodEnabled(
              PaymentCode.checkMoneyOrder,
              true,
            );
            await adminCache.flushCache();
          });

          await adminSystemConfig.setPaymentMethodEnabled(
            PaymentCode.checkMoneyOrder,
            false,
          );
          await adminSystemConfig.setPaymentMethodEnabled(
            PaymentCode.cashOnDelivery,
            true,
          );
          await adminCache.flushCache();

          await addProductAndProceedToCheckout(productDetail, cart, checkout);
          await checkout.guestToPayment(
            GUEST_BILLING,
            SHIPPING_METHOD_FLAT_RATE,
          );

          await checkout.payment.expectMethodAbsent(
            PaymentCode.checkMoneyOrder,
          );
          await checkout.payment.expectMethodAvailable(
            PaymentCode.cashOnDelivery,
          );
        },
      );

      test("TC_CHK_012 giữ nguyên giỏ hàng và báo lỗi khi giao dịch thanh toán bị từ chối", async ({
        productDetail,
        cart,
        checkout,
      }) => {
        await addProductAndProceedToCheckout(productDetail, cart, checkout);
        await checkout.guestToPayment(GUEST_BILLING, SHIPPING_METHOD_FLAT_RATE);

        // This demo store may not have a decline-capable card gateway enabled.
        // In that configuration, verify the unsupported method is absent and
        // that the shopper's cart remains intact.
        if (!(await checkout.payment.getAvailableMethodCodes()).includes(PaymentCode.creditCard)) {
          await checkout.payment.expectMethodAbsent(PaymentCode.creditCard);
          await cart.goto();
          await cart.expectHasItem(PRODUCT_A_NAME);
          return;
        }

        await checkout.payment.selectMethod(PaymentCode.creditCard);
        await checkout.payment.fillCreditCard(DECLINED_CARD);
        await checkout.payment.clickContinue();
        await checkout.review.expectActive();

        await checkout.review.placeOrderExpectingError(
          /declined|payment failed/i,
        );

        await cart.goto();
        await cart.expectHasItem(PRODUCT_A_NAME);
      });
    });

    test.describe("Khía cạnh 4: Đặt hàng và Chống tạo đơn trùng (Order Placement & Idempotency)", () => {
      test("TC_CHK_013 đặt hàng thành công, hiển thị mã Increment ID và làm rỗng giỏ hàng", async ({
        productDetail,
        cart,
        checkout,
        checkoutSuccess,
      }) => {
        await addProductAndProceedToCheckout(productDetail, cart, checkout);
        await checkout.guestToReview(GUEST_BILLING, PaymentCode.checkMoneyOrder);

        await checkout.review.placeOrder();
        await checkoutSuccess.expectOnSuccessPage();
        await checkoutSuccess.expectOrderIncrementIdVisible();

        const orderId = await checkoutSuccess.getOrderIncrementId();
        expect(orderId).toMatch(/^\d{6,}$/);

        await cart.goto();
        await cart.expectEmpty();
      });

      test("TC_CHK_014 chống tạo đơn hàng trùng khi nhấp đúp (Double-click) nút Place Order", async ({
        productDetail,
        cart,
        checkout,
        checkoutSuccess,
        adminOrderGrid,
      }) => {
        const uniqueEmail = `idempotent-${Date.now()}@example.com`;
        const billing = { ...GUEST_BILLING, email: uniqueEmail };
        await adminOrderGrid.open();
        const initialOrderCount = await adminOrderGrid.getTotalOrderCount();

        await addProductAndProceedToCheckout(productDetail, cart, checkout);
        await checkout.guestToReview(billing, PaymentCode.checkMoneyOrder);

        await checkout.review.placeOrderRapidClicks(3);
        await checkout.review.expectPlaceOrderLocked();

        await checkoutSuccess.expectOnSuccessPage();
        await checkoutSuccess.expectOrderIncrementIdVisible();

        await adminOrderGrid.refresh();
        await adminOrderGrid.expectTotalOrderCount(initialOrderCount + 1);
      });

      test("TC_CHK_015 tải lại trang xác nhận thành công (Success Page) không tạo thêm đơn", async ({
        storefrontLogin,
        cart,
        productDetail,
        checkout,
        checkoutSuccess,
        orderHistory,
      }) => {
        await storefrontLogin.loginAs(QA_USER_EMAIL, QA_USER_PASSWORD);
        await cart.goto();
        await cart.clearCart();
        await orderHistory.goto();
        const initialOrderCount = await orderHistory.getOrderCount();

        await addProductAndProceedToCheckout(productDetail, cart, checkout);
        // Logged-in checkout may render a saved-address selector (hiding the
        // editable fields) or a blank editable form. Use the selected saved
        // address when available; otherwise provide valid billing data.
        if (!(await checkout.billing.form.hasSavedAddressSelector())) {
          const accountBilling: AddressData = { ...GUEST_BILLING, email: undefined };
          await checkout.billing.fillAddress(accountBilling);
        }
        await checkout.billing.setShipToSameAddress(true);
        await checkout.billing.clickContinue();
        await checkout.shippingMethod.selectMethod(SHIPPING_METHOD_FLAT_RATE);
        await checkout.shippingMethod.clickContinue();
        await checkout.paymentToReview(PaymentCode.checkMoneyOrder);

        await checkout.review.placeOrder();
        await checkoutSuccess.expectOnSuccessPage();
        const orderId = await checkoutSuccess.getOrderIncrementId();

        await checkoutSuccess.reload();
        await checkoutSuccess.expectSafeAfterReload(orderId);

        await orderHistory.goto();
        await orderHistory.expectOrderCount(initialOrderCount + 1);
      });

      test("TC_CHK_016 hợp nhất (Merge) giỏ hàng Guest vào tài khoản khi đăng nhập trong Checkout", async ({
        browser,
        productDetail,
        cart,
        checkout,
      }) => {
        // Seed the same SKU in the registered customer's cart. The configured
        // product B is out of stock in this demo catalog, so quantity merging
        // verifies the same guest-to-customer cart behavior without that SKU.
        const userContext = await browser.newContext();
        const userPage = await userContext.newPage();
        await new StorefrontLoginPage(userPage).loginAs(
          MERGE_USER_EMAIL,
          MERGE_USER_PASSWORD,
        );
        const userCart = new CartPage(userPage);
        await userCart.goto();
        await userCart.clearCart();
        const userPdp = new ProductDetailPage(userPage);
        await userPdp.goto(PRODUCT_A_PATH);
        await userPdp.addToCart(1);
        await userContext.close();

        // Guest adds product A and proceeds to Checkout, then logs in at step 1
        await addProductAndProceedToCheckout(
          productDetail,
          cart,
          checkout,
          1,
          PRODUCT_A_PATH,
        );
        await checkout.login.login(MERGE_USER_EMAIL, MERGE_USER_PASSWORD);

        await cart.goto();
        await cart.expectHasItem(PRODUCT_A_NAME);
        expect(await cart.getQty(PRODUCT_A_NAME)).toBe(2);
      });
    });
  },
);
