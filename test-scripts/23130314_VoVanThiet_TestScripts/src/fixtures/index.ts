import { test as base, type Page } from "@playwright/test";
import {
  AdminCachePage,
  AdminCartPriceRulePage,
  AdminCatalogPriceRulePage,
  AdminCategoryPage,
  AdminIndexManagementPage,
  AdminLoginPage,
  AdminOrderGridPage,
  AdminProductGridPage,
  AdminSystemConfigPage,
  CartPage,
  CheckoutSuccessPage,
  OnePageCheckoutPage,
  OrderHistoryPage,
  ProductDetailPage,
  StorefrontCategoryPage,
  StorefrontLoginPage,
  UrlRoutingHelper,
  type CategoryFormData,
} from "@/pages";

type Cleanup = { add: (fn: () => Promise<void>) => void };

export type CategoryNode = { name: string; urlKey?: string; urlPath?: string };
export type CategoryTree = { root: CategoryNode; child: CategoryNode; leaf: CategoryNode };

export const test = base.extend<{
  runId: string;
  cleanup: Cleanup;
  adminPage: Page;
  adminLogin: AdminLoginPage;
  adminCategory: AdminCategoryPage;
  adminCache: AdminCachePage;
  adminCatalogRule: AdminCatalogPriceRulePage;
  adminCartRule: AdminCartPriceRulePage;
  adminIndex: AdminIndexManagementPage;
  adminProducts: AdminProductGridPage;
  adminOrderGrid: AdminOrderGridPage;
  adminSystemConfig: AdminSystemConfigPage;
  storefront: StorefrontCategoryPage;
  storefrontLogin: StorefrontLoginPage;
  productDetail: ProductDetailPage;
  cart: CartPage;
  checkout: OnePageCheckoutPage;
  checkoutSuccess: CheckoutSuccessPage;
  orderHistory: OrderHistoryPage;
  routing: UrlRoutingHelper;
  categoryTree: CategoryTree;
}>({
  // eslint-disable-next-line no-empty-pattern
  runId: async ({}, use, info) => {
    await use(`${info.workerIndex}-${info.retry}-${info.testId.slice(-8)}-${Date.now().toString(36)}`);
  },
  // eslint-disable-next-line no-empty-pattern
  cleanup: async ({}, use) => {
    const tasks: Array<() => Promise<void>> = [];
    await use({ add: (fn) => void tasks.push(fn) });
    for (const fn of tasks.reverse()) {
      try { await fn(); } catch (e) { console.warn("cleanup failed", e); }
    }
  },
  adminPage: async ({ browser }, use) => {
    // Use a fresh browser session for each test. Maho keeps the selected
    // category in the admin session, so copying one storageState to parallel
    // tests can make category edits and tree moves operate on another test's
    // current category.
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    const dashboardPath = process.env.MAHO_ADMIN_DASHBOARD_PATH ?? process.env.MAHO_ADMIN_PATH ?? "/admin";
    await page.goto(dashboardPath);
    if (!(await page.locator("#nav").isVisible().catch(() => false))) {
      const login = new AdminLoginPage(page);
      await login.login(
        process.env.MAHO_ADMIN_USER ?? process.env.MAHO_ADMIN_USERNAME ?? "demo",
        process.env.MAHO_ADMIN_PASS ?? process.env.MAHO_ADMIN_PASSWORD ?? "demo1234demo1234",
      );
    }
    await use(page);
    await ctx.close();
  },
  adminLogin: async ({ page }, use) => use(new AdminLoginPage(page)),
  adminCategory: async ({ adminPage }, use) => use(new AdminCategoryPage(adminPage)),
  adminCache: async ({ adminPage }, use) => use(new AdminCachePage(adminPage)),
  adminCatalogRule: async ({ adminPage }, use) => use(new AdminCatalogPriceRulePage(adminPage)),
  adminCartRule: async ({ adminPage }, use) => use(new AdminCartPriceRulePage(adminPage)),
  adminIndex: async ({ adminPage }, use) => use(new AdminIndexManagementPage(adminPage)),
  adminProducts: async ({ adminPage }, use) => use(new AdminProductGridPage(adminPage)),
  adminOrderGrid: async ({ adminPage }, use) => use(new AdminOrderGridPage(adminPage)),
  adminSystemConfig: async ({ adminPage }, use) => use(new AdminSystemConfigPage(adminPage)),
  storefront: async ({ page }, use) => use(new StorefrontCategoryPage(page)),
  storefrontLogin: async ({ page }, use) => use(new StorefrontLoginPage(page)),
  productDetail: async ({ page }, use) => use(new ProductDetailPage(page)),
  cart: async ({ page }, use) => use(new CartPage(page)),
  checkout: async ({ page }, use) => use(new OnePageCheckoutPage(page)),
  checkoutSuccess: async ({ page }, use) => use(new CheckoutSuccessPage(page)),
  orderHistory: async ({ page }, use) => use(new OrderHistoryPage(page)),
  routing: async ({ page }, use) => use(new UrlRoutingHelper(page)),
  categoryTree: async ({ adminCategory, adminCache, runId, cleanup }, use) => {
    await adminCategory.open();
    const create = async (parentName: string, data: CategoryFormData): Promise<CategoryNode> => {
      const category: CategoryNode = { name: data.name ?? "" };
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(category.name)) {
          await adminCategory.deleteCategory(category.name);
        }
      });
      await adminCategory.createSubcategory(parentName, data);
      category.urlKey = await adminCategory.getUrlKey().catch(() => undefined);
      return category;
    };
    const root = await create("Default Category", { name: `Root-${runId}`, isActive: true, includeInMenu: true });
    const child = await create(root.name, { name: `Child-${runId}`, isActive: true, includeInMenu: true });
    const leaf = await create(child.name, { name: `Leaf-${runId}`, isActive: true, includeInMenu: true });
    // Category rewrites use the full path through ancestors, not only the leaf URL key.
    root.urlPath = root.urlKey;
    child.urlPath = [root.urlKey, child.urlKey].filter(Boolean).join("/");
    leaf.urlPath = [root.urlKey, child.urlKey, leaf.urlKey].filter(Boolean).join("/");
    await adminCache.flushCache();
    await use({ root, child, leaf });
  },
});

export { expect } from "@playwright/test";
