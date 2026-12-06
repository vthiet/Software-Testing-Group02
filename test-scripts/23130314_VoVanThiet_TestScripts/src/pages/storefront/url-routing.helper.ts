import { expect, type Page } from "@playwright/test";

/**
 * Kiểm tra mã HTTP/redirect ở mức request (không follow redirect).
 * Dùng cho TC_CAT_015, 016, 017, 022, 023, 028.
 */
export class UrlRoutingHelper {
  constructor(private readonly page: Page) {}

  async getStatus(path: string): Promise<{ status: number; location: string | null }> {
    const res = await this.page.request.get(normalize(path), { maxRedirects: 0 });
    return { status: res.status(), location: res.headers()["location"] ?? null };
  }

  async expectStatus(path: string, status: number): Promise<void> {
    expect((await this.getStatus(path)).status, `GET ${path}`).toBe(status);
  }

  /** TC_CAT_022: URL cũ -> 301 sang URL mới. */
  async expectPermanentRedirect(oldPath: string, newPath: string): Promise<void> {
    const { status, location } = await this.getStatus(oldPath);
    expect(status).toBe(301);
    expect(location).not.toBeNull();
    expect(normalizeLocation(location!)).toBe(normalizePath(newPath));
  }
}

function normalize(p: string): string {
  return p.startsWith("http") || p.startsWith("/") ? p : `/${p}`;
}

function normalizePath(path: string): string {
  const pathname = new URL(normalize(path), "http://localhost").pathname;
  return pathname.replace(/\/+$/, "") || "/";
}

function normalizeLocation(location: string): string {
  return normalizePath(location);
}
