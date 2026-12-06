/**
 * Shared types for Admin > Promotions (Catalog Price Rules & Shopping Cart Price Rules).
 */

export type CatalogSimpleAction =
  | "by_percent"
  | "by_fixed"
  | "to_percent"
  | "to_fixed";

export type CartSimpleAction =
  | "by_percent"
  | "by_fixed"
  | "cart_fixed"
  | "buy_x_get_y";

export type CouponType =
  | "1" // No Coupon
  | "2" // Specific Coupon
  | "3"; // Auto

export type FreeShippingOption =
  | "0" // No
  | "1" // For matching items only
  | "2"; // For shipment with matching items

export interface RuleConditionInput {
  /** Attribute or condition label in dropdown, e.g. "Material", "Subtotal", "Total Items Quantity", "Category", "SKU". */
  attribute: string;
  /** Operator text or value, e.g. "is", "equals or greater than", "contains". */
  operator?: string;
  /** Value to match, e.g. "Leather", "500", "3", "Shoes", "TEE-01". */
  value: string;
}

export interface CatalogRuleFormData {
  name: string;
  description?: string;
  isActive?: boolean;
  /** Website option labels or values, e.g. ["US Website"]. */
  websites?: string[];
  /** Customer group option labels, e.g. ["Wholesale"] or ["NOT LOGGED IN", "General"]. */
  customerGroups?: string[];
  /** Date string matching Maho admin format (e.g. "11/12/2026" or "2026-11-12"). */
  fromDate?: string;
  toDate?: string;
  priority?: number;
  conditions?: RuleConditionInput[];
  simpleAction?: CatalogSimpleAction;
  discountAmount?: number;
  discardSubsequentRules?: boolean;
}

export interface CartRuleFormData {
  name: string;
  description?: string;
  isActive?: boolean;
  websites?: string[];
  customerGroups?: string[];
  couponType?: CouponType;
  couponCode?: string;
  usesPerCoupon?: number;
  usesPerCustomer?: number;
  fromDate?: string;
  toDate?: string;
  priority?: number;
  conditions?: RuleConditionInput[];
  simpleAction?: CartSimpleAction;
  discountAmount?: number;
  maxDiscountQty?: number;
  /** Discount Qty Step (Buy X) for Buy X Get Y rules. */
  discountStep?: number;
  applyToShipping?: boolean;
  freeShipping?: FreeShippingOption;
  stopRulesProcessing?: boolean;
  actionConditions?: RuleConditionInput[];
}
