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
  const nav = page.getByRole("navigation", { name: "Secciones" });
  const menuButton = nav.getByRole("button", { name: "Menú" });
  if (await menuButton.isVisible()) {
    await menuButton.click();
  }
  const links = nav.getByRole("link");
  await expect(links).toHaveCount(NAV_LINKS.length);
  for (const [index, [name, href]] of NAV_LINKS.entries()) {
    await expect(links.nth(index)).toHaveText(name);
    await expect(links.nth(index)).toHaveAttribute("href", href);
  }
  await expect(page.locator("header").getByRole("link", { name: "Gino Lencina" })).toBeVisible();
});

test("header adapts between inline desktop nav and collapsed mobile button", async ({ page }, testInfo) => {
  const nav = page.getByRole("navigation", { name: "Secciones" });
  const menuButton = nav.getByRole("button", { name: "Menú" });
  if (testInfo.project.name === "desktop") {
    await expect(menuButton).toBeHidden();
    const layout = await nav.evaluate((element) => ({
      fits: element.scrollWidth <= element.clientWidth,
      rows: new Set([...element.querySelectorAll("a")].map((link) => link.getBoundingClientRect().top)).size,
    }));
    expect(layout).toEqual({ fits: true, rows: 1 });
  } else {
    await expect(menuButton).toBeVisible();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  }
});

for (const width of [360, 375, 390]) {
  test(`narrow header collapses cleanly into a single row with a popover menu at ${width} pixels`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const header = page.locator("header.site-header");
    const brand = header.getByRole("link", { name: "Gino Lencina" });
    const menuButton = header.getByRole("button", { name: "Menú" });
    const menu = page.locator("#site-menu");

    await expect(menuButton).toBeVisible();
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeHidden();

    const brandBox = (await brand.boundingBox())!;
    const buttonBox = (await menuButton.boundingBox())!;
    expect(buttonBox.width).toBeGreaterThanOrEqual(44);
    expect(buttonBox.height).toBeGreaterThanOrEqual(44);
    expect(Math.abs(brandBox.y + brandBox.height / 2 - (buttonBox.y + buttonBox.height / 2))).toBeLessThanOrEqual(8);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);

    await menuButton.click();
    await expect(menuButton).toHaveAttribute("aria-expanded", "true");
    await expect(menu).toBeVisible();

    const menuBox = (await menu.boundingBox())!;
    expect(menuBox.x).toBeGreaterThanOrEqual(0);
    expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(width);
    expect(menuBox.y).toBeGreaterThanOrEqual(buttonBox.y + buttonBox.height - 2);

    await page.keyboard.press("Escape");
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeHidden();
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
  await expect(hero.getByRole("heading", { level: 1 })).toHaveText("Hola, soy Gino");
  await expect(hero).toContainText("Desarrollador de software orientado a producto");
  await expect(hero).toContainText("Me interesa entender problemas y construir aplicaciones web, desde la idea inicial hasta su implementación y despliegue.");
  await expect(hero).toContainText("Disponible para trabajar");
  await expect(hero).toContainText("Busco sumarme a un equipo de desarrollo web.");
  await expect(hero).toContainText("San Miguel, Buenos Aires");
  await expect(hero.getByRole("link", { name: "Ver proyectos" })).toHaveAttribute("href", /#proyectos$/);
  await expect(hero.getByRole("link", { name: "Contactar" })).toHaveAttribute("href", /^mailto:/);
  await expect(hero.getByRole("link", { name: "GitHub" })).toHaveAttribute("href", "https://github.com/GinoL221");
  await expect(hero.getByRole("link", { name: "LinkedIn" })).toHaveAttribute("href", "https://www.linkedin.com/in/ginolencina/");
  await expect(hero).not.toContainText("Dental Clinic");
  await expect(hero).not.toContainText("TuHospedaje");
});

test("mobile sections and tilted cards keep room on both sides", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 390, 399, 400, 430, 760]) {
    await page.setViewportSize({ width, height: 844 });
    const gutter = width < 400 ? 20 : 24;
    for (const region of [".site-header", ".home-main", ".site-footer"]) {
      await expect(page.locator(region)).toHaveCSS("padding-inline", `${gutter}px`);
    }
    await expect(page.locator("#inicio .fan")).toHaveCSS("gap", "12px");
    for (const card of await page.locator("#inicio .fan > .card").all()) {
      const box = (await card.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(gutter);
      expect(box.x + box.width).toBeLessThanOrEqual(width - gutter);
    }
    const stack = page.locator("#inicio .card").filter({ has: page.locator(".stack") });
    expect(await stack.evaluate(el => el.scrollHeight <= el.clientHeight)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
  }
});

test("card fan fits tablet widths, also while it is spread", async ({ page }) => {
  const fan = page.locator("#inicio .fan");
  for (const width of [761, 768, 900, 1024, 1039, 1040]) {
    await page.setViewportSize({ width, height: 900 });
    for (const spread of [false, true]) {
      if (spread) await fan.locator(".card").first().hover();
      else await page.mouse.move(0, 0);
      await fan.evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((animation) => animation.finished)));
      for (const card of await fan.locator(".card").all()) {
        const box = (await card.boundingBox())!;
        expect(box.x, `${width}px`).toBeGreaterThanOrEqual(0);
        expect(box.x + box.width, `${width}px`).toBeLessThanOrEqual(width);
        expect(await card.evaluate((el) => el.scrollHeight <= el.clientHeight && el.scrollWidth <= el.clientWidth), `${width}px content`).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    }
  }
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

test("projects lead with TuHospedaje and keep the other projects as articles", async ({ page }) => {
  const projects = page.locator("#proyectos");
  await expect(projects.getByRole("heading", { level: 2, name: "Proyectos" })).toBeVisible();
  const featured = projects.getByRole("complementary", { name: "Proyecto destacado" });
  await expect(featured.getByRole("heading", { level: 3 })).toHaveText("TuHospedaje");
  await expect(featured.getByRole("link", { name: "Ver caso de estudio" })).toHaveAttribute("href", "/projects/tuhospedaje");
  await expect(featured.getByRole("link", { name: "Demo en vivo" })).toHaveAttribute("href", "https://tuhospedaje.ginolencina.com.ar");
  await expect(featured.getByRole("link", { name: "Código" })).toHaveAttribute("href", "https://github.com/GinoL221/TuHospedaje");
  await expect(projects.locator("article")).toHaveCount(4);
});

test("Dental Clinic comes right after TuHospedaje, followed by Clara, Mundo-3D and CineRadar, each with its own case study", async ({ page }, testInfo) => {
  const others = page.locator("#proyectos article");
  const expected = [
    ["Dental Clinic", "/projects/dental-clinic", "https://dental-clinic.ginolencina.com.ar", "https://github.com/GinoL221/Dental-Clinic"],
    ["Clara", "/projects/clara", "https://d1azp2zk5c2nay.cloudfront.net", "https://github.com/GinoL221/clara-aws-hackathon"],
    ["Mundo-3D", "/projects/mundo-3d", "https://mundo-3d.pages.dev", "https://github.com/GinoL221/Mundo-3D"],
    ["CineRadar", "/projects/cineradar", "https://peliradar.netlify.app/", "https://github.com/GinoL221/Buscador_Peliculas"],
  ];
  for (const [index, [title, caseStudy, demo, code]] of expected.entries()) {
    const card = others.nth(index);
    await expect(card.getByRole("heading", { level: 4 })).toContainText(title);
    await expect(card.getByRole("link", { name: "Ver caso de estudio" })).toHaveAttribute("href", caseStudy);
    await expect(card.getByRole("link", { name: "Demo en vivo" })).toHaveAttribute("href", demo);
    await expect(card.getByRole("link", { name: "Código" })).toHaveAttribute("href", code);
  }
  if (testInfo.project.name === "desktop") {
    const rows = await others.evaluateAll((cards) => new Set(cards.map((card) => Math.round(card.getBoundingClientRect().top))).size);
    expect(rows).toBe(2);
    const cols = await page.locator("#proyectos .project-grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    expect(cols).toBe(2);
  }
});

test("experience shows dated entries and skills grouped by layer", async ({ page }) => {
  const experience = page.locator("#experiencia");
  await expect(experience.locator("time").first()).toBeVisible();
  await expect(experience).toContainText("Desarrollo de proyectos independientes y académicos");
  await expect(experience).toContainText("Desarrollo aplicaciones web para gestionar turnos");
  await expect(experience).not.toContainText("sin clientes");
  await expect(experience).not.toContainText("Freelance");
  for (const tool of ["Claude Code", "Codex", "OpenCode", "Pi", "Linux", "AWS", "Python"]) {
    await expect(experience.getByRole("listitem").filter({ hasText: new RegExp(`^${tool}$`) })).toHaveCount(1);
  }
  for (const group of ["Backend", "Frontend", "Bases de datos", "Testing", "Herramientas y metodologías"]) {
    await expect(experience.getByRole("heading", { name: group, exact: true })).toBeVisible();
  }
});

test("formación merges education and certifications", async ({ page }) => {
  const formacion = page.locator("#formacion");
  await expect(formacion.getByRole("heading", { level: 2, name: "Formación" })).toBeVisible();
  await expect(formacion).toContainText("Licenciatura en Sistemas");
  await expect(formacion).toContainText("Professional Developer");
  await expect(formacion.locator(".education-list").getByRole("link", { name: "Ver certificado (PDF)" })).toHaveAttribute("href", "/professional-developer.pdf");
  await expect(formacion.getByRole("heading", { name: "Certificaciones" })).toBeVisible();
  await expect(formacion.locator(".cert-grid")).toContainText("React Developer");
  await expect(formacion.locator(".cert-grid").getByRole("link", { name: /Ver certificado \(PDF\) de React Developer/ })).toHaveAttribute("href", "/react-developer.pdf");
  await expect(formacion.locator(".cert-grid")).toContainText("Patrones de Diseño + Testing");
  await expect(formacion.locator(".cert-grid").getByRole("link", { name: /Ver certificado \(PDF\) de Patrones de Diseño \+ Testing/ })).toHaveAttribute("href", "/patrones-diseno-testing.pdf");
  await expect(formacion.locator(".cert-grid").getByRole("link", { name: /Ver certificado \(PDF\) de Bootcamp Fundamentos de AWS/ })).toHaveAttribute("href", "/bootcamp-fundamentos-aws.pdf");
  await expect(formacion.locator(".cert-grid").getByRole("link", { name: /Ver certificado \(PDF\) de Bootcamp GitHub Agentic AI Developer/ })).toHaveAttribute("href", "/bootcamp-github-agentic-ai.pdf");
  await expect(formacion.getByRole("heading", { name: "IA", exact: true })).toBeVisible();
});

test("about is brief, has no photo and the page closes with contact", async ({ page }) => {
  const about = page.locator("#sobre-mi");
  await expect(about.locator("p")).toHaveCount(2);
  await expect(about.locator("img")).toHaveCount(0);
  await expect(about).toContainText("Empecé a programar con Python y Java durante mi formación universitaria.");
  await expect(about).toContainText("construcción de producto.");
  const contact = page.locator("#contacto");
  await expect(contact.getByRole("link", { name: /@/ })).toHaveAttribute("href", /^mailto:/);
  await expect(contact.getByRole("link", { name: "GitHub" })).toBeVisible();
  await expect(contact.getByRole("link", { name: "LinkedIn" })).toBeVisible();
});
