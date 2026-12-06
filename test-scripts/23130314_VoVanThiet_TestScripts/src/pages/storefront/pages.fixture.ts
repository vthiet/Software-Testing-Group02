import { test as base } from "@playwright/test";
import {
  AdminCachePage,
  AdminCategoryPage,
  AdminLoginPage,
  AdminProductGridPage,
  StorefrontCategoryPage,
  UrlRoutingHelper,
} from "@/pages";

type Pages = {
  adminLogin: AdminLoginPage;
  adminCategory: AdminCategoryPage;
  adminProducts: AdminProductGridPage;
  adminCache: AdminCachePage;
  storefront: StorefrontCategoryPage;
  routing: UrlRoutingHelper;
};

export const test = base.extend<Pages>({
  adminLogin: async ({ page }, use) => use(new AdminLoginPage(page)),
  adminCategory: async ({ page }, use) => use(new AdminCategoryPage(page)),
  adminProducts: async ({ page }, use) => use(new AdminProductGridPage(page)),
  adminCache: async ({ page }, use) => use(new AdminCachePage(page)),
  storefront: async ({ page }, use) => use(new StorefrontCategoryPage(page)),
  routing: async ({ page }, use) => use(new UrlRoutingHelper(page)),
});

export { expect } from "@playwright/test";
