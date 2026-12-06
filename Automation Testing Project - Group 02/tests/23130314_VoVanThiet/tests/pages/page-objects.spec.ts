import { test, expect } from "@playwright/test";
import { AdminLoginPage } from "@/pages/admin/admin-login.page";
import { AdminCachePage } from "@/pages/admin/admin-cache.page";
import { AdminCategoryPage } from "@/pages/admin/admin-category.page";
import { AdminProductGridPage } from "@/pages/admin/admin-product-grid.page";
import { CategoryProductsTab } from "@/pages/admin/category-products-tab.component";
import { StorefrontLoginPage } from "@/pages/storefront/storefront-login.page";
import { StorefrontRegisterPage } from "@/pages/storefront/storefront-register.page";
import { HeaderMenu } from "@/pages/storefront/header-menu.component";
import { StorefrontCategoryPage } from "@/pages/storefront/storefront-category.page";

/**
 * Fast contract checks for POM selectors and browser interactions. These run
 * against controlled markup so they do not need a live Maho installation.
 */
test.describe("Page object contracts", { tag: "@page-object" }, () => {
  test("storefront login exposes and uses its form fields", async ({
    page,
  }) => {
    await page.setContent(`<label for="tab-login">Login</label>
      <input id="email"><input id="pass" type="password">
      <label><input id="remember_mebQMfATiqgS" type="checkbox">Remember Me</label>
      <button type="button">Login</button>`);
    const login = new StorefrontLoginPage(page);

    await login.selectLoginTab();
    await login.login({
      email: "user@example.test",
      password: "secret",
      rememberMe: true,
    });

    await expect(page.locator("#email")).toHaveValue("user@example.test");
    await expect(page.locator("#pass")).toHaveValue("secret");
    await expect(page.locator("#remember_mebQMfATiqgS")).toBeChecked();
  });

  test("storefront registration fields, optional newsletter value, and submit", async ({
    page,
  }) => {
    await page.setContent(`<label for="tab-register">Register</label>
      <input id="firstname"><input id="lastname"><input id="email_address_register">
      <input id="is_subscribed_register" type="checkbox"><input id="password_register" type="password">
      <input id="confirmation_register" type="password"><button type="button">Register</button>`);
    const register = new StorefrontRegisterPage(page);
    const data = {
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.test",
      password: "secret123",
      confirmPassword: "secret123",
      subscribeNewsletter: true,
    };

    await register.selectRegisterTab();
    await register.fillForm(data);
    await register.registerButton.click();

    await expect(register.firstNameInput).toHaveValue(data.firstName);
    await expect(register.lastNameInput).toHaveValue(data.lastName);
    await expect(register.emailInput).toHaveValue(data.email);
    await expect(register.passwordInput).toHaveValue(data.password);
    await expect(register.confirmPasswordInput).toHaveValue(
      data.confirmPassword,
    );
    await expect(register.signUpNewsletterCheckbox).toBeChecked();
    await register.fillForm({ ...data, subscribeNewsletter: false });
    await expect(register.signUpNewsletterCheckbox).not.toBeChecked();
  });

  test("Maho admin login fills credentials and submits", async ({ page }) => {
    await page.setContent(`<input id="username"><input id="login" type="password">
      <button type="submit">Login</button><ul id="nav"><li>Catalog</li></ul>`);
    const login = new AdminLoginPage(page);
    login.goto = async () => {};
    await login.login("admin", "secret");
    await expect(page.locator("#username")).toHaveValue("admin");
    await expect(page.locator("#login")).toHaveValue("secret");
  });

  test("header menu locators and category navigation methods use the expected hierarchy", async ({
    page,
  }) => {
    await page.setContent(`<nav id="nav"><ul>
      <li class="level0"><a href="#root">Root</a><ul><li><a href="#child">Child</a>
        <ul><li><a href="#leaf">Leaf</a></li></ul></li></ul></li>
      <li class="level0"><a href="#other">Other</a></li></ul></nav>`);
    const menu = new HeaderMenu(page);

    await expect(menu.topItem("Root")).toBeVisible();
    await menu.expectTopLevelVisible("Root");
    await menu.expectInMenu("Leaf");
    await menu.expectNotInMenu("Missing");
    await menu.expectNestedHierarchy("Root", "Child", "Leaf");
    await menu.expectChildUnder("Root", "Child");
    expect(await menu.getChildNames("Root")).toEqual(["Child"]);
    await menu.openCategory("Leaf");
    await expect(page).toHaveURL(/#leaf$/);
  });

  test("storefront category selectors and response assertions cover product and empty states", async ({
    page,
  }) => {
    await page.setContent(`<h1 class="category-title">Audio</h1><div class="category-description">Speakers</div>
      <ul class="products-grid"><li class="item"><a class="product-name">Speaker One</a></li>
      <li class="item"><a class="product-name">Speaker Two</a></li></ul>`);
    const category = new StorefrontCategoryPage(page);
    await category.expectTitle("Audio");
    await category.expectDescription("Speakers");
    await category.expectProductCount(2);
    await category.expectProductVisible("Speaker One");
    await category.expectProductNotVisible("Missing");
    await category.expectOk({ status: () => 200 } as never);
    await category.expectNotFound({ status: () => 404 } as never);

    await page.setContent('<h1>Empty</h1><p class="note-msg">Nothing here</p>');
    await category.expectEmptyState("Nothing here");
  });

  test("admin category form getters and field setters map every form field", async ({
    page,
  }) => {
    await page.setContent(`<div id="tree-div"><ul class="maho-tree"><li data-text="Audio"><details open=""><summary><label><span>Audio</span></label></summary></details></li></ul></div>
      <a id="category_info_tabs_group_4" title="General Information">General Information</a>
      <button title="Add Root Category" type="button"></button><button title="Add Subcategory" type="button"></button>
      <button title="Save Category" type="button"></button><button title="Delete Category" type="button"></button>
      <input name="general[name]" value="Audio"><select name="general[is_active]"><option value="1">Yes</option><option value="0">No</option></select>
      <select name="general[include_in_menu]"><option value="1">Yes</option><option value="0">No</option></select>
      <input name="general[url_key]"><input name="general[url_key_create_redirect]" type="checkbox">
      <textarea name="general[description]"></textarea>
      <div id="loading-mask" style="display:none"></div><div id="messages"><ul><li class="success-msg">The category has been saved.</li><li class="error-msg">Invalid value</li></ul></div>`);
    const category = new AdminCategoryPage(page);

    await category.fillForm({
      name: "Speakers",
      isActive: false,
      includeInMenu: true,
      urlKey: "speakers",
      createPermanentRedirect: true,
      description: "Audio products",
    });
    expect(await category.getName()).toBe("Speakers");
    expect(await category.getUrlKey()).toBe("speakers");
    await category.expectPositionIsSystemManaged();
    expect(await category.isActiveValue()).toBe(false);
    await category.expectSuccess();
    await category.expectErrorMessage("Invalid value");
    await category.expectCategoryInTree("Audio");
    await category.expectCategoryNotInTree("Unknown");
    await expect(
      page.locator('input[name="general[url_key_create_redirect]"]'),
    ).toBeChecked();
    await expect(
      page.locator('textarea[name="general[description]"]'),
    ).toHaveValue("Audio products");
  });

  test("category products tab filters and toggles product links", async ({
    page,
  }) => {
    await page.setContent(`<a id="category_info_tabs_products" title="Category Products">Category Products</a>
      <div id="catalog_category_products_grid"><select name="in_category"><option value="">Any</option><option value="1">Yes</option><option value="0">No</option></select>
      <input name="sku"><button type="button">Search</button><table><tbody><tr><td>SKU-1 Speaker One</td><td><input type="checkbox" checked></td></tr>
      <tr><td>SKU-2 Speaker Two</td><td><input type="checkbox"></td></tr></tbody></table></div>
      <div id="loading-mask" style="display:none"></div>`);
    const products = new CategoryProductsTab(page);
    await products.open();
    await products.filterBySku("SKU-1");
    await products.setInCategoryFilter("no");
    await products.setProductLinked("SKU-2", true);
    await products.expectProductLinked("SKU-2");
    await products.unlinkProducts(["SKU-1"]);
    await products.expectProductLinked("SKU-1", false);
    await products.linkProducts(["SKU-2"]);
  });

  test("admin product grid filters by SKU and finds the matching product", async ({
    page,
  }) => {
    await page.setContent(`<ul id="nav"><li><a>Catalog</a><ul><li><a href="#products">Manage Products</a></li></ul></li></ul>
      <div id="productGrid"><input name="sku"><button type="button">Search</button>
      <table><tbody><tr><td>SKU-1</td><td>Speaker One</td></tr></tbody></table></div>`);
    const grid = new AdminProductGridPage(page);
    await grid.searchBySku("SKU-1");
    await grid.expectProductExists("SKU-1", "Speaker One");
  });

  test("admin cache page navigates through the menu and flushes cache", async ({
    page,
  }) => {
    await page.setContent(`<ul id="nav"><li><a>System</a><ul><li><a href="#cache">Cache Management</a></li></ul></li></ul>
      <button type="button">Flush Cache</button><div id="messages"><ul><li class="success-msg"></li></ul></div>
      <script>document.querySelector('button').onclick = () => document.querySelector('.success-msg').textContent = 'Cache flushed'</script>`);
    const cache = new AdminCachePage(page);
    await cache.flushCache();
    await expect(page.locator(".success-msg")).toContainText("flushed");
  });
});
