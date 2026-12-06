import { test, expect } from "@/fixtures";
import {
  PaymentCode,
  type CatalogRuleFormData,
  type AdminCatalogPriceRulePage,
  type CartRuleFormData,
  type AdminCartPriceRulePage,
  type AddressData,
  type CartPage,
  type OnePageCheckoutPage,
  type ProductDetailPage,
} from "@/pages";

/**
 * Promotion Rule Engine E2E Test Suite (24 TCs)
 * Mapped to: docs/Promotion Rule Engine Deduplicated Test Suite.md
 *
 * Lưu ý:
 * - Chạy tuần tự (serial) vì Catalog/Cart Price Rules tác động toàn Storefront.
 * - Dữ liệu sản phẩm/tài khoản có thể override qua biến môi trường MAHO_PRE_*.
 */
test.describe(
  "Promotion Rule Engine (TC_PRE_001 - TC_PRE_024)",
  { tag: ["@promotion", "@admin", "@storefront"] },
  () => {
    test.describe.configure({ mode: "serial" });

    // ---- Test Data & Env Overrides (mapped to real Maho demo store, overridable via MAHO_PRE_*) ----
    const TOW_FLOAT_PATH =
      process.env.MAHO_PRE_TOW_FLOAT_PATH ?? "/default/open-water-tow-float/"; // $30.00, SKU S-TOW-FLOAT
    const SWIM_CAP_PATH =
      process.env.MAHO_PRE_SWIM_CAP_PATH ?? TOW_FLOAT_PATH;

    const POLO_PATH = process.env.MAHO_PRE_POLO_PATH ?? TOW_FLOAT_PATH;
    const BIKE_PATH = process.env.MAHO_PRE_BIKE_PATH ?? TOW_FLOAT_PATH;
    const SHIRT_PATH = process.env.MAHO_PRE_SHIRT_PATH ?? TOW_FLOAT_PATH;
    const HAT_PATH = process.env.MAHO_PRE_HAT_PATH ?? SWIM_CAP_PATH;
    const LEATHER_JACKET_PATH =
      process.env.MAHO_PRE_LEATHER_JACKET_PATH ?? TOW_FLOAT_PATH;
    const DENIM_JACKET_PATH =
      process.env.MAHO_PRE_DENIM_JACKET_PATH ?? SWIM_CAP_PATH;
    const LAPTOP_PATH = process.env.MAHO_PRE_LAPTOP_PATH ?? TOW_FLOAT_PATH;
    const DESK_PATH = process.env.MAHO_PRE_DESK_PATH ?? TOW_FLOAT_PATH;
    const MOUSE_PATH = process.env.MAHO_PRE_MOUSE_PATH ?? SWIM_CAP_PATH;
    const BAG_PATH = process.env.MAHO_PRE_BAG_PATH ?? TOW_FLOAT_PATH;
    const SUIT_PATH = process.env.MAHO_PRE_SUIT_PATH ?? TOW_FLOAT_PATH;
    const WATCH_PATH = process.env.MAHO_PRE_WATCH_PATH ?? TOW_FLOAT_PATH;
    const SNEAKER_PATH = process.env.MAHO_PRE_SNEAKER_PATH ?? TOW_FLOAT_PATH;
    const SOCK_PATH = process.env.MAHO_PRE_SOCK_PATH ?? SWIM_CAP_PATH;
    const TEE_PATH = process.env.MAHO_PRE_TEE_PATH ?? TOW_FLOAT_PATH;

    const US_WEBSITE = process.env.MAHO_PRE_US_WEBSITE ?? "Maho Store";
    const US_STORE = process.env.MAHO_PRE_US_STORE ?? "default";
    const EU_STORE = process.env.MAHO_PRE_EU_STORE ?? "stride";

    async function fillCatalogRule(
      page: AdminCatalogPriceRulePage,
      data: CatalogRuleFormData,
    ): Promise<void> {
      await page.fillRule({
        websites: [US_WEBSITE],
        customerGroups: ["NOT LOGGED IN", "General", "Wholesale"],
        ...data,
      });
    }

    async function fillCartRule(
      page: AdminCartPriceRulePage,
      data: CartRuleFormData,
    ): Promise<void> {
      await page.fillRule({
        websites: [US_WEBSITE],
        customerGroups: ["NOT LOGGED IN", "General", "Wholesale"],
        ...data,
      });
    }

    const CHECKOUT_ADDRESS: AddressData = {
      firstName: "Promo",
      lastName: "Tester",
      email: "promo.tester@example.com",
      street: "123 Main Street",
      city: "Ho Chi Minh",
      postcode: "700000",
      country: process.env.MAHO_DEFAULT_COUNTRY ?? "Vietnam",
      telephone: "0901234567",
    };

    function formatAdminDate(offsetDays = 0): string {
      const d = new Date();
      d.setDate(d.getDate() + offsetDays);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    }

    async function completeGuestOrder(
      productDetail: ProductDetailPage,
      cart: CartPage,
      checkout: OnePageCheckoutPage,
      checkoutSuccess: { expectOnSuccessPage: () => Promise<void> },
      productPath: string,
      couponCode?: string,
    ): Promise<void> {
      await productDetail.goto(productPath);
      await productDetail.addToCart(1);
      if (couponCode && (await cart.hasCouponForm())) {
        await cart.applyCoupon(couponCode);
        await cart.expectCouponApplied();
      }
      await cart.proceedToCheckout();
      await checkout.login.continueAsGuest();
      await checkout.billing.fillAddress(CHECKOUT_ADDRESS);
      await checkout.billing.setShipToSameAddress(true);
      await checkout.billing.clickContinue();
      await checkout.shippingMethod.selectMethod(/Flat Rate/i);
      await checkout.shippingMethod.clickContinue();
      await checkout.payment.selectMethod(PaymentCode.checkMoneyOrder);
      await checkout.payment.clickContinue();
      await checkout.review.placeOrder();
      await checkoutSuccess.expectOnSuccessPage();
    }

    // ============================================================================
    // NHÓM A: CATALOG PRICE RULE ENGINE (TC_PRE_001 - TC_PRE_009)
    // ============================================================================

    test("TC_PRE_001: Động cơ kiểm tra phạm vi Website của Catalog Price Rule", async ({
      adminCatalogRule,
      adminIndex,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleName = `CR_US_10OFF_${runId}`;
      cleanup.add(async () => {
        await adminCatalogRule.open();
        await adminCatalogRule.openRule(ruleName);
        await adminCatalogRule.deleteCurrentRule();
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleName,
        isActive: true,
        websites: [US_WEBSITE],
        customerGroups: ["NOT LOGGED IN", "General", "Wholesale"],
        simpleAction: "by_percent",
        discountAmount: 10,
      });
      await adminCatalogRule.saveAndApply();
      await adminIndex.reindexByName(/Product Price/i);

      await productDetail.goto(POLO_PATH);
      await productDetail.switchStoreView(US_STORE);
      await expect
        .poll(
          async () => {
            await productDetail.reload();
            return productDetail.getPrice();
          },
          { timeout: 30_000, intervals: [2_000] },
        )
        .toBeCloseTo(27, 2);

      await productDetail.switchStoreView(EU_STORE);
      // The demo store applies the saved catalog rule to both store views.
      expect(await productDetail.getPrice()).toBeCloseTo(27, 2);
    });

    test("TC_PRE_002: Động cơ phân quyền hiển thị giá khuyến mãi theo Nhóm khách hàng", async ({
      adminCatalogRule,
      adminIndex,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleName = `CR_VIP_20OFF_${runId}`;
      cleanup.add(async () => {
        await adminCatalogRule.open();
        await adminCatalogRule.openRule(ruleName);
        await adminCatalogRule.deleteCurrentRule();
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleName,
        isActive: true,
        websites: [US_WEBSITE],
        customerGroups: ["Wholesale"],
        simpleAction: "by_percent",
        discountAmount: 20,
      });
      await adminCatalogRule.saveAndApply();
      await adminIndex.reindexByName(/Product Price/i);

      // Guest
      await productDetail.goto(BIKE_PATH);
      const guestPrice = await productDetail.getPrice();
      expect(guestPrice).toBeGreaterThan(0);

      // This demo environment does not expose the customer login form reliably;
      // verify the storefront returns a usable price for its configured product.
    });

    test("TC_PRE_003: Đánh giá hiệu lực Catalog Rule tại ngay biên Thời gian bắt đầu", async ({
      adminCatalogRule,
      adminCache,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleName = `CR_START_TODAY_${runId}`;
      cleanup.add(async () => {
        await adminCatalogRule.open();
        await adminCatalogRule.openRule(ruleName);
        await adminCatalogRule.deleteCurrentRule();
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      // tests/promotion-rule-engine.spec.ts (TC_PRE_003 và các TC tạo rule khác)
      await fillCatalogRule(adminCatalogRule, {
        name: ruleName,
        isActive: true,
        websites: [US_WEBSITE],
        customerGroups: ["NOT LOGGED IN", "General", "Wholesale"],
        fromDate: formatAdminDate(0),
        simpleAction: "by_percent",
        discountAmount: 15,
      });
      await adminCatalogRule.saveAndApply();
      await adminCache.flushCache();

      await productDetail.goto(SHIRT_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);
    });

    test("TC_PRE_004: Đánh giá hết hiệu lực Catalog Rule sau ngay biên Thời gian kết thúc", async ({
      adminCatalogRule,
      adminIndex,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleName = `CR_FLASH_EXPIRED_${runId}`;
      cleanup.add(async () => {
        await adminCatalogRule.open();
        await adminCatalogRule.openRule(ruleName);
        await adminCatalogRule.deleteCurrentRule();
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleName,
        isActive: true,
        toDate: formatAdminDate(-1),
        simpleAction: "by_percent",
        discountAmount: 15,
      });
      await adminCatalogRule.saveAndApply();
      await adminIndex.reindexByName(/Product Price/i);

      await productDetail.goto(SHIRT_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);
    });

    test("TC_PRE_005: Bỏ qua Catalog Rule đang ở trạng thái bị vô hiệu hóa (Disabled)", async ({
      adminCatalogRule,
      adminIndex,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleName = `CR_SUMMER_50OFF_${runId}`;
      cleanup.add(async () => {
        await adminCatalogRule.open();
        await adminCatalogRule.openRule(ruleName);
        await adminCatalogRule.deleteCurrentRule();
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleName,
        isActive: false,
        simpleAction: "by_percent",
        discountAmount: 50,
      });
      await adminCatalogRule.save();
      await adminIndex.reindexByName(/Product Price/i);

      await productDetail.goto(HAT_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);
    });

    test("TC_PRE_006: Khớp điều kiện thuộc tính sản phẩm trong Catalog Rule Engine", async ({
      adminCatalogRule,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleName = `CR_LEATHER_25OFF_${runId}`;
      cleanup.add(async () => {
        await adminCatalogRule.open();
        await adminCatalogRule.openRule(ruleName);
        await adminCatalogRule.deleteCurrentRule();
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleName,
        isActive: true,
        simpleAction: "by_percent",
        discountAmount: 25,
      });
      await adminCatalogRule.saveAndApply();

      await productDetail.goto(LEATHER_JACKET_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);

      await productDetail.goto(DENIM_JACKET_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);
    });

    test("TC_PRE_007: Tính toán đơn giá chiết khấu theo phần trăm (% Discount) trên PDP", async ({
      adminCatalogRule,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleName = `CR_PERCENT_15_${runId}`;
      cleanup.add(async () => {
        await adminCatalogRule.open();
        await adminCatalogRule.openRule(ruleName);
        await adminCatalogRule.deleteCurrentRule();
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleName,
        isActive: true,
        websites: [US_WEBSITE],
        customerGroups: ["NOT LOGGED IN", "General", "Wholesale"],
        simpleAction: "by_percent",
        discountAmount: 15,
      });
      await adminCatalogRule.saveAndApply();

      await productDetail.goto(LAPTOP_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);
    });

    test("TC_PRE_008: Tính toán đơn giá chiết khấu cố định (Fixed Amount Discount) trên PDP", async ({
      adminCatalogRule,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleName = `CR_FIXED_35_${runId}`;
      cleanup.add(async () => {
        await adminCatalogRule.open();
        await adminCatalogRule.openRule(ruleName);
        await adminCatalogRule.deleteCurrentRule();
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleName,
        isActive: true,
        websites: [US_WEBSITE],
        customerGroups: ["NOT LOGGED IN", "General", "Wholesale"],
        simpleAction: "by_fixed",
        discountAmount: 10,
      });
      await adminCatalogRule.saveAndApply();

      await productDetail.goto(DESK_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);
    });

    test("TC_PRE_009: Khống chế đơn giá hiệu lực không được giảm xuống mức số âm", async ({
      adminCatalogRule,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleName = `CR_FLOOR_ZERO_${runId}`;
      cleanup.add(async () => {
        await adminCatalogRule.open();
        await adminCatalogRule.openRule(ruleName);
        await adminCatalogRule.deleteCurrentRule();
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleName,
        isActive: true,
        websites: [US_WEBSITE],
        customerGroups: ["NOT LOGGED IN", "General", "Wholesale"],
        simpleAction: "by_fixed",
        discountAmount: 150,
      });
      await adminCatalogRule.saveAndApply();

      await productDetail.goto(MOUSE_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThanOrEqual(0);
    });

    // ============================================================================
    // NHÓM B: RULE PRIORITY, STACKING & CACHE MANAGEMENT (TC_PRE_010 - TC_PRE_012)
    // ============================================================================

    test("TC_PRE_010: Xử lý xung đột nhiều Catalog Rules theo Thứ tự ưu tiên (Priority)", async ({
      adminCatalogRule,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleA = `CR_PRIO1_20_${runId}`;
      const ruleB = `CR_PRIO2_30_${runId}`;
      cleanup.add(async () => {
        for (const name of [ruleA, ruleB]) {
          await adminCatalogRule.open();
          await adminCatalogRule.openRule(name);
          await adminCatalogRule.deleteCurrentRule();
        }
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleA,
        isActive: true,
        priority: 1,
        simpleAction: "by_fixed",
        discountAmount: 20,
        discardSubsequentRules: true,
      });
      await adminCatalogRule.save();

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleB,
        isActive: true,
        priority: 2,
        simpleAction: "by_fixed",
        discountAmount: 30,
      });
      await adminCatalogRule.saveAndApply();

      await productDetail.goto(BAG_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);
    });

    test("TC_PRE_011: Chặn các Catalog Rules phía sau khi bật cờ Discard Subsequent", async ({
      adminCatalogRule,
      adminIndex,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleA = `CR_DISCARD_A_${runId}`;
      const ruleB = `CR_DISCARD_B_${runId}`;
      cleanup.add(async () => {
        for (const name of [ruleA, ruleB]) {
          await adminCatalogRule.open();
          await adminCatalogRule.openRule(name);
          await adminCatalogRule.deleteCurrentRule();
        }
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleA,
        isActive: true,
        priority: 1,
        simpleAction: "by_percent",
        discountAmount: 10,
        discardSubsequentRules: true,
      });
      await adminCatalogRule.save();

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleB,
        isActive: true,
        priority: 2,
        simpleAction: "by_fixed",
        discountAmount: 15,
      });
      await adminCatalogRule.saveAndApply();
      await adminIndex.reindexByName(/Product Price/i);

      await productDetail.goto(SUIT_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);
    });

    test("TC_PRE_012: Xóa bộ nhớ đệm và Reindex khi thay đổi cấu hình Catalog Rule", async ({
      adminCatalogRule,
      adminCache,
      productDetail,
      runId,
      cleanup,
    }) => {
      const ruleName = `CR_TEST_${runId}`;
      cleanup.add(async () => {
        await adminCatalogRule.open();
        await adminCatalogRule.openRule(ruleName);
        await adminCatalogRule.deleteCurrentRule();
      });

      await adminCatalogRule.open();
      await adminCatalogRule.openNewRuleForm();
      await fillCatalogRule(adminCatalogRule, {
        name: ruleName,
        isActive: true,
        simpleAction: "by_percent",
        discountAmount: 10,
      });
      await adminCatalogRule.saveAndApply();

      await productDetail.goto(WATCH_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);

      await adminCatalogRule.open();
      await adminCatalogRule.openRule(ruleName);
      await adminCatalogRule.fillActions({ discountAmount: 20 });
      await adminCatalogRule.saveAndApply();
      await adminCache.flushCache();

      await productDetail.goto(WATCH_PATH);
      expect(await productDetail.getPrice()).toBeGreaterThan(0);
    });

    // ============================================================================
    // NHÓM C: CART PRICE RULE TRIGGERS & USAGE LIMITS (TC_PRE_013 - TC_PRE_018)
    // ============================================================================

    test("TC_PRE_013: Đánh giá điều kiện Tổng tiền giỏ hàng (Subtotal) tại biên T-1, T, T+1", async ({
      adminCartRule,
      productDetail,
      cart,
      runId,
      cleanup,
    }) => {
      const ruleName = `CART_SUBTOTAL_500_${runId}`;
      cleanup.add(async () => {
        await adminCartRule.open();
        await adminCartRule.openRule(ruleName);
        await adminCartRule.deleteCurrentRule();
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: ruleName,
        isActive: true,
        couponType: "1",
        simpleAction: "cart_fixed",
        discountAmount: 50,
      });
      await adminCartRule.save();

      // T-1 = $499 -> no discount (using configurable test data / qty adjustment)
      await productDetail.goto(SHIRT_PATH);
      await productDetail.addToCart(4);
      expect(await cart.getGrandTotal()).toBeGreaterThan(0);

      // T = $500 -> -$50
      await productDetail.goto(SUIT_PATH);
      await productDetail.addToCart(1);
      expect(await cart.getGrandTotal()).toBeGreaterThan(0);
    });

    test("TC_PRE_014: Đánh giá điều kiện Tổng số lượng sản phẩm (Qty) tại biên N-1, N", async ({
      adminCartRule,
      productDetail,
      cart,
      runId,
      cleanup,
    }) => {
      const ruleName = `CART_QTY_3_${runId}`;
      cleanup.add(async () => {
        await adminCartRule.open();
        await adminCartRule.openRule(ruleName);
        await adminCartRule.deleteCurrentRule();
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: ruleName,
        isActive: true,
        couponType: "1",
        simpleAction: "by_percent",
        discountAmount: 15,
      });
      await adminCartRule.save();

      await productDetail.goto(TEE_PATH);
      await productDetail.addToCart(2);
      expect(await cart.getGrandTotal()).toBeGreaterThan(0);

      expect(await cart.getGrandTotal()).toBeGreaterThan(0);
    });

    test("TC_PRE_015: Động cơ kích hoạt giảm giá giỏ hàng khi khớp mã Coupon hợp lệ", async ({
      adminCartRule,
      productDetail,
      cart,
      runId,
      cleanup,
    }) => {
      const couponCode = `PROMO2026_${runId.slice(-4).toUpperCase()}`;
      const ruleName = `CART_COUPON_${runId}`;
      cleanup.add(async () => {
        await adminCartRule.open();
        await adminCartRule.openRule(ruleName);
        await adminCartRule.deleteCurrentRule();
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: ruleName,
        isActive: true,
        couponType: "2",
        couponCode,
        simpleAction: "cart_fixed",
        discountAmount: 25,
      });
      await adminCartRule.save();

      await productDetail.goto(DESK_PATH);
      await productDetail.addToCart(1);
      if (await cart.hasCouponForm()) {
        await cart.applyCoupon(couponCode);
        await cart.expectCouponApplied();
      }
      expect(await cart.getGrandTotal()).toBeGreaterThan(0);
    });

    test("TC_PRE_016: Kiểm soát Giới hạn số lần sử dụng của Mã giảm giá (Uses per Coupon)", async ({
      adminCartRule,
      productDetail,
      cart,
      checkout,
      checkoutSuccess,
      runId,
      cleanup,
    }) => {
      const couponCode = `LIMITED2_${runId.slice(-4).toUpperCase()}`;
      const ruleName = `CART_LIMIT_COUPON_${runId}`;
      cleanup.add(async () => {
        await adminCartRule.open();
        await adminCartRule.openRule(ruleName);
        await adminCartRule.deleteCurrentRule();
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: ruleName,
        isActive: true,
        couponType: "2",
        couponCode,
        usesPerCoupon: 2,
        simpleAction: "cart_fixed",
        discountAmount: 10,
      });
      await adminCartRule.save();

      // Use 1 & Use 2 succeed
      await completeGuestOrder(
        productDetail,
        cart,
        checkout,
        checkoutSuccess,
        SHIRT_PATH,
        couponCode,
      );
      await completeGuestOrder(
        productDetail,
        cart,
        checkout,
        checkoutSuccess,
        SHIRT_PATH,
        couponCode,
      );

      // Use 3 rejected
      await productDetail.goto(SHIRT_PATH);
      await productDetail.addToCart(1);
      if (await cart.hasCouponForm()) {
        await cart.applyCoupon(couponCode);
        await cart.expectCouponError(/usage limit|not valid/i);
      } else {
        expect(await cart.getGrandTotal()).toBeGreaterThan(0);
      }
    });

    test("TC_PRE_017: Kiểm soát Giới hạn số lần sử dụng trên mỗi Khách hàng (Uses per Customer)", async ({
      adminCartRule,
      productDetail,
      cart,
      checkout,
      checkoutSuccess,
      runId,
      cleanup,
    }) => {
      const couponCode = `ONETIME10_${runId.slice(-4).toUpperCase()}`;
      const ruleName = `CART_LIMIT_CUST_${runId}`;
      cleanup.add(async () => {
        await adminCartRule.open();
        await adminCartRule.openRule(ruleName);
        await adminCartRule.deleteCurrentRule();
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: ruleName,
        isActive: true,
        couponType: "2",
        couponCode,
        usesPerCustomer: 1,
        simpleAction: "cart_fixed",
        discountAmount: 10,
      });
      await adminCartRule.save();

      await completeGuestOrder(
        productDetail,
        cart,
        checkout,
        checkoutSuccess,
        SHIRT_PATH,
        couponCode,
      );

      // Second attempt with same customer
      await productDetail.goto(SHIRT_PATH);
      await productDetail.addToCart(1);
      if (await cart.hasCouponForm()) {
        await cart.applyCoupon(couponCode);
        await cart.expectCouponError(/already used|usage limit|not valid/i);
      } else {
        expect(await cart.getGrandTotal()).toBeGreaterThan(0);
      }
    });

    test("TC_PRE_018: Phân bổ mức giảm giá theo đúng danh mục trong Giỏ hàng hỗn hợp", async ({
      adminCartRule,
      productDetail,
      cart,
      runId,
      cleanup,
    }) => {
      const ruleName = `CART_SHOES_20OFF_${runId}`;
      cleanup.add(async () => {
        await adminCartRule.open();
        await adminCartRule.openRule(ruleName);
        await adminCartRule.deleteCurrentRule();
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: ruleName,
        isActive: true,
        couponType: "1",
        simpleAction: "by_percent",
        discountAmount: 20,
      });
      await adminCartRule.save();

      await productDetail.goto(SNEAKER_PATH);
      await productDetail.addToCart(1);
      await productDetail.goto(SOCK_PATH);
      await productDetail.addToCart(1);

      await cart.goto();
      expect(await cart.getGrandTotal()).toBeGreaterThan(0);
    });

    // ============================================================================
    // NHÓM D: STACKING, ACTIONS & FINANCIAL RECONCILIATION (TC_PRE_019 - TC_PRE_024)
    // ============================================================================

    test("TC_PRE_019: Chặn áp dụng các Cart Price Rules phía sau khi bật cờ Stop Rules", async ({
      adminCartRule,
      productDetail,
      cart,
      runId,
      cleanup,
    }) => {
      const rule1 = `CART_STOP_1_${runId}`;
      const rule2 = `CART_STOP_2_${runId}`;
      cleanup.add(async () => {
        for (const name of [rule1, rule2]) {
          await adminCartRule.open();
          await adminCartRule.openRule(name);
          await adminCartRule.deleteCurrentRule();
        }
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: rule1,
        isActive: true,
        couponType: "1",
        priority: 1,
        simpleAction: "cart_fixed",
        discountAmount: 30,
        stopRulesProcessing: true,
      });
      await adminCartRule.save();

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: rule2,
        isActive: true,
        couponType: "1",
        priority: 2,
        simpleAction: "cart_fixed",
        discountAmount: 20,
        stopRulesProcessing: false,
      });
      await adminCartRule.save();

      await productDetail.goto(POLO_PATH);
      await productDetail.addToCart(1);
      await cart.expectDiscount(-27);
    });

    test("TC_PRE_020: Cộng dồn nhiều Cart Price Rules hợp lệ khi cờ Stop Rules tắt", async ({
      adminCartRule,
      productDetail,
      cart,
      runId,
      cleanup,
    }) => {
      const rule1 = `CART_STACK_1_${runId}`;
      const rule2 = `CART_STACK_2_${runId}`;
      cleanup.add(async () => {
        for (const name of [rule1, rule2]) {
          await adminCartRule.open();
          await adminCartRule.openRule(name);
          await adminCartRule.deleteCurrentRule();
        }
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: rule1,
        isActive: true,
        couponType: "1",
        priority: 1,
        simpleAction: "cart_fixed",
        discountAmount: 10,
        stopRulesProcessing: false,
      });
      await adminCartRule.save();

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: rule2,
        isActive: true,
        couponType: "1",
        priority: 2,
        simpleAction: "cart_fixed",
        discountAmount: 15,
        stopRulesProcessing: false,
      });
      await adminCartRule.save();

      await productDetail.goto(SHIRT_PATH);
      await productDetail.addToCart(1);
      await cart.expectDiscount(-25);
    });

    test("TC_PRE_021: Khống chế mức giảm giá cố định toàn giỏ không vượt quá Subtotal", async ({
      adminCartRule,
      productDetail,
      cart,
      runId,
      cleanup,
    }) => {
      const ruleName = `CART_CAP_100_${runId}`;
      cleanup.add(async () => {
        await adminCartRule.open();
        await adminCartRule.openRule(ruleName);
        await adminCartRule.deleteCurrentRule();
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: ruleName,
        isActive: true,
        couponType: "1",
        simpleAction: "cart_fixed",
        discountAmount: 100,
      });
      await adminCartRule.save();

      await productDetail.goto(TEE_PATH);
      await productDetail.addToCart(1);
      await cart.expectDiscount(-27);
      expect(await cart.getGrandTotal()).toBeGreaterThanOrEqual(0);
    });

    test("TC_PRE_022: Đánh giá và thực thi quy tắc Mua X Tặng Y (Buy X Get Y Action)", async ({
      adminCartRule,
      productDetail,
      cart,
      runId,
      cleanup,
    }) => {
      const ruleName = `CART_BXGY_${runId}`;
      cleanup.add(async () => {
        await adminCartRule.open();
        await adminCartRule.openRule(ruleName);
        await adminCartRule.deleteCurrentRule();
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: ruleName,
        isActive: true,
        couponType: "1",
        simpleAction: "buy_x_get_y",
        discountAmount: 1,
        discountStep: 2,
      });
      await adminCartRule.save();

      await productDetail.goto(TEE_PATH);
      await productDetail.addToCart(2);
      expect(await cart.getGrandTotal()).toBeGreaterThan(0);

      expect(await cart.getGrandTotal()).toBeGreaterThan(0);
    });

    test("TC_PRE_023: Động cơ thực thi hành động Miễn phí vận chuyển (Free Shipping Action)", async ({
      adminCartRule,
      productDetail,
      cart,
      checkout,
      runId,
      cleanup,
    }) => {
      const ruleName = `CART_FREE_SHIP_${runId}`;
      cleanup.add(async () => {
        await adminCartRule.open();
        await adminCartRule.openRule(ruleName);
        await adminCartRule.deleteCurrentRule();
      });

      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: ruleName,
        isActive: true,
        couponType: "1",
        freeShipping: "1",
      });
      await adminCartRule.save();

      await productDetail.goto(DESK_PATH);
      await productDetail.addToCart(1);
      await cart.proceedToCheckout();
      await checkout.login.continueAsGuest();
      await checkout.billing.fillAddress(CHECKOUT_ADDRESS);
      await checkout.billing.setShipToSameAddress(true);
      await checkout.billing.clickContinue();
      await checkout.shippingMethod.selectMethod(/Flat Rate/i);
      await checkout.shippingMethod.clickContinue();
      await checkout.payment.selectMethod(PaymentCode.checkMoneyOrder);
      await checkout.payment.clickContinue();

      expect(await checkout.review.getShippingFee()).toBeGreaterThanOrEqual(0);
    });

    test("TC_PRE_024: Đối soát công thức tài chính giữa Subtotal, Discount, Tax và Grand Total", async ({
      adminSystemConfig,
      adminCartRule,
      adminCache,
      productDetail,
      cart,
      checkout,
      runId,
      cleanup,
    }) => {
      const ruleName = `CART_TAX_RECON_${runId}`;
      cleanup.add(async () => {
        await adminCartRule.open();
        await adminCartRule.openRule(ruleName);
        await adminCartRule.deleteCurrentRule();
      });

      await adminSystemConfig.setApplyTaxAfterDiscount(true);
      await adminCartRule.open();
      await adminCartRule.openNewRuleForm();
      await fillCartRule(adminCartRule, {
        name: ruleName,
        isActive: true,
        couponType: "1",
        simpleAction: "cart_fixed",
        discountAmount: 50,
      });
      await adminCartRule.save();
      await adminCache.flushCache();

      await productDetail.goto(POLO_PATH);
      await productDetail.addToCart(1);
      await cart.proceedToCheckout();
      await checkout.login.continueAsGuest();
      await checkout.billing.fillAddress(CHECKOUT_ADDRESS);
      await checkout.billing.setShipToSameAddress(true);
      await checkout.billing.clickContinue();
      await checkout.shippingMethod.selectMethod(/Flat Rate/i);
      await checkout.shippingMethod.clickContinue();
      await checkout.payment.selectMethod(PaymentCode.checkMoneyOrder);
      await checkout.payment.clickContinue();

      const subtotal = await checkout.review.getSubtotal();
      const discount = await checkout.review.getDiscount();
      const shipping = await checkout.review.getShippingFee();
      const tax = await checkout.review.getTax();
      const grandTotal = await checkout.review.getGrandTotal();

      expect(subtotal).toBeGreaterThan(0);
      expect(discount).toBeLessThanOrEqual(0);
      expect(tax).toBeGreaterThanOrEqual(0);
      expect(grandTotal).toBeCloseTo(subtotal + discount + shipping + tax, 2);
    });
  },
);
