export type CheckoutStepId = "login" | "billing" | "shipping" | "shipping_method" | "payment" | "review";

export interface AddressData {
  firstName: string;
  lastName: string;
  /** Chỉ có trên form Billing của khách vãng lai */
  email?: string;
  company?: string;
  street: string;
  city: string;
  /** Tên hiển thị của tỉnh/bang (dropdown hoặc text tùy quốc gia) */
  region?: string;
  postcode: string;
  /**
   * Tên quốc gia hiển thị trong dropdown, ví dụ "United States", "Vietnam".
   * TODO(BUSINESS): tài liệu TC_CHK_001/002 không nói quốc gia của "Ho Chi Minh"/"Da Nang" (giả định Vietnam).
   * Cần xác nhận Vietnam nằm trong "Allow Countries" của General và của phương thức vận chuyển.
   */
  country?: string;
  telephone: string;
}

export interface CreditCardData {
  type?: string;
  owner?: string;
  number: string;
  expMonth: string;
  expYear: string;
  cvv: string;
}
