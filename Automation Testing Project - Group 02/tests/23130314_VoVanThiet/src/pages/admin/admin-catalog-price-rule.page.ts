import { expect, type Locator } from "@playwright/test";
import { AdminBasePage } from "./admin-base.page";
import type {
  CatalogRuleFormData,
  CatalogSimpleAction,
  RuleConditionInput,
} from "./admin-promo-rule.types";

/**
 * Admin > Promotions > Catalog Price Rules.
 * Covers TC_PRE_001 – TC_PRE_012 (Catalog Price Rule Engine, Priority, Discard Subsequent, Apply Rules).
 *
 * Lưu ý: Các locator dưới đây dựa trên cấu trúc OpenMage/Magento 1 chuẩn của MahoCommerce;
 * mọi locator chưa xác minh trên DOM thật đều được đánh dấu `// TODO(LOCATOR):`.
 */
export class AdminCatalogPriceRulePage extends AdminBasePage {
  // ---- Grid (promo_catalog) ----
  // TODO(LOCATOR): id grid Catalog Price Rules trong OpenMage/Maho là #promo_catalog_grid
  private get grid(): Locator { return this.page.locator("#promo_catalog_grid"); }
  // TODO(LOCATOR): ô filter theo Rule Name trong grid: input[name="name"]
  private get nameFilterInput(): Locator { return this.grid.locator('input[name="name"]'); }
  private get searchButton(): Locator { return this.grid.getByRole("button", { name: /^Search$/i }); }
  private get addRuleButton(): Locator {
    // TODO(LOCATOR): nút thêm mới trên toolbar grid: button[title="Add New Rule"]
    return this.page.locator('button[title="Add"], button[title="Add New Rule"], button[title="Add New"]').first();
  }
  private get applyRulesButton(): Locator {
    // TODO(LOCATOR): nút "Apply Rules" trên toolbar grid Catalog Price Rules
    return this.page.locator('button[title="Apply Rules"]').first();
  }

  // ---- Form Toolbar ----
  // TODO(LOCATOR): các nút toolbar trng form promo_catalog_edit
  private get saveButton(): Locator { return this.page.locator('button[title="Save"]').first(); }
  private get saveAndApplyButton(): Locator {
    return this.page.locator('button[title="Save and Apply"]').first();
  }
  private get deleteButton(): Locator { return this.page.locator('button[title="Delete Rule"], button[title="Delete"]').first(); }

  // ---- Tabs ----
  // TODO(LOCATOR): id các tab bên trái của form Catalog Price Rule trong OpenMage/Maho
  private tab(name: "Rule Information" | "Conditions" | "Actions"): Locator {
    return this.page.locator("#promo_catalog_edit_tabs a, .tabs a", { hasText: name }).first();
  }

  // ---- Tab: Rule Information ----
  // TODO(LOCATOR): các field trong tab Rule Information (OpenMage dùng prefix rule_ hoặc name trực tiếp)
  private get nameInput(): Locator { return this.page.locator('#rule_name, input[name="name"]').first(); }
  private get descriptionInput(): Locator { return this.page.locator('#rule_description, textarea[name="description"]').first(); }
  private get statusSelect(): Locator { return this.page.locator('#rule_is_active, select[name="is_active"]').first(); }
  private get websitesSelect(): Locator { return this.page.locator('#rule_website_ids, select[name="website_ids[]"]').first(); }
  private get customerGroupsSelect(): Locator {
    return this.page.locator('#rule_customer_group_ids, select[name="customer_group_ids[]"]').first();
  }
  private get fromDateInput(): Locator { return this.page.locator('#rule_from_date, input[name="from_date"]').first(); }
  private get toDateInput(): Locator { return this.page.locator('#rule_to_date, input[name="to_date"]').first(); }
  private get priorityInput(): Locator { return this.page.locator('#rule_sort_order, input[name="sort_order"]').first(); }

  // ---- Tab: Conditions ----
  // TODO(LOCATOR): cây điều kiện trong #rule_conditions_fieldset (cấu trúc rule-tree JS của OpenMage)
  private get conditionsFieldset(): Locator { return this.page.locator("#rule_conditions_fieldset, .rule-tree").first(); }
  private get addConditionButton(): Locator {
    // TODO(LOCATOR): nút dấu '+' thêm điều kiện con trong rule-tree (.rule-param-new-child a.rule-param-add)
    return this.conditionsFieldset.locator(".rule-param-new-child a.rule-param-add, a.rule-param-add").last();
  }

  // ---- Tab: Actions ----
  // TODO(LOCATOR): các field trong tab Actions của Catalog Price Rule
  private get simpleActionSelect(): Locator { return this.page.locator('#rule_simple_action, select[name="simple_action"]').first(); }
  private get discountAmountInput(): Locator {
    return this.page.locator('#rule_discount_amount, input[name="discount_amount"]').first();
  }
  private get discardSubsequentSelect(): Locator {
    return this.page.locator('#rule_stop_rules_processing, select[name="stop_rules_processing"]').first();
  }

  // ---- Navigation ----
  async open(): Promise<void> {
    await this.navigateMenu("Promotions", "Catalog Price Rules");
    await expect(this.grid).toBeVisible();
  }

  async openNewRuleForm(): Promise<void> {
    await this.addRuleButton.click();
    await this.page.waitForLoadState("domcontentloaded");
    await expect(this.nameInput).toBeVisible();
  }

  async filterByName(ruleName: string): Promise<void> {
    await this.nameFilterInput.fill(ruleName);
    await this.searchButton.click();
    await this.waitForAdminAjax();
  }

  async openRule(ruleName: string): Promise<void> {
    await this.filterByName(ruleName);
    await this.grid.locator("tbody tr").filter({ hasText: ruleName }).first().click();
    await this.page.waitForLoadState("domcontentloaded");
    await expect(this.nameInput).toBeVisible();
  }

  async openTab(name: "Rule Information" | "Conditions" | "Actions"): Promise<void> {
    await this.tab(name).click();
  }

  // ---- Form Fillers ----
  async fillRuleInformation(data: CatalogRuleFormData): Promise<void> {
    await this.openTab("Rule Information");
    await this.nameInput.fill(data.name);
    if (data.description !== undefined) await this.descriptionInput.fill(data.description);
    if (data.isActive !== undefined) await this.statusSelect.selectOption(data.isActive ? "1" : "0");
    if (data.websites !== undefined) {
      await this.websitesSelect.selectOption(data.websites.map((label) => ({ label })));
    }
    if (data.customerGroups !== undefined) {
      await this.customerGroupsSelect.selectOption(data.customerGroups.map((label) => ({ label })));
    }
    if (data.fromDate !== undefined) await this.fromDateInput.fill(data.fromDate);
    if (data.toDate !== undefined) await this.toDateInput.fill(data.toDate);
    if (data.priority !== undefined) await this.priorityInput.fill(String(data.priority));
  }

  /**
   * Thêm một điều kiện thuộc tính đơn giản vào cây Conditions (VD: Material = Leather).
   * TODO(LOCATOR): rule-tree của OpenMage render các thẻ <a> kích hoạt <select>/<input> ẩn khi click;
   * cần xác minh chính xác class .rule-param-new-child / .rule-param-edit trên Maho thật.
   */
  async addCondition(condition: RuleConditionInput): Promise<void> {
    await this.openTab("Conditions");
    await this.addConditionButton.click();
    const newChildSelect = this.conditionsFieldset.locator(".rule-param-new-child select").last();
    await newChildSelect.selectOption({ label: condition.attribute });

    const lastConditionRow = this.conditionsFieldset.locator("ul.rule-param-children > li").last();
    if (condition.operator) {
      const opLink = lastConditionRow.locator(".rule-param a.label").nth(1);
      await opLink.click();
      await lastConditionRow.locator(".rule-param select").nth(1).selectOption({ label: condition.operator });
    }
    const valueParam = lastConditionRow.locator(".rule-param").last();
    await valueParam.locator("a.label").click();
    const valSelect = valueParam.locator("select");
    if ((await valSelect.count()) > 0 && (await valSelect.isVisible().catch(() => false))) {
      await valSelect.selectOption({ label: condition.value });
    } else {
      await valueParam.locator("input").fill(condition.value);
    }
  }

  async fillActions(options: {
    simpleAction?: CatalogSimpleAction;
    discountAmount?: number;
    discardSubsequentRules?: boolean;
  }): Promise<void> {
    await this.openTab("Actions");
    if (options.simpleAction !== undefined) {
      await this.simpleActionSelect.selectOption(options.simpleAction);
    }
    if (options.discountAmount !== undefined) {
      await this.discountAmountInput.fill(String(options.discountAmount));
    }
    if (options.discardSubsequentRules !== undefined) {
      await this.discardSubsequentSelect.selectOption(options.discardSubsequentRules ? "1" : "0");
    }
  }

  async fillRule(data: CatalogRuleFormData): Promise<void> {
    await this.fillRuleInformation(data);
    if (data.conditions?.length) {
      for (const cond of data.conditions) {
        await this.addCondition(cond);
      }
    }
    await this.fillActions({
      simpleAction: data.simpleAction,
      discountAmount: data.discountAmount,
      discardSubsequentRules: data.discardSubsequentRules,
    });
  }

  // ---- Save & Apply ----
  async save(): Promise<void> {
    await this.saveButton.click();
    await this.page.waitForLoadState("domcontentloaded");
    // TODO(BUSINESS): message thành công của Catalog Price Rule trên Maho
    await expect(this.successMessage).toContainText(/saved/i);
  }

  async saveAndApply(): Promise<void> {
    await this.saveAndApplyButton.click();
    await this.page.waitForLoadState("domcontentloaded");
    // TODO(BUSINESS): message sau Save and Apply
    await expect(this.successMessage).toContainText(/saved|applied/i);
  }

  async applyRulesFromGrid(): Promise<void> {
    await this.applyRulesButton.click();
    await this.page.waitForLoadState("domcontentloaded");
    await expect(this.successMessage).toContainText(/applied/i);
  }

  async deleteCurrentRule(): Promise<void> {
    this.page.once("dialog", (d) => d.accept());
    await this.deleteButton.click();
    await this.page.waitForLoadState("domcontentloaded");
    await expect(this.successMessage).toContainText(/deleted/i);
  }
}
