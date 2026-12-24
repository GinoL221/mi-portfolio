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
  await expect(main).toContainText("Desarrollo de proyectos independientes y académicos");
  await expect(main).toContainText("Desarrollador de software orientado a producto");
  await expect(main).toContainText("Empecé a programar con Python y Java");
  await expect(main).not.toContainText("Freelance");
  await expect(main).toContainText("Licenciatura en Sistemas");
  await expect(main).toContainText("Professional Developer");
  await expect(main).toContainText("Certified Tech Developer");
  await expect(main).toContainText("Dental Clinic");
  await expect(main).toContainText("Clara");
  await expect(main).toContainText("Mundo-3D");
  await expect(main).toContainText("CineRadar");
  await expect(main).toContainText("TuHospedaje");
  await expect(page.locator("header.site-header, footer.site-footer")).toHaveCount(0);
});

test("the identity band sits beside the reading column and stacks above it on a narrow screen", async ({ page }, testInfo) => {
  await page.goto("/cv");
  const side = page.locator(".cv-side");
  const reading = page.locator(".cv-main");
  await expect(side.getByRole("heading", { level: 2, name: "Habilidades" })).toBeVisible();
  await expect(reading.getByRole("heading", { level: 2, name: "Sobre m\u00ed" })).toBeVisible();
  const sideBox = await side.boundingBox();
  const readingBox = await reading.boundingBox();
  expect(sideBox).not.toBeNull();
  expect(readingBox).not.toBeNull();
  if (!sideBox || !readingBox) return;
  expect(await side.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe("rgb(241, 239, 252)");
  if (testInfo.project.name === "mobile") {
    expect(sideBox.y + sideBox.height).toBeLessThanOrEqual(readingBox.y + 1);
    expect(Math.abs(sideBox.x - readingBox.x)).toBeLessThanOrEqual(2);
  } else {
    expect(sideBox.x + sideBox.width).toBeLessThanOrEqual(readingBox.x + 2);
    expect(sideBox.y).toBeLessThanOrEqual(readingBox.y + 2);
    expect(readingBox.y).toBeLessThan(sideBox.y + sideBox.height);
  }
});

test("the CV PDF is served as a PDF", async ({ request }) => {
  const response = await request.get("/cv-gino-lencina.pdf");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"] ?? "").toMatch(/application\/pdf/i);
});
