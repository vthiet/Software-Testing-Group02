import { expect, type Locator } from "@playwright/test";
import { AdminBasePage } from "./admin-base.page";
import type {
  CartRuleFormData,
  CartSimpleAction,
  CouponType,
  FreeShippingOption,
  RuleConditionInput,
} from "./admin-promo-rule.types";

/**
 * Admin > Promotions > Shopping Cart Price Rules.
 * Covers TC_PRE_013 – TC_PRE_024 (Subtotal/Qty thresholds, Coupon & Usage Limits,
 * Category allocation, Stop Rules, Stacking, Whole-cart Cap, Buy X Get Y, Free Shipping).
 *
 * Lưu ý: Các locator dưới đây dựa trên cấu trúc OpenMage/Magento 1 chuẩn của MahoCommerce;
 * mọi locator chưa xác minh trên DOM thật đều được đánh dấu `// TODO(LOCATOR):`.
 */
export class AdminCartPriceRulePage extends AdminBasePage {
  // ---- Grid (promo_quote) ----
  // TODO(LOCATOR): id grid Shopping Cart Price Rules trong OpenMage/Maho là #promo_quote_grid
  private get grid(): Locator { return this.page.locator("#promo_quote_grid"); }
  private get nameFilterInput(): Locator { return this.grid.locator('input[name="name"]'); }
  private get couponFilterInput(): Locator { return this.grid.locator('input[name="code"]'); }
  private get searchButton(): Locator { return this.grid.getByRole("button", { name: /^Search$/i }); }
  private get addRuleButton(): Locator {
    // TODO(LOCATOR): nút thêm mới trên toolbar grid: button[title="Add New Rule"]
    return this.page.locator('button[title="Add"], button[title="Add New Rule"], button[title="Add New"]').first();
  }

  // ---- Form Toolbar ----
  private get saveButton(): Locator { return this.page.locator('button[title="Save"]').first(); }
  private get saveAndContinueButton(): Locator {
    return this.page.locator('button[title="Save and Continue Edit"]').first();
  }
  private get deleteButton(): Locator { return this.page.locator('button[title="Delete Rule"], button[title="Delete"]').first(); }

  // ---- Tabs ----
  // TODO(LOCATOR): id các tab bên trái của form Cart Price Rule (#promo_quote_edit_tabs)
  private tab(name: "Rule Information" | "Conditions" | "Actions" | "Labels"): Locator {
    return this.page.locator("#promo_quote_edit_tabs a, .tabs a", { hasText: name }).first();
  }

  // ---- Tab: Rule Information ----
  // TODO(LOCATOR): các field trong tab Rule Information của Cart Price Rule
  private get nameInput(): Locator { return this.page.locator('#rule_name, input[name="name"]').first(); }
  private get descriptionInput(): Locator { return this.page.locator('#rule_description, textarea[name="description"]').first(); }
  private get statusSelect(): Locator { return this.page.locator('#rule_is_active, select[name="is_active"]').first(); }
  private get websitesSelect(): Locator { return this.page.locator('#rule_website_ids, select[name="website_ids[]"]').first(); }
  private get customerGroupsSelect(): Locator {
    return this.page.locator('#rule_customer_group_ids, select[name="customer_group_ids[]"]').first();
  }
  private get couponTypeSelect(): Locator { return this.page.locator('#rule_coupon_type, select[name="coupon_type"]').first(); }
  private get couponCodeInput(): Locator { return this.page.locator('#rule_coupon_code, input[name="coupon_code"]').first(); }
  private get usesPerCouponInput(): Locator {
    return this.page.locator('#rule_uses_per_coupon, input[name="uses_per_coupon"]').first();
  }
  private get usesPerCustomerInput(): Locator {
    return this.page.locator('#rule_uses_per_customer, input[name="uses_per_customer"]').first();
  }
  private get fromDateInput(): Locator { return this.page.locator('#rule_from_date, input[name="from_date"]').first(); }
  private get toDateInput(): Locator { return this.page.locator('#rule_to_date, input[name="to_date"]').first(); }
  private get priorityInput(): Locator { return this.page.locator('#rule_sort_order, input[name="sort_order"]').first(); }

  // ---- Tab: Conditions (Cart-level conditions: Subtotal, Total Qty, etc.) ----
  // TODO(LOCATOR): cây điều kiện giỏ hàng trong #rule_conditions_fieldset
  private get conditionsFieldset(): Locator { return this.page.locator("#rule_conditions_fieldset"); }

  // ---- Tab: Actions ----
  // TODO(LOCATOR): các field trong tab Actions của Cart Price Rule
  private get simpleActionSelect(): Locator { return this.page.locator('#rule_simple_action, select[name="simple_action"]').first(); }
  private get discountAmountInput(): Locator {
    return this.page.locator('#rule_discount_amount, input[name="discount_amount"]').first();
  }
  private get maxDiscountQtyInput(): Locator {
    return this.page.locator('#rule_discount_qty, input[name="discount_qty"]').first();
  }
  private get discountStepInput(): Locator {
    return this.page.locator('#rule_discount_step, input[name="discount_step"]').first();
  }
  private get applyToShippingSelect(): Locator {
    return this.page.locator('#rule_apply_to_shipping, select[name="apply_to_shipping"]').first();
  }
  private get freeShippingSelect(): Locator {
    return this.page.locator('#rule_simple_free_shipping, select[name="simple_free_shipping"]').first();
  }
  private get stopRulesProcessingSelect(): Locator {
    return this.page.locator('#rule_stop_rules_processing, select[name="stop_rules_processing"]').first();
  }
  // TODO(LOCATOR): cây điều kiện item áp dụng trong tab Actions (#rule_actions_fieldset)
  private get actionsFieldset(): Locator { return this.page.locator("#rule_actions_fieldset"); }

  // ---- Navigation ----
  async open(): Promise<void> {
    await this.navigateMenu("Promotions", "Shopping Cart Price Rules");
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

  async filterByCouponCode(code: string): Promise<void> {
    await this.couponFilterInput.fill(code);
    await this.searchButton.click();
    await this.waitForAdminAjax();
  }

  async openRule(ruleName: string): Promise<void> {
    await this.filterByName(ruleName);
    await this.grid.locator("tbody tr").filter({ hasText: ruleName }).first().click();
    await this.page.waitForLoadState("domcontentloaded");
    await expect(this.nameInput).toBeVisible();
  }

  async openTab(name: "Rule Information" | "Conditions" | "Actions" | "Labels"): Promise<void> {
    await this.tab(name).click();
  }

  // ---- Form Fillers ----
  async fillRuleInformation(data: CartRuleFormData): Promise<void> {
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
    if (data.couponType !== undefined) {
      await this.setCouponType(data.couponType);
    }
    if (data.couponCode !== undefined) {
      await this.couponCodeInput.fill(data.couponCode);
    }
    if (data.usesPerCoupon !== undefined) {
      await this.usesPerCouponInput.fill(String(data.usesPerCoupon));
    }
    if (data.usesPerCustomer !== undefined) {
      await this.usesPerCustomerInput.fill(String(data.usesPerCustomer));
    }
    if (data.fromDate !== undefined) await this.fromDateInput.fill(data.fromDate);
    if (data.toDate !== undefined) await this.toDateInput.fill(data.toDate);
    if (data.priority !== undefined) await this.priorityInput.fill(String(data.priority));
  }

  async setCouponType(type: CouponType): Promise<void> {
    await this.couponTypeSelect.selectOption(type);
  }

  /**
   * Helper dùng chung cho cả Conditions tree (#rule_conditions_fieldset)
   * và Actions item-filter tree (#rule_actions_fieldset).
   * TODO(LOCATOR): cấu trúc rule-tree JS của OpenMage có thể khác nếu Maho đã refactor.
   */
  private async appendConditionToFieldset(
    fieldset: Locator,
    condition: RuleConditionInput,
  ): Promise<void> {
    await fieldset.locator(".rule-param-new-child a.rule-param-add, a.rule-param-add").last().click();
    const newChildSelect = fieldset.locator(".rule-param-new-child select").last();
    await newChildSelect.selectOption({ label: condition.attribute });

    const lastConditionRow = fieldset.locator("ul.rule-param-children > li").last();
    if (condition.operator) {
      await lastConditionRow.locator(".rule-param a.label").nth(1).click();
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

  async addCartCondition(condition: RuleConditionInput): Promise<void> {
    await this.openTab("Conditions");
    await this.appendConditionToFieldset(this.conditionsFieldset, condition);
  }

  async addActionItemCondition(condition: RuleConditionInput): Promise<void> {
    await this.openTab("Actions");
    await this.appendConditionToFieldset(this.actionsFieldset, condition);
  }

  async fillActions(options: {
    simpleAction?: CartSimpleAction;
    discountAmount?: number;
    maxDiscountQty?: number;
    discountStep?: number;
    applyToShipping?: boolean;
    freeShipping?: FreeShippingOption;
    stopRulesProcessing?: boolean;
  }): Promise<void> {
    await this.openTab("Actions");
    if (options.simpleAction !== undefined) {
      await this.simpleActionSelect.selectOption(options.simpleAction);
    }
    if (options.discountAmount !== undefined) {
      await this.discountAmountInput.fill(String(options.discountAmount));
    }
    if (options.maxDiscountQty !== undefined) {
      await this.maxDiscountQtyInput.fill(String(options.maxDiscountQty));
    }
    if (options.discountStep !== undefined) {
      await this.discountStepInput.fill(String(options.discountStep));
    }
    if (options.applyToShipping !== undefined) {
      await this.applyToShippingSelect.selectOption(options.applyToShipping ? "1" : "0");
    }
    if (options.freeShipping !== undefined) {
      await this.freeShippingSelect.selectOption(options.freeShipping);
    }
    if (options.stopRulesProcessing !== undefined) {
      await this.stopRulesProcessingSelect.selectOption(options.stopRulesProcessing ? "1" : "0");
    }
  }

  async fillRule(data: CartRuleFormData): Promise<void> {
    await this.fillRuleInformation(data);
    if (data.conditions?.length) {
      for (const cond of data.conditions) {
        await this.addCartCondition(cond);
      }
    }
    await this.fillActions({
      simpleAction: data.simpleAction,
      discountAmount: data.discountAmount,
      maxDiscountQty: data.maxDiscountQty,
      discountStep: data.discountStep,
      applyToShipping: data.applyToShipping,
      freeShipping: data.freeShipping,
      stopRulesProcessing: data.stopRulesProcessing,
    });
    if (data.actionConditions?.length) {
      for (const cond of data.actionConditions) {
        await this.addActionItemCondition(cond);
      }
    }
  }

  // ---- Save & Delete ----
  async save(): Promise<void> {
    await this.saveButton.click();
    await this.page.waitForLoadState("domcontentloaded");
    // TODO(BUSINESS): message thành công của Cart Price Rule trên Maho
    await expect(this.successMessage).toContainText(/saved/i);
  }

  async saveAndContinue(): Promise<void> {
    await this.saveAndContinueButton.click();
    await this.page.waitForLoadState("domcontentloaded");
    await expect(this.successMessage).toContainText(/saved/i);
  }

  async deleteCurrentRule(): Promise<void> {
    this.page.once("dialog", (d) => d.accept());
    await this.deleteButton.click();
    await this.page.waitForLoadState("domcontentloaded");
    await expect(this.successMessage).toContainText(/deleted/i);
  }
}
