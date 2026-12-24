import { expect, test } from "@playwright/test";

for (const [path, type] of [["/", "Person"], ["/projects/dental-clinic", "SoftwareApplication"], ["/projects/clara", "SoftwareApplication"], ["/projects/mundo-3d", "SoftwareApplication"], ["/projects/cineradar", "SoftwareApplication"], ["/projects/tuhospedaje", "SoftwareApplication"]] as const) {
  test(`${path} contains ${type} structured data`, async ({ page }) => {
    await page.goto(path);
    const data = await page.locator('script[type="application/ld+json"]').allTextContents();
    const objects = data.flatMap((text) => { const value = JSON.parse(text); return Array.isArray(value) ? value : [value]; });
    const match = objects.find((value) => value["@type"] === type);
    expect(match).toBeTruthy();
    if (type === "Person") expect(match.name).toBe("Gino Lencina");
  });
}

test("recruiter and crawler documents are available", async ({ request }) => {
  const llms = await request.get("/llms.txt");
  expect(llms.status()).toBe(200);
  expect(await llms.text()).toMatch(/^# Gino Lencina/);
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Sitemap:");
});
