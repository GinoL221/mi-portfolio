import { expect, test } from "@playwright/test";

const PAGE = "/para/ejemplo";

test("the proposal page greets the company, shows the message and the role", async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveText("Hola, equipo de Empresa Ejemplo");
  await expect(main).toContainText("Desarrollador Full Stack (ejemplo)");
  await expect(main.locator(".proposal-message")).toContainText("mensaje de ejemplo");
});

test("the proposal page lists only the selected projects, in the frontmatter order", async ({ page }) => {
  await page.goto(PAGE);
  const titles = await page.locator("main .project-card h4").allTextContents();
  expect(titles).toHaveLength(2);
  expect(titles[0]).toMatch(/^Clara/);
  expect(titles[1]).toMatch(/^Dental Clinic/);
  await expect(page.locator("main")).not.toContainText("Mundo-3D");
});

test("the proposal page orders the stack as the proposal asks", async ({ page }) => {
  await page.goto(PAGE);
  const categories = await page.locator("#stack h4").allTextContents();
  expect(categories.slice(0, 2)).toEqual(["Frontend", "Backend"]);
  expect(categories).toHaveLength(5);
});

test("the proposal page offers its own CV PDF", async ({ page, request }) => {
  await page.goto(PAGE);
  const link = page.getByRole("link", { name: "Descargar CV para este puesto" });
  await expect(link).toHaveAttribute("href", "/para/ejemplo/cv-gino-lencina.pdf");
  expect(await link.getAttribute("download")).not.toBeNull();
  const box = await link.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  const response = await request.get("/para/ejemplo/cv-gino-lencina.pdf");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"] ?? "").toMatch(/application\/pdf/i);
});

test("the tailored CV page is noindex and follows the proposal order", async ({ page }) => {
  await page.goto(`${PAGE}/cv`);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const titles = await page.locator("main .cv-project h3").allTextContents();
  expect(titles.map((title) => title.split(" ")[0])).toEqual(["Clara", "Dental"]);
  await expect(page.locator("main")).toContainText("Desarrollador de software orientado a producto");
  await expect(page.locator("header.site-header, footer.site-footer")).toHaveCount(0);
});

test("the public home does not link to proposals", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator('a[href*="/para"]')).toHaveCount(0);
});
