import { expect, test } from "@playwright/test";

test("the hero offers a CV download", async ({ page }) => {
  await page.goto("/");
  const link = page.locator("#inicio").getByRole("link", { name: "Descargar CV" });
  await expect(link).toHaveAttribute("href", "/cv-gino-lencina.pdf");
  expect(await link.getAttribute("download")).not.toBeNull();
  const box = await link.boundingBox();
  expect(box).not.toBeNull();
  expect(box?.height).toBeGreaterThanOrEqual(44);
  expect(box?.width).toBeGreaterThanOrEqual(44);
});

test("the CV page lists the profile and case studies without indexing", async ({ page }) => {
  await page.goto("/cv");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Gino Lencina");
  await expect(main).toContainText("ginolencina@gmail.com");
  await expect(main).toContainText("Freelance Full Stack Developer");
  await expect(main).toContainText("Licenciatura en Sistemas");
  await expect(main).toContainText("Certified Tech Developer");
  await expect(main).toContainText("Dental Clinic");
  await expect(main).toContainText("Clara");
  await expect(main).toContainText("Mundo-3D");
  await expect(page.locator("header.site-header, footer.site-footer")).toHaveCount(0);
});

test("the CV PDF is served as a PDF", async ({ request }) => {
  const response = await request.get("/cv-gino-lencina.pdf");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"] ?? "").toMatch(/application\/pdf/i);
});
