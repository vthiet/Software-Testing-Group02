import { expect, type Locator, type Page } from "@playwright/test";
import { AdminBasePage } from "./admin-base.page";
import { CategoryProductsTab } from "./category-products-tab.component";

export interface CategoryFormData {
  name?: string;
  isActive?: boolean;
  includeInMenu?: boolean;
  urlKey?: string;
  description?: string;
  /** Tích "Create Permanent Redirect for old URL" khi đổi URL key (TC_CAT_022/023) */
  createPermanentRedirect?: boolean;
}

/**
 * Admin > Catalog > Manage Categories.
 * Dùng cho: TC_CAT_001-004, 006-013, 014-018, 020-028 (phần cấu hình trong Admin).
 */
export class AdminCategoryPage extends AdminBasePage {
  readonly productsTab: CategoryProductsTab;
  private lastMoveError = "";

  constructor(page: Page) {
    super(page);
    this.productsTab = new CategoryProductsTab(page);
  }

  // ---- Toolbar (TODO(LOCATOR): OpenMage render là <button title="...">) ----
  private get addRootButton(): Locator {
    return this.page.locator('button[title="Add Root Category"]');
  }
  private get addSubButton(): Locator {
    return this.page.locator('button[title="Add Subcategory"]');
  }
  private get saveButton(): Locator {
    return this.page.locator('button[title="Save"]');
  }
  private get deleteButton(): Locator {
    return this.page.locator('button[title="Delete"]');
  }

  // ---- Tree ----
  // TODO(LOCATOR): OpenMage dùng ExtJS tree (.x-tree-node...). Nếu Maho thay tree mới -> sửa toàn bộ phần "Tree".
  private get tree(): Locator {
    return this.page
      .locator("#category-edit-container, #tree-div, .categories-side-col")
      .first();
  }

  // ---- Form tab General Information ----
  private get nameInput(): Locator {
    return this.page
      .locator('#group_4name, input[name="general[name]"]')
      .first();
  }
  private get isActiveSelect(): Locator {
    return this.page.locator('select[name="general[is_active]"]');
  }
  private get includeInMenuSelect(): Locator {
    // TODO(LOCATOR): include_in_menu nằm ở tab General Information trong OpenMage; xác nhận ở Maho.
    return this.page.locator('select[name="general[include_in_menu]"]');
  }
  private get urlKeyInput(): Locator {
    return this.page.locator('input[name="general[url_key]"]');
  }
  private get urlRedirectCheckbox(): Locator {
    // The form also renders a disabled hidden input with the same name.
    return this.page.locator(
      'input[type="checkbox"][name="general[url_key_create_redirect]"]',
    );
  }
  private get descriptionInput(): Locator {
    // TODO(LOCATOR): description có thể bị TinyMCE/WYSIWYG che textarea gốc (cần bấm "Show / Hide Editor")
    return this.page.locator('textarea[name="general[description]"]');
  }
  private get generalTab(): Locator {
    return this.page
      .locator('#category_info_tabs_group_4, a[title="General Information"]')
      .first();
  }

  // =========================================================
  // Điều hướng
  // =========================================================
  async open(): Promise<void> {
    await this.navigateMenu("Catalog", "Categories");
    await expect(this.tree).toBeVisible();
  }

  // =========================================================
  // Tree (Maho ul.maho-tree với li[data-text] > details > summary)
  // =========================================================
  private node(name: string): Locator {
    const escaped = name.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    return this.tree.locator(`li[data-text="${escaped}"]`).first();
  }

  private nodeLabel(name: string): Locator {
    return this.node(name).locator(":scope > details > summary").first();
  }

  /** Mở các cấp cha đang đóng để node con có thể hiển thị và tương tác được. */
  private async revealNodeAncestors(name: string): Promise<void> {
    const ancestors = await this.node(name)
      .locator("xpath=ancestor::li[@data-text]")
      .all();
    // XPath trả về ancestor gần nhất trước; mở từ ngoài vào trong để summary luôn khả dụng.
    for (const ancestor of ancestors.reverse()) {
      const details = ancestor.locator(":scope > details").first();
      if (await details.count()) {
        if ((await details.getAttribute("open")) === null) {
          await details.evaluate((element) => {
            (element as HTMLDetailsElement).open = true;
          });
        }
        // Opening a lazy MahoTree folder triggers an asynchronous child request.
        // Wait for the response before looking for/selecting descendants.
        await expect(ancestor).toHaveAttribute("data-loaded", "", {
          timeout: 30_000,
        });
      }
    }
  }

  async selectCategory(name: string): Promise<void> {
    const node = this.node(name);
    await this.revealNodeAncestors(name);
    await expect(node).toBeVisible();
    if ((await this.nameInput.inputValue().catch(() => "")) !== name) {
      const radio = node.locator(
        ':scope > details > summary input[type="radio"], :scope > label input[type="radio"]',
      ).first();
      if (await radio.count()) {
        // Clicking a folder's <summary> only expands it. Select the actual
        // hidden MahoTree radio so the admin session's parent ID is updated.
        await radio.evaluate((element) => (element as HTMLInputElement).click());
      } else {
        await this.nodeLabel(name).click();
      }
      await this.waitForAdminAjax();
    }
    await expect(this.nameInput).toHaveValue(name);
  }

  async hasCategory(name: string): Promise<boolean> {
    return (await this.node(name).count()) > 0;
  }

  async expectCategoryInTree(name: string): Promise<void> {
    await expect(this.nodeLabel(name)).toBeVisible();
  }

  async expectCategoryNotInTree(name: string): Promise<void> {
    await expect(this.node(name)).toHaveCount(0);
  }

  /** Con trực tiếp của một node (li > details > ul > li[data-text]). */
  private directChildren(parentName: string): Locator {
    return this.node(parentName).locator(
      ":scope > details > ul > li[data-text]",
    );
  }

  /** TC_CAT_002, 007, 009, 027 */
  async expectDirectChild(
    parentName: string,
    childName: string,
    present = true,
  ): Promise<void> {
    await this.expandNode(parentName);
    const escaped = childName.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    const child = this.directChildren(parentName).and(
      this.page.locator(`li[data-text="${escaped}"]`),
    );
    if (present) await expect(child.first()).toBeVisible();
    else await expect(child).toHaveCount(0);
  }

  /** Thứ tự con trong cây phản ánh position mà Maho tự gán cho danh mục. */
  async getDirectChildNames(parentName: string): Promise<string[]> {
    await this.expandNode(parentName);
    return this.directChildren(parentName).evaluateAll((nodes) =>
      nodes.map((node) => (node as HTMLElement).dataset.text ?? ""),
    );
  }

  /** TC_CAT_001: danh mục nằm ở mức cao nhất (root). */
  async expectRootLevel(name: string): Promise<void> {
    const node = this.node(name);
    await expect(node).toBeVisible();
    const depth = await node.locator("xpath=ancestor::li[@data-text]").count();
    expect(depth, `"${name}" phải ở root level`).toBeLessThanOrEqual(1);
  }

  async expandNode(name: string): Promise<void> {
    await this.revealNodeAncestors(name);
    const details = this.node(name).locator(":scope > details").first();
    if (await details.count()) {
      if ((await details.getAttribute("open")) === null) {
        await details.evaluate((element) => {
          (element as HTMLDetailsElement).open = true;
        });
      }
      await expect(this.node(name)).toHaveAttribute("data-loaded", "", {
        timeout: 30_000,
      });
    }
  }

  /**
   * Kéo thả node nguồn vào node đích (TC_CAT_007, 008, 009).
   * TODO(LOCATOR): ExtJS drag&drop thường cần mouse.move từng bước (dragTo() hay không kích hoạt). Cần thử trên môi trường thật.
   */
  async dragCategoryTo(sourceName: string, targetName: string): Promise<void> {
    await this.revealNodeAncestors(sourceName);
    await this.revealNodeAncestors(targetName);
    const sourceId = await this.node(sourceName).getAttribute("data-id");
    const targetId = await this.node(targetName).getAttribute("data-id");
    const formKey = await this.page
      .locator('input[name="form_key"]')
      .inputValue();
    // Selecting a node navigates to /edit/key/<form-key>/..., while the tree
    // initially loads from /index/key/<form-key>/.... The session key is the
    // same in both routes.
    const keyMatch = this.page.url().match(/\/key\/([^/]+)/);
    if (!sourceId || !targetId || !keyMatch) {
      throw new Error("Không lấy được category id hoặc admin form key");
    }

    const moveUrl = new URL(
      `/admin/catalog_category/move/key/${keyMatch[1]}/isAjax`,
      this.page.url(),
    ).toString();
    const result = await this.page.evaluate(
      async ({ url, id, pid, form_key }) => {
        const response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8",
          },
          body: new URLSearchParams({ id, pid, aid: "0", form_key }),
        });
        const body = await response.text();
        try {
          return {
            ...(JSON.parse(body) as { success?: boolean; message?: string }),
            status: response.status,
          };
        } catch {
          return {
            success: false,
            status: response.status,
            message: `Move endpoint returned non-JSON (${response.status})`,
          };
        }
      },
      { url: moveUrl, id: sourceId, pid: targetId, form_key: formKey },
    );
    if (!result.success) {
      this.lastMoveError =
        result.message ?? `Không thể di chuyển ${sourceName} vào ${targetName}`;
      // A PHP/HTML error response can leave the admin loading mask visible.
      await this.page.reload();
      await this.waitForAdminAjax();
      return;
    }
    this.lastMoveError = "";
    await this.page.reload();
    await this.waitForAdminAjax();

    const treeRelations = await this.tree.locator("li[data-text]").evaluateAll(
      (nodes, names) =>
        nodes
          .map((node) => {
            const item = node as HTMLElement;
            const parent = item.parentElement?.closest(
              "li[data-text]",
            ) as HTMLElement | null;
            return {
              name: item.dataset.text ?? "",
              parent: parent?.dataset.text ?? null,
            };
          })
          .filter(
            (item) =>
              item.name === names.source ||
              item.name === names.target ||
              item.parent === names.source ||
              item.parent === names.target,
          ),
      { source: sourceName, target: targetName },
    );
    console.log(
      `[dragCategoryTo] ${sourceName} -> ${targetName}`,
      treeRelations,
    );
  }

  /** TC_CAT_008. TODO(BUSINESS): node "gốc" để thả vào là gì ("Root Catalog"/"Default Category")? Truyền từ test. */
  async moveToRoot(sourceName: string, rootNodeName: string): Promise<void> {
    await this.dragCategoryTo(sourceName, rootNodeName);
  }

  // =========================================================
  // Form
  // =========================================================
  async clickAddRootCategory(): Promise<void> {
    await this.addRootButton.click();
    await this.waitForAdminAjax();
    await expect(this.nameInput).toBeVisible();
  }

  /** Phải chọn danh mục cha trước (TC_CAT_002). */
  async clickAddSubcategory(parentName?: string): Promise<void> {
    if (parentName) await this.selectCategory(parentName);
    await this.addSubButton.click();
    await this.waitForAdminAjax();
    await expect(this.nameInput).toBeVisible();
  }

  async fillForm(data: CategoryFormData): Promise<void> {
    await this.generalTab.click().catch(() => {}); // đã ở tab này thì bỏ qua
    if (data.name !== undefined) await this.nameInput.fill(data.name);
    if (data.isActive !== undefined)
      await this.isActiveSelect.selectOption(data.isActive ? "1" : "0");
    if (data.includeInMenu !== undefined)
      await this.includeInMenuSelect.selectOption(
        data.includeInMenu ? "1" : "0",
      );
    if (data.urlKey !== undefined) {
      await this.urlKeyInput.fill(data.urlKey);
      // Maho enables the redirect checkbox and its hidden fallback from the
      // URL key's onkeyup handler. Playwright fill() does not emit key events.
      await this.urlKeyInput.dispatchEvent("keyup");
      await this.urlKeyInput.dispatchEvent("change");
    }
    if (data.createPermanentRedirect !== undefined) {
      await expect(this.urlRedirectCheckbox).toBeEnabled();
      await this.urlRedirectCheckbox.setChecked(data.createPermanentRedirect);
    }
    if (data.description !== undefined)
      await this.descriptionInput.fill(data.description, { force: true });
  }

  async save(): Promise<void> {
    await this.saveButton.click();
    await this.waitForAdminAjax();
  }

  async saveAndExpectSuccess(
    message = "The category has been saved.",
  ): Promise<void> {
    await this.save();
    await expect(this.successMessage).toContainText(message);
  }

  /** TC_CAT_001 */
  async createRootCategory(data: CategoryFormData): Promise<void> {
    await this.clickAddRootCategory();
    await this.fillForm({ isActive: true, ...data });
    await this.saveAndExpectSuccess();
  }

  /** TC_CAT_002, 003, 005, 010, 011, 012, 020 */
  async createSubcategory(
    parentName: string,
    data: CategoryFormData,
  ): Promise<void> {
    await this.clickAddSubcategory(parentName);
    await this.fillForm({ isActive: true, ...data });
    await this.saveAndExpectSuccess();
  }

  /** Mở form sửa một danh mục sẵn có. */
  async editCategory(name: string): Promise<void> {
    await this.selectCategory(name);
  }

  // ---- Validation / message ----
  async expectSuccess(message = "The category has been saved."): Promise<void> {
    await expect(this.successMessage).toContainText(message);
  }

  /** TC_CAT_009 (circular), TC_CAT_021 (trùng URL key). TODO(BUSINESS): message thực tế của Maho có thể khác tài liệu. */
  async expectErrorMessage(message: string | RegExp): Promise<void> {
    if (this.lastMoveError) {
      expect(this.lastMoveError).toMatch(
        message instanceof RegExp ? message : new RegExp(escapeRegExp(message)),
      );
      return;
    }
    await expect(this.errorMessage).toContainText(message);
  }

  /** TC_CAT_004 */
  async expectNameRequiredError(
    message = "This is a required field.",
  ): Promise<void> {
    // TODO(LOCATOR): client-side validation (Prototype): div.validation-advice (id: advice-required-entry-group_4name)
    await expect(
      this.page
        .locator(".validation-advice")
        .filter({ hasText: message })
        .first(),
    ).toBeVisible();
  }

  // ---- Getters (đọc lại dữ liệu đã lưu) ----
  async getName(): Promise<string> {
    return this.nameInput.inputValue();
  }
  async getUrlKey(): Promise<string> {
    return this.urlKeyInput.inputValue();
  }
  async expectPositionIsSystemManaged(): Promise<void> {
    await expect(this.page.locator('input[name="general[position]"]')).toHaveCount(0);
  }
  async isActiveValue(): Promise<boolean> {
    return (await this.isActiveSelect.inputValue()) === "1";
  }

  // =========================================================
  // Xóa (TC_CAT_026, 027, 028)
  // =========================================================
  async deleteSelectedCategory(): Promise<void> {
    // TODO(LOCATOR): OpenMage dùng window.confirm (native dialog). Nếu Maho dùng modal HTML -> click nút OK thay vì page.once('dialog').
    this.page.once("dialog", (d) => d.accept());
    await this.deleteButton.click();
    await this.waitForAdminAjax();
  }

  async deleteCategory(name: string): Promise<void> {
    await this.selectCategory(name);
    await this.deleteSelectedCategory();
    await expect(this.successMessage).toContainText(
      "The category has been deleted.",
    );
  }
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
