import { type Dialog, expect, type Locator } from "@playwright/test";
import { AdminBasePage } from "./admin-base.page";

/** System > Cache Management. Nhiều TC yêu cầu "Flush Cache" sau khi Save. */
export class AdminCachePage extends AdminBasePage {
  private get flushCacheButton(): Locator {
    return this.page.getByRole("button", { name: /Flush (Cache Storage|& Apply Updates|(Maho |Magento |OpenMage )?Cache$)/i }).first();
  }

  async open(): Promise<void> {
    await this.navigateMenu("System", "Cache Management");
  }

  async flushCache(): Promise<void> {
    await this.open();
    const onDialog = (d: Dialog) => d.accept();
    this.page.on("dialog", onDialog);
    try {
      await this.flushCacheButton.click();
    } finally {
      this.page.off("dialog", onDialog);
    }
    await expect(this.successMessage).toContainText(/flushed|refreshed/i);
  }
}
