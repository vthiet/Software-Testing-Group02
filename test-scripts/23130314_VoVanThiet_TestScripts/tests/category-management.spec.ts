import { test, expect } from "@/fixtures";

/**
 * Category lifecycle coverage mapped to docs/quan-li-cay-thu-muc.md (28 TCs).
 * Uses the refactored POMs from src/pages/admin and src/pages/storefront.
 */
test.describe("Quản lý cây danh mục", { tag: ["@catalog", "@admin"] }, () => {
  // Category operations share mutable Admin session/tree state and the same
  // storefront navigation cache. Do not run these mutations concurrently.
  test.describe.configure({ lock: "maho-category-tree" });

  test.describe("Suite 1: Tạo mới danh mục & Kiểm soát nhập liệu", () => {
    test("TC_CAT_001 tạo thành công danh mục gốc mức cấp 1", async ({
      adminCategory,
      runId,
      cleanup,
    }) => {
      const name = `Electronics-${runId}`;
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(name))
          await adminCategory.deleteCategory(name);
      });

      await adminCategory.open();
      await adminCategory.createRootCategory({ name, isActive: true });
      await adminCategory.expectCategoryInTree(name);
      await adminCategory.expectRootLevel(name);
    });

    test("TC_CAT_002 tạo danh mục con mức cấp 2 dưới danh mục gốc", async ({
      adminCategory,
      categoryTree,
      runId,
      cleanup,
    }) => {
      const name = `Computers-${runId}`;
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(name))
          await adminCategory.deleteCategory(name);
      });

      await adminCategory.open();
      await adminCategory.createSubcategory(categoryTree.root.name, {
        name,
        isActive: true,
      });
      await adminCategory.expectDirectChild(categoryTree.root.name, name);
    });

    test("TC_CAT_003 tạo danh mục chứa ký tự đặc biệt và độ dài tối đa", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
      runId,
      cleanup,
    }) => {
      const name = `Phones & Gadgets - 50% Off! (${runId}) @#$`;
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(name))
          await adminCategory.deleteCategory(name);
      });

      await adminCategory.open();
      await adminCategory.createSubcategory(categoryTree.root.name, {
        name,
        isActive: true,
        includeInMenu: true,
      });
      expect(await adminCategory.getName()).toBe(name);

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.expectInMenu(name);
    });

    test("TC_CAT_004 kiểm tra xác thực lỗi khi để trống tên danh mục", async ({
      adminCategory,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.clickAddSubcategory(categoryTree.root.name);
      await adminCategory.fillForm({ name: "" });
      await adminCategory.save();
      await adminCategory.expectNameRequiredError();
    });
  });

  test.describe("Suite 2: Cấu trúc phân cấp & Tái cấu trúc cây", () => {
    test("TC_CAT_005 kiểm tra hiển thị cấu hình phân cấp danh mục 3 cấp trên Storefront", async ({
      storefront,
      categoryTree,
    }) => {
      await storefront.goHome();
      await storefront.menu.expectNestedHierarchy(
        categoryTree.root.name,
        categoryTree.child.name,
        categoryTree.leaf.name,
      );
    });

    test("TC_CAT_006 chỉnh sửa tên và mô tả danh mục, xác minh cập nhật trên Storefront", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
      cleanup,
    }) => {
      const updatedName = `${categoryTree.leaf.name} & Theater`;
      const description = "High quality speakers and amplifiers.";
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(updatedName))
          await adminCategory.deleteCategory(updatedName);
      });

      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.leaf.name);
      await adminCategory.fillForm({ name: updatedName, description });
      await adminCategory.saveAndExpectSuccess();

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.openCategory(updatedName);
      await storefront.expectTitle(updatedName);
      await storefront.expectDescription(description);
    });

    test("TC_CAT_007 di chuyển danh mục con từ danh mục cha A sang danh mục cha B", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
      runId,
      cleanup,
    }) => {
      const otherParent = `Kitchenware-${runId}`;
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(otherParent))
          await adminCategory.deleteCategory(otherParent);
      });

      await adminCategory.open();
      await adminCategory.createSubcategory("Default Category", {
        name: otherParent,
        isActive: true,
        includeInMenu: true,
      });
      await adminCategory.dragCategoryTo(categoryTree.child.name, otherParent);

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.expectChildUnder(
        otherParent,
        categoryTree.child.name,
        1,
      );
      await storefront.menu.expectChildUnder(
        categoryTree.root.name,
        categoryTree.child.name,
        0,
      );
    });

    test("TC_CAT_008 di chuyển danh mục con cấp 2 trở thành danh mục gốc cấp 1", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.moveToRoot(
        categoryTree.child.name,
        "Default Category",
      );

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.expectTopLevelVisible(categoryTree.child.name);
    });

    test("TC_CAT_009 chặn hành vi gán danh mục cha thành con của chính danh mục con nó", async ({
      adminCategory,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.dragCategoryTo(
        categoryTree.root.name,
        categoryTree.child.name,
      );
      // Maho silently rejects circular moves; it does not render an error message.
      // Verify rejection by asserting that the original hierarchy is unchanged.
      await adminCategory.expectDirectChild(
        categoryTree.root.name,
        categoryTree.child.name,
        true,
      );
    });
  });

  test.describe("Suite 3: Sắp xếp vị trí & Trạng thái hiển thị", () => {
    test("TC_CAT_010 danh mục mới được gán position mặc định tiếp theo", async ({
      adminCategory,
      categoryTree,
      runId,
      cleanup,
    }) => {
      const name = `Furniture-${runId}`;
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(name))
          await adminCategory.deleteCategory(name);
      });

      await adminCategory.open();
      await adminCategory.createSubcategory(categoryTree.root.name, {
        name,
        isActive: true,
      });
      await adminCategory.expectDirectChild(categoryTree.root.name, name);
      const siblings = await adminCategory.getDirectChildNames(
        categoryTree.root.name,
      );
      expect(siblings[siblings.length - 1]).toBe(name);
    });

    test("TC_CAT_011 danh mục mới được xếp cuối theo position tự động", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
      runId,
      cleanup,
    }) => {
      const smartphones = `Smartphones-${runId}`;
      const tablets = `Tablets-${runId}`;
      const laptops = `Laptops-${runId}`;

      await adminCategory.open();
      for (const name of [laptops, tablets, smartphones]) {
        cleanup.add(async () => {
          if (await adminCategory.hasCategory(name))
            await adminCategory.deleteCategory(name);
        });
        await adminCategory.createSubcategory(categoryTree.root.name, {
          name,
          isActive: true,
          includeInMenu: true,
        });
      }

      await adminCache.flushCache();
      await storefront.goHome();
      const ordered = await storefront.menu.getChildNames(
        categoryTree.root.name,
      );
      expect(ordered.indexOf(laptops)).toBeLessThan(ordered.indexOf(tablets));
      expect(ordered.indexOf(tablets)).toBeLessThan(ordered.indexOf(smartphones));
    });

    test("TC_CAT_012 các danh mục cùng cấp vẫn giữ thứ tự position tự động", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
      runId,
      cleanup,
    }) => {
      const shoes = `Shoes-${runId}`;
      const socks = `Socks-${runId}`;

      await adminCategory.open();
      for (const name of [shoes, socks]) {
        cleanup.add(async () => {
          if (await adminCategory.hasCategory(name))
            await adminCategory.deleteCategory(name);
        });
        await adminCategory.createSubcategory(categoryTree.root.name, {
          name,
          isActive: true,
          includeInMenu: true,
        });
      }

      await adminCache.flushCache();
      await storefront.goHome();
      const displayed = await storefront.menu.getChildNames(
        categoryTree.root.name,
      );
      expect(displayed.indexOf(shoes)).toBeLessThan(displayed.indexOf(socks));
    });

    test("TC_CAT_013 position do hệ thống quản lý, không nhập trực tiếp trong form", async ({
      adminCategory,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.leaf.name);
      await adminCategory.expectPositionIsSystemManaged();
    });

    test("TC_CAT_014 hiển thị danh mục trên Navigation Menu khi Include in Navigation Menu = Yes", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.root.name);
      await adminCategory.fillForm({ isActive: true, includeInMenu: true });
      await adminCategory.saveAndExpectSuccess();

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.expectTopLevelVisible(categoryTree.root.name);
    });

    test("TC_CAT_015 ẩn danh mục khỏi Menu nhưng vẫn cho truy cập URL trực tiếp khi Include in Navigation Menu = No", async ({
      adminCategory,
      adminCache,
      storefront,
      routing,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.leaf.name);
      const urlPath = categoryTree.leaf.urlPath ?? slug(categoryTree.leaf.name);
      await adminCategory.fillForm({ includeInMenu: false });
      await adminCategory.saveAndExpectSuccess();

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.expectNotInMenu(categoryTree.leaf.name);

      await routing.expectStatus(storefrontPath(urlPath), 200);
      const response = await storefront.gotoByUrl(storefrontPath(urlPath));
      await storefront.expectOk(response);
      await storefront.expectTitle(categoryTree.leaf.name);
    });

    test("TC_CAT_016 vô hiệu hóa danh mục con (Is Active = No) làm ẩn khỏi Menu và chặn URL trực tiếp", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.leaf.name);
      const urlPath = categoryTree.leaf.urlPath ?? slug(categoryTree.leaf.name);
      await adminCategory.fillForm({ isActive: false });
      await adminCategory.saveAndExpectSuccess();

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.expectNotInMenu(categoryTree.leaf.name);

      const response = await storefront.gotoByUrl(storefrontPath(urlPath));
      await storefront.expectNotFound(response);
    });

    test("TC_CAT_017 ẩn nhánh khỏi Menu khi danh mục cha inactive, nhưng category con active vẫn truy cập được", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.root.name);
      await adminCategory.fillForm({ isActive: false });
      await adminCategory.saveAndExpectSuccess();

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.expectNotInMenu(categoryTree.root.name);
      await storefront.menu.expectNotInMenu(categoryTree.child.name);
      await storefront.menu.expectNotInMenu(categoryTree.leaf.name);

      // Maho checks the requested category's own is_active flag. An inactive
      // ancestor hides the branch from navigation but does not block an active leaf URL.
      const response = await storefront.gotoByUrl(
        storefrontPath(
          categoryTree.leaf.urlPath ?? slug(categoryTree.leaf.name),
        ),
      );
      await storefront.expectOk(response);
      await storefront.expectTitle(categoryTree.leaf.name);
    });

    test("TC_CAT_018 kích hoạt lại danh mục cha (Is Active = Yes) khôi phục quyền truy cập toàn bộ cây", async ({
      adminCategory,
      adminCache,
      storefront,
      routing,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.root.name);
      await adminCategory.fillForm({ isActive: false });
      await adminCategory.saveAndExpectSuccess();

      await adminCategory.fillForm({ isActive: true });
      await adminCategory.saveAndExpectSuccess();

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.expectTopLevelVisible(categoryTree.root.name);
      await storefront.menu.expectInMenu(categoryTree.child.name);
      await routing.expectStatus(
        storefrontPath(
          categoryTree.leaf.urlPath ?? slug(categoryTree.leaf.name),
        ),
        200,
      );
    });

    test("TC_CAT_019 truy cập danh mục Active nhưng chưa được gán sản phẩm nào", async ({
      storefront,
      categoryTree,
    }) => {
      const response = await storefront.gotoByUrl(
        storefrontPath(
          categoryTree.leaf.urlPath ?? slug(categoryTree.leaf.name),
        ),
      );
      await storefront.expectOk(response);
      await storefront.expectTitle(categoryTree.leaf.name);
      await storefront.expectEmptyState();
    });
  });

  test.describe("Suite 4: Định tuyến URL & SEO", () => {
    test("TC_CAT_020 tự động khởi tạo URL Key từ tên danh mục khi tạo mới", async ({
      adminCategory,
      categoryTree,
      runId,
      cleanup,
    }) => {
      const name = `Smart Home & IoT Devices ${runId}`;
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(name))
          await adminCategory.deleteCategory(name);
      });

      await adminCategory.open();
      await adminCategory.createSubcategory(categoryTree.root.name, {
        name,
        isActive: true,
      });
      expect(await adminCategory.getUrlKey()).toBe(slug(name));
    });

    test("TC_CAT_021 tự tạo URL rewrite duy nhất khi danh mục cùng cha dùng chung URL Key", async ({
      adminCategory,
      adminIndex,
      categoryTree,
      runId,
      cleanup,
    }) => {
      const existingName = `Laptops-${runId}`;
      const duplicateName = `Gaming Laptops-${runId}`;
      const dupUrlKey = `laptops-${runId}`;
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(duplicateName))
          await adminCategory.deleteCategory(duplicateName);
        if (await adminCategory.hasCategory(existingName))
          await adminCategory.deleteCategory(existingName);
      });

      await adminCategory.open();
      await adminCategory.createSubcategory(categoryTree.root.name, {
        name: existingName,
        urlKey: dupUrlKey,
        isActive: true,
      });
      await adminCategory.expectDirectChild(categoryTree.root.name, existingName);
      // The local Maho site runs indexers in real-time but can leave the URL
      // rewrite index pending; materialize the existing request path first.
      await adminIndex.reindexByName(/Catalog URL Rewrites/i);
      await adminCategory.open();

      await adminCategory.clickAddSubcategory(categoryTree.root.name);
      await adminCategory.fillForm({
        name: duplicateName,
        urlKey: dupUrlKey,
        isActive: true,
      });
      await adminCategory.saveAndExpectSuccess();
      expect(await adminCategory.getUrlKey()).toBe(dupUrlKey);
      await adminCategory.expectDirectChild(categoryTree.root.name, duplicateName);
    });

    test("TC_CAT_022 thay đổi URL Key danh mục có bật chuyển hướng vĩnh viễn 301", async ({
      adminCategory,
      adminCache,
      adminIndex,
      routing,
      categoryTree,
    }) => {
      // Ensure the old category path exists before changing its URL key so
      // Maho can record a rewrite history entry for the redirect.
      await adminIndex.reindexByName(/Catalog URL Rewrites/i);
      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.leaf.name);
      const oldKey = await adminCategory.getUrlKey();
      const newKey = `${oldKey}-new`;
      const oldUrlPath = categoryTree.leaf.urlPath ?? oldKey;
      const newUrlPath = oldUrlPath.replace(/[^/]+$/, newKey);

      await adminCategory.fillForm({
        urlKey: newKey,
        createPermanentRedirect: true,
      });
      await adminCategory.saveAndExpectSuccess();

      await adminIndex.reindexByName(/Catalog URL Rewrites/i);
      await adminCache.flushCache();
      await routing.expectPermanentRedirect(
        storefrontPath(oldUrlPath),
        storefrontPath(newUrlPath),
      );
    });

    test("TC_CAT_023 thay đổi URL Key danh mục không bật chuyển hướng (404 cho URL cũ)", async ({
      adminCategory,
      adminCache,
      storefront,
      routing,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.leaf.name);
      const oldKey = await adminCategory.getUrlKey();
      const newKey = `${oldKey}-new`;
      const oldUrlPath = categoryTree.leaf.urlPath ?? oldKey;
      const newUrlPath = oldUrlPath.replace(/[^/]+$/, newKey);

      await adminCategory.fillForm({
        urlKey: newKey,
        createPermanentRedirect: false,
      });
      await adminCategory.saveAndExpectSuccess();

      await adminCache.flushCache();
      await routing.expectStatus(storefrontPath(newUrlPath), 200);
      const oldResponse = await storefront.gotoByUrl(storefrontPath(oldUrlPath));
      await storefront.expectNotFound(oldResponse);
    });
  });

  test.describe("Suite 5: Gán sản phẩm & Xóa danh mục", () => {
    test("TC_CAT_024 gán nhiều sản phẩm vào danh mục trong Admin và xác minh trên Storefront", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.leaf.name);
      await adminCategory.productsTab.open();
      const productNames = ["Home gym kit", "Open water tow float"];
      await adminCategory.productsTab.linkProducts(productNames);
      await adminCategory.saveAndExpectSuccess();

      await adminCache.flushCache();
      await storefront.gotoByUrl(
        storefrontPath(
          categoryTree.leaf.urlPath ?? slug(categoryTree.leaf.name),
        ),
      );
      await storefront.expectProductCount(2);
      for (const productName of productNames)
        await storefront.expectProductVisible(productName);
    });

    test("TC_CAT_025 hủy gỡ gán sản phẩm khỏi danh mục", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
    }) => {
      await adminCategory.open();
      await adminCategory.editCategory(categoryTree.leaf.name);
      await adminCategory.productsTab.open();
      await adminCategory.productsTab.linkProducts(["Home gym kit"]);
      await adminCategory.saveAndExpectSuccess();

      await adminCategory.editCategory(categoryTree.leaf.name);
      await adminCategory.productsTab.open();
      await adminCategory.productsTab.unlinkProducts(["Home gym kit"]);
      await adminCategory.saveAndExpectSuccess();

      await adminCache.flushCache();
      await storefront.gotoByUrl(
        storefrontPath(
          categoryTree.leaf.urlPath ?? slug(categoryTree.leaf.name),
        ),
      );
      await storefront.expectProductNotVisible("Home gym kit");
    });

    test("TC_CAT_026 xóa thành công danh mục lá rỗng", async ({
      adminCategory,
      adminCache,
      storefront,
      categoryTree,
      runId,
      cleanup,
    }) => {
      const name = `Temp-${runId}`;
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(name))
          await adminCategory.deleteCategory(name);
      });

      await adminCategory.open();
      await adminCategory.createSubcategory(categoryTree.root.name, {
        name,
        isActive: true,
        includeInMenu: true,
      });
      await adminCategory.deleteCategory(name);
      await adminCategory.expectCategoryNotInTree(name);

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.expectNotInMenu(name);
    });

    test("TC_CAT_027 xóa danh mục cha chứa danh mục con (Cascade Delete)", async ({
      adminCategory,
      adminCache,
      storefront,
      runId,
      cleanup,
    }) => {
      const parent = `Furniture-${runId}`;
      const child1 = `Chairs-${runId}`;
      const child2 = `Tables-${runId}`;
      cleanup.add(async () => {
        for (const name of [child2, child1, parent]) {
          if (await adminCategory.hasCategory(name))
            await adminCategory.deleteCategory(name);
        }
      });

      await adminCategory.open();
      await adminCategory.createSubcategory("Default Category", {
        name: parent,
        isActive: true,
        includeInMenu: true,
      });
      await adminCategory.createSubcategory(parent, {
        name: child1,
        isActive: true,
        includeInMenu: true,
      });
      await adminCategory.createSubcategory(parent, {
        name: child2,
        isActive: true,
        includeInMenu: true,
      });

      await adminCategory.deleteCategory(parent);
      await adminCategory.open();
      await adminCategory.expectCategoryNotInTree(parent);
      await adminCategory.expectCategoryNotInTree(child1);
      await adminCategory.expectCategoryNotInTree(child2);

      await adminCache.flushCache();
      await storefront.goHome();
      await storefront.menu.expectNotInMenu(parent);
    });

    test("TC_CAT_028 xóa danh mục đang chứa sản phẩm nhưng bảo toàn dữ liệu sản phẩm gốc", async ({
      adminCategory,
      adminProducts,
      runId,
      cleanup,
    }) => {
      const name = `Seasonal-${runId}`;
      cleanup.add(async () => {
        if (await adminCategory.hasCategory(name))
          await adminCategory.deleteCategory(name);
      });

      await adminCategory.open();
      await adminCategory.createSubcategory("Default Category", {
        name,
        isActive: true,
        includeInMenu: true,
      });
      await adminCategory.editCategory(name);
      await adminCategory.productsTab.open();
      // Use a product confirmed in the demo catalog; COAT-01 is not seeded there.
      const productName = "Home gym kit";
      await adminCategory.productsTab.linkProducts([productName]);
      await adminCategory.saveAndExpectSuccess();

      await adminCategory.deleteCategory(name);
      await adminProducts.open();
      await adminProducts.searchByName(productName);
      await adminProducts.expectProductExistsByName(productName);
    });
  });
});

function slug(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function storefrontPath(key: string): string {
  const prefix = (
    process.env.MAHO_STOREFRONT_PATH_PREFIX ?? "/default/"
  ).replace(/^\/+|\/+$/g, "");
  // Maho's default catalog/category_url_suffix is empty (unlike many Magento installs).
  const suffix = process.env.MAHO_CATEGORY_URL_SUFFIX ?? "";
  const cleanKey = key.replace(/^\/+/, "").replace(/\.html$/, "");
  const categoryPath = suffix ? `${cleanKey}${suffix}` : `${cleanKey}/`;
  return prefix ? `/${prefix}/${categoryPath}` : `/${categoryPath}`;
}
