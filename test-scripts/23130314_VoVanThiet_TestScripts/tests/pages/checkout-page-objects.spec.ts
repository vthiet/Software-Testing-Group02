import { test, expect } from "@playwright/test";
import {
  AdminOrderGridPage,
  CartPage,
  OnePageCheckoutPage,
  OrderHistoryPage,
  PaymentCode,
} from "@/pages";
import { parseMoney } from "@utils/money";

/**
 * Fast contract checks for checkout, cart, order history, and admin order grid POMs.
 */
test.describe("Checkout page object contracts", { tag: "@page-object" }, () => {
  test("parseMoney handles currency, commas, and negative values", () => {
    expect(parseMoney("$1,200.50")).toBe(1200.5);
    expect(parseMoney("-$40.00")).toBe(-40);
    expect(parseMoney("$-40.00")).toBe(-40);
  });

  test("cart page reads unit price, qty, subtotal, and empty state", async ({
    page,
  }) => {
    await page.setContent(`
      <table id="shopping-cart-table">
        <tbody>
          <tr>
            <td class="product-name">POLO-PARENT-01</td>
            <td class="product-cart-price"><span class="price">$200.00</span></td>
            <td><input class="qty" value="2"></td>
          </tr>
        </tbody>
      </table>
      <table id="shopping-cart-totals-table">
        <tr><td>Subtotal</td><td><span class="price">$400.00</span></td></tr>
      </table>
      <div class="cart-empty" style="display:none">Your shopping cart is empty.</div>
      <button class="btn-proceed-checkout" type="button">Proceed to Checkout</button>
    `);

    const cart = new CartPage(page);
    await cart.expectHasItem("POLO-PARENT-01");
    expect(await cart.getUnitPrice("POLO-PARENT-01")).toBe(200);
    expect(await cart.getQty("POLO-PARENT-01")).toBe(2);
    expect(await cart.getSubtotal()).toBe(400);
    expect(await cart.getItemNames()).toEqual(["POLO-PARENT-01"]);
  });

  test("one-page checkout steps fill billing, shipping, payment, and review", async ({
    page,
  }) => {
    await page.setContent(`
      <ol class="opc">
        <li id="opc-login" class="section active">
          <div id="checkout-step-login">
            <input type="radio" id="login:guest" name="checkout_method" value="guest">
            <button id="onepage-guest-register-button" type="button">Continue</button>
          </div>
        </li>
        <li id="opc-billing" class="section active">
          <div id="checkout-step-billing">
            <input id="billing:email"><input id="billing:firstname"><input id="billing:lastname">
            <input id="billing:street1"><input id="billing:city"><input id="billing:postcode">
            <input id="billing:telephone">
            <select id="billing:country_id"><option value="VN">Vietnam</option><option value="US">United States</option></select>
            <input type="radio" id="billing:use_for_shipping_yes" name="billing[use_for_shipping]" value="1">
            <input type="radio" id="billing:use_for_shipping_no" name="billing[use_for_shipping]" value="0">
            <div id="billing-buttons-container"><button type="button">Continue</button></div>
          </div>
        </li>
        <li id="opc-shipping_method" class="section">
          <div id="checkout-step-shipping_method" style="display:none">
            <dl><dd><input type="radio" name="shipping_method" id="s_method_flatrate" value="flatrate_flatrate"><label for="s_method_flatrate">Flat Rate - Fixed $10.00</label></dd></dl>
            <div id="shipping-method-buttons-container"><button type="button">Continue</button></div>
          </div>
        </li>
        <li id="opc-payment" class="section">
          <div id="checkout-step-payment" style="display:none">
            <input type="radio" name="payment[method]" value="cashondelivery">
            <div id="payment-buttons-container"><button type="button">Continue</button></div>
          </div>
        </li>
        <li id="opc-review" class="section active">
          <div id="checkout-step-review">
            <table id="checkout-review-table">
              <tbody><tr><td>POLO-PARENT-01</td><td class="a-right"><span class="price">$200.00</span></td><td class="a-center">2</td></tr></tbody>
              <tfoot>
                <tr><td>Subtotal</td><td><span class="price">$400.00</span></td></tr>
                <tr><td>Shipping & Handling</td><td><span class="price">$10.00</span></td></tr>
                <tr><td>Discount</td><td><span class="price">-$40.00</span></td></tr>
                <tr><td>Grand Total</td><td><span class="price">$370.00</span></td></tr>
              </tfoot>
            </table>
            <div id="review-buttons-container"><button class="btn-checkout" type="button">Place Order</button></div>
          </div>
        </li>
      </ol>
    `);

    const checkout = new OnePageCheckoutPage(page);
    await checkout.billing.fillAddress({
      firstName: "John",
      lastName: "Doe",
      email: "john.doe@example.com",
      street: "123 Main Street",
      city: "Ho Chi Minh",
      postcode: "700000",
      country: "Vietnam",
      telephone: "0901234567",
    });
    await checkout.billing.setShipToSameAddress(true);
    await checkout.billing.expectShipToSameAddressSelected(true);
    await checkout.billing.form.expectValuesMatch({
      firstName: "John",
      lastName: "Doe",
      email: "john.doe@example.com",
      street: "123 Main Street",
      city: "Ho Chi Minh",
      postcode: "700000",
      telephone: "0901234567",
    });

    expect(await checkout.payment.getAvailableMethodCodes()).toEqual([
      PaymentCode.cashOnDelivery,
    ]);
    await checkout.payment.expectMethodAbsent(PaymentCode.checkMoneyOrder);

    expect(await checkout.review.getItemUnitPrice("POLO-PARENT-01")).toBe(200);
    expect(await checkout.review.getItemQty("POLO-PARENT-01")).toBe(2);
    expect(await checkout.review.getSubtotal()).toBe(400);
    expect(await checkout.review.getShippingFee()).toBe(10);
    await checkout.review.expectDiscountRow(-40);
    await checkout.review.expectGrandTotal(370);
  });

  test("order history and admin order grid read order rows", async ({
    page,
  }) => {
    await page.setContent(`
      <table id="my-orders-table">
        <tbody>
          <tr><td class="number">100000189</td><td>$370.00</td></tr>
        </tbody>
      </table>
      <ul id="nav"><li><a>Sales</a><ul><li><a href="#orders">Orders</a></li></ul></li></ul>
      <div id="sales_order_grid">
        <input name="real_order_id"><input name="customer_email">
        <button type="button">Search</button>
        <table><tbody><tr><td>100000189</td><td>john.doe@example.com</td></tr></tbody></table>
      </div>
      <div id="loading-mask" style="display:none"></div>
    `);

    const history = new OrderHistoryPage(page);
    await history.expectOrderCount(1);
    expect(await history.getOrderNumbers()).toEqual(["100000189"]);

    const adminOrders = new AdminOrderGridPage(page);
    await adminOrders.open();
    await adminOrders.filterByIncrementId("100000189");
    await adminOrders.expectRowCount(1);
  });
});
