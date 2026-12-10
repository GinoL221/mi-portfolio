import { expect, test } from "@playwright/test";

const NAV_LINKS = [
  ["Proyectos", "/#proyectos"],
  ["Experiencia", "/#experiencia"],
  ["Formación", "/#formacion"],
  ["Sobre mí", "/#sobre-mi"],
  ["Contacto", "/#contacto"],
] as const;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("header navigation lists the five sections in order", async ({ page }) => {
  const links = page.getByRole("navigation", { name: "Secciones" }).getByRole("link");
  await expect(links).toHaveCount(NAV_LINKS.length);
  for (const [index, [name, href]] of NAV_LINKS.entries()) {
    await expect(links.nth(index)).toHaveText(name);
    await expect(links.nth(index)).toHaveAttribute("href", href);
  }
  await expect(page.locator("header").getByRole("link", { name: "Gino Lencina" })).toBeVisible();
});

for (const width of [360, 375, 390]) {
  test(`all five links fit in one row at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const nav = page.getByRole("navigation", { name: "Secciones" });
    await expect(nav.getByRole("link")).toHaveCount(5);
    const layout = await nav.evaluate((element) => ({
      fits: element.scrollWidth <= element.clientWidth,
      rows: new Set([...element.querySelectorAll("a")].map((link) => link.getBoundingClientRect().top)).size,
    }));
    expect(layout).toEqual({ fits: true, rows: 1 });
  });
}

for (const reducedMotion of ["no-preference", "reduce"] as const) {
  test(`tapping a fan card respects ${reducedMotion} motion`, async ({ browser, page }) => {
    const touch = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 }, reducedMotion });
    try {
      await touch.goto(page.url());
      const card = touch.locator("#inicio .fan > .card").first();
      const resting = await card.evaluate((element) => getComputedStyle(element).transform);
      await card.tap();
      await expect(card).toBeFocused();
      if (reducedMotion === "reduce") {
        await expect(card).toHaveCSS("transform", resting);
      } else {
        await expect(card).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, -6)");
      }
    } finally {
      await touch.close();
    }
  });
}

test("there is no theme toggle in the single light theme", async ({ page }) => {
  await expect(page.getByRole("button", { name: /tema/i })).toHaveCount(0);
  const background = await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor);
  expect(background).toBe("rgb(255, 255, 255)");
});

test("hero introduces Gino with role, availability, location and direct actions", async ({ page }) => {
  const hero = page.locator("#inicio");
  await expect(hero.getByRole("heading", { level: 1 })).toHaveText("Hola, soy Gino Lencina");
  await expect(hero).toContainText("Desarrollador Full Stack — Java, Spring Boot y React");
  await expect(hero).toContainText("Disponible para trabajar");
  await expect(hero).toContainText("San Miguel, Buenos Aires");
  await expect(hero.getByRole("link", { name: "Ver proyectos" })).toHaveAttribute("href", /#proyectos$/);
  await expect(hero.getByRole("link", { name: "Contactar" })).toHaveAttribute("href", /^mailto:/);
  await expect(hero.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/GinoL221");
  await expect(hero.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", "https://www.linkedin.com/in/ginolencina/");
  await expect(hero).not.toContainText("Dental Clinic");
});

test("card fan shows four cards inside the viewport", async ({ page }) => {
  const cards = page.locator("#inicio .fan > .card");
  await expect(cards).toHaveCount(4);
  await page.waitForTimeout(700);
  const viewportWidth = page.viewportSize()!.width;
  for (const card of await cards.all()) {
    await expect(card).toBeVisible();
    const box = (await card.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth);
  }
});

test("projects lead with Dental Clinic and keep the other projects as articles", async ({ page }) => {
  const projects = page.locator("#proyectos");
  await expect(projects.getByRole("heading", { level: 2, name: "Proyectos" })).toBeVisible();
  const featured = projects.getByRole("complementary", { name: "Proyecto destacado" });
  await expect(featured).toContainText("Dental Clinic");
  await expect(featured.getByRole("link", { name: "Ver caso de estudio" })).toHaveAttribute("href", "/projects/dental-clinic");
  const others = projects.locator("article");
  expect(await others.count()).toBeGreaterThanOrEqual(3);
  for (const article of await others.all()) {
    await expect(article.locator("footer").getByRole("link", { name: "Código" })).toHaveAttribute("href", /github\.com/);
  }
  await expect(projects).not.toContainText("TuHospedaje");
});

test("experience shows dated entries and skills grouped by layer", async ({ page }) => {
  const experience = page.locator("#experiencia");
  await expect(experience.locator("time").first()).toBeVisible();
  for (const group of ["Backend", "Frontend", "Bases de datos", "Testing", "Herramientas y metodologías"]) {
    await expect(experience.getByRole("heading", { name: group, exact: true })).toBeVisible();
  }
});

test("formación merges education and certifications", async ({ page }) => {
  const formacion = page.locator("#formacion");
  await expect(formacion.getByRole("heading", { level: 2, name: "Formación" })).toBeVisible();
  await expect(formacion).toContainText("Licenciatura en Sistemas");
  await expect(formacion.getByRole("heading", { name: "Certificaciones" })).toBeVisible();
  await expect(formacion.getByRole("heading", { name: "IA", exact: true })).toBeVisible();
});

test("about is brief, has no photo and the page closes with contact", async ({ page }) => {
  const about = page.locator("#sobre-mi");
  await expect(about.locator("p")).toHaveCount(2);
  await expect(about.locator("img")).toHaveCount(0);
  await expect(about).toContainText("Gino Lencina");
  const contact = page.locator("#contacto");
  await expect(contact.getByRole("link", { name: /@/ })).toHaveAttribute("href", /^mailto:/);
  await expect(contact.getByRole("link", { name: "GitHub" })).toBeVisible();
  await expect(contact.getByRole("link", { name: "LinkedIn" })).toBeVisible();
});
