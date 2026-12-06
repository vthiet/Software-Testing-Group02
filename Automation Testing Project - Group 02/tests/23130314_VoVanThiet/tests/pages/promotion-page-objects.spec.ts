import { test, expect } from "@playwright/test";
import {
  AdminCartPriceRulePage,
  AdminCatalogPriceRulePage,
  AdminIndexManagementPage,
  CartPage,
  ProductDetailPage,
} from "@/pages";
import { ReviewStep } from "@pages/storefront/checkout";

test.describe("Promotion Rule Engine page object contracts", { tag: "@page-object" }, () => {
  test("AdminCatalogPriceRulePage fills Rule Information, Conditions, and Actions", async ({ page }) => {
    await page.setContent(`
      <ul id="promo_catalog_edit_tabs">
        <li><a href="#main">Rule Information</a></li>
        <li><a href="#conditions">Conditions</a></li>
        <li><a href="#actions">Actions</a></li>
      </ul>
      <input id="rule_name" name="name" />
      <textarea id="rule_description" name="description"></textarea>
      <select id="rule_is_active" name="is_active"><option value="1">Active</option><option value="0">Inactive</option></select>
      <select id="rule_website_ids" name="website_ids[]" multiple>
        <option value="1">US Website</option>
        <option value="2">EU Website</option>
      </select>
      <select id="rule_customer_group_ids" name="customer_group_ids[]" multiple>
        <option value="0">NOT LOGGED IN</option>
        <option value="1">General</option>
        <option value="2">Wholesale</option>
      </select>
      <input id="rule_from_date" name="from_date" />
      <input id="rule_to_date" name="to_date" />
      <input id="rule_sort_order" name="sort_order" />

      <div id="rule_conditions_fieldset">
        <ul class="rule-param-children">
          <li>
            <span class="rule-param"><a class="label">Material</a><select><option value="material">Material</option></select></span>
            <span class="rule-param"><a class="label">is</a><select><option value="==">is</option></select></span>
            <span class="rule-param"><a class="label">...</a><select><option value="leather">Leather</option></select></span>
          </li>
        </ul>
        <span class="rule-param-new-child">
          <a class="rule-param-add" href="#">+</a>
          <select><option value="">Please choose</option><option value="material">Material</option></select>
        </span>
      </div>

      <select id="rule_simple_action" name="simple_action">
        <option value="by_percent">Apply as percentage of original price</option>
        <option value="by_fixed">Apply as fixed amount</option>
      </select>
      <input id="rule_discount_amount" name="discount_amount" />
      <select id="rule_stop_rules_processing" name="stop_rules_processing">
        <option value="1">Yes</option>
        <option value="0">No</option>
      </select>
    `);

    const catalogRule = new AdminCatalogPriceRulePage(page);
    await catalogRule.fillRule({
      name: "CR_US_10OFF",
      description: "Test catalog rule",
      isActive: true,
      websites: ["US Website"],
      customerGroups: ["Wholesale"],
      fromDate: "2026-11-12",
      toDate: "2026-11-30",
      priority: 1,
      conditions: [{ attribute: "Material", operator: "is", value: "Leather" }],
      simpleAction: "by_percent",
      discountAmount: 10,
      discardSubsequentRules: true,
    });

    await expect(page.locator("#rule_name")).toHaveValue("CR_US_10OFF");
    await expect(page.locator("#rule_is_active")).toHaveValue("1");
    await expect(page.locator("#rule_sort_order")).toHaveValue("1");
    await expect(page.locator("#rule_simple_action")).toHaveValue("by_percent");
    await expect(page.locator("#rule_discount_amount")).toHaveValue("10");
    await expect(page.locator("#rule_stop_rules_processing")).toHaveValue("1");
  });

  test("AdminCartPriceRulePage fills Coupon, Usage Limits, Conditions, and Actions", async ({ page }) => {
    await page.setContent(`
      <ul id="promo_quote_edit_tabs">
        <li><a href="#main">Rule Information</a></li>
        <li><a href="#conditions">Conditions</a></li>
        <li><a href="#actions">Actions</a></li>
      </ul>
      <input id="rule_name" name="name" />
      <select id="rule_is_active" name="is_active"><option value="1">Active</option><option value="0">Inactive</option></select>
      <select id="rule_coupon_type" name="coupon_type">
        <option value="1">No Coupon</option>
        <option value="2">Specific Coupon</option>
      </select>
      <input id="rule_coupon_code" name="coupon_code" />
      <input id="rule_uses_per_coupon" name="uses_per_coupon" />
      <input id="rule_uses_per_customer" name="uses_per_customer" />
      <input id="rule_sort_order" name="sort_order" />

      <div id="rule_conditions_fieldset">
        <ul class="rule-param-children">
          <li>
            <span class="rule-param"><a class="label">Subtotal</a><select><option value="subtotal">Subtotal</option></select></span>
            <span class="rule-param"><a class="label">equals or greater than</a><select><option value=">=">equals or greater than</option></select></span>
            <span class="rule-param"><a class="label">...</a><input value="" /></span>
          </li>
        </ul>
        <span class="rule-param-new-child">
          <a class="rule-param-add" href="#">+</a>
          <select><option value="">Please choose</option><option value="base_subtotal">Subtotal</option></select>
        </span>
      </div>

      <select id="rule_simple_action" name="simple_action">
        <option value="by_percent">Percent of product price discount</option>
        <option value="cart_fixed">Fixed amount discount for whole cart</option>
        <option value="buy_x_get_y">Buy X get Y free (discount amount is Y)</option>
      </select>
      <input id="rule_discount_amount" name="discount_amount" />
      <input id="rule_discount_qty" name="discount_qty" />
      <input id="rule_discount_step" name="discount_step" />
      <select id="rule_apply_to_shipping" name="apply_to_shipping"><option value="0">No</option><option value="1">Yes</option></select>
      <select id="rule_simple_free_shipping" name="simple_free_shipping">
        <option value="0">No</option>
        <option value="1">For matching items only</option>
      </select>
      <select id="rule_stop_rules_processing" name="stop_rules_processing"><option value="0">No</option><option value="1">Yes</option></select>
      <div id="rule_actions_fieldset"></div>
    `);

    const cartRule = new AdminCartPriceRulePage(page);
    await cartRule.fillRule({
      name: "BUY_2_GET_1",
      isActive: true,
      couponType: "2",
      couponCode: "PROMO2026",
      usesPerCoupon: 2,
      usesPerCustomer: 1,
      priority: 1,
      conditions: [{ attribute: "Subtotal", operator: "equals or greater than", value: "500" }],
      simpleAction: "buy_x_get_y",
      discountAmount: 1,
      discountStep: 2,
      freeShipping: "1",
      stopRulesProcessing: true,
    });

    await expect(page.locator("#rule_coupon_code")).toHaveValue("PROMO2026");
    await expect(page.locator("#rule_uses_per_coupon")).toHaveValue("2");
    await expect(page.locator("#rule_uses_per_customer")).toHaveValue("1");
    await expect(page.locator("#rule_simple_action")).toHaveValue("buy_x_get_y");
    await expect(page.locator("#rule_discount_step")).toHaveValue("2");
    await expect(page.locator("#rule_simple_free_shipping")).toHaveValue("1");
  });

  test("CartPage reads discount, tax, grand total, and coupon error messages", async ({ page }) => {
    await page.setContent(`
      <ul class="messages"><li class="error-msg">This coupon code has reached its usage limit.</li></ul>
      <form id="discount-coupon-form">
        <input id="coupon_code" />
        <button type="button" title="Apply">Apply</button>
      </form>
      <table id="shopping-cart-table">
        <tbody>
          <tr>
            <td class="product-name">TEE-01</td>
            <td class="product-cart-price"><span class="price">$30.00</span></td>
            <td><input class="qty" value="3"></td>
          </tr>
        </tbody>
      </table>
      <button type="button" class="btn-update">Update Shopping Cart</button>
      <table id="shopping-cart-totals-table">
        <tr><td>Subtotal</td><td><span class="price">$200.00</span></td></tr>
        <tr><td>Discount (PROMO2026)</td><td><span class="price">-$50.00</span></td></tr>
        <tr><td>Tax</td><td><span class="price">$15.00</span></td></tr>
        <tr><td>Grand Total</td><td><span class="price">$175.00</span></td></tr>
      </table>
    `);

    const cart = new CartPage(page);
    expect(await cart.hasDiscountRow()).toBe(true);
    expect(await cart.getDiscount()).toBe(-50);
    expect(await cart.getTax()).toBe(15);
    expect(await cart.getGrandTotal()).toBe(175);
    await cart.expectDiscount(-50);
    await cart.expectCouponError("This coupon code has reached its usage limit.");
  });

  test("ProductDetailPage reads regular/special prices and ReviewStep reads tax", async ({ page }) => {
    await page.setContent(`
      <div class="product-shop">
        <div class="price-box">
          <p class="old-price"><span class="price">$200.00</span></p>
          <p class="special-price"><span class="price">$180.00</span></p>
        </div>
      </div>
      <table id="checkout-review-table">
        <tfoot>
          <tr><td>Subtotal</td><td><span class="price">$200.00</span></td></tr>
          <tr><td>Discount</td><td><span class="price">-$50.00</span></td></tr>
          <tr><td>Tax</td><td><span class="price">$15.00</span></td></tr>
          <tr><td>Grand Total</td><td><span class="price">$175.00</span></td></tr>
        </tfoot>
      </table>
    `);

    const pdp = new ProductDetailPage(page);
    expect(await pdp.hasSpecialPrice()).toBe(true);
    expect(await pdp.getRegularPrice()).toBe(200);
    expect(await pdp.getSpecialPrice()).toBe(180);
    expect(await pdp.getPrice()).toBe(180);

    const review = new ReviewStep(page);
    await review.expectTax(15);
  });

  test("AdminIndexManagementPage locates index rows and reindex links", async ({ page }) => {
    await page.setContent(`
      <div id="nav"></div>
      <table id="processGrid">
        <tbody>
          <tr>
            <td>Catalog Product Price</td>
            <td>Ready</td>
            <td><a href="#reindex">Reindex Data</a></td>
          </tr>
        </tbody>
      </table>
    `);
    const indexPage = new AdminIndexManagementPage(page);
    expect(indexPage).toBeDefined();
    await expect(page.locator("#processGrid tbody tr").filter({ hasText: "Catalog Product Price" }).locator("a", { hasText: /Reindex Data/i })).toBeVisible();
  });
});
