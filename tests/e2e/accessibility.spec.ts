import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const PAGES = ["/", "/projects/dental-clinic", "/projects/clara", "/projects/mundo-3d", "/projects/cineradar", "/projects/tuhospedaje", "/cv", "/para/ejemplo", "/para/ejemplo/cv", "/pagina-que-no-existe"];

for (const path of PAGES) {
  test(`${path} passes color contrast checks`, async ({ page }) => {
    await page.goto(path);
    const result = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
    expect(result.violations).toEqual([]);
  });

  test(`${path} has no horizontal overflow`, async ({ page }) => {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test("keyboard focus is visible on navigation links and hero actions", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Secciones" });
  const menuButton = nav.getByRole("button", { name: "Menú" });
  if (await menuButton.isVisible()) {
    await menuButton.focus();
    await expect(menuButton).toBeFocused();
    const buttonOutline = await menuButton.evaluate((element) => {
      const style = getComputedStyle(element);
      return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
    });
    expect(buttonOutline.style).not.toBe("none");
    expect(buttonOutline.width).toBeGreaterThan(0);
    await menuButton.click();
  }
  const targets = [
    nav.getByRole("link", { name: "Proyectos" }),
    page.locator("#inicio").getByRole("link", { name: "Ver proyectos" }),
    page.locator("#inicio").getByRole("link", { name: "Contactar" }),
  ];
  for (const target of targets) {
    await target.focus();
    await expect(target).toBeFocused();
    const outline = await target.evaluate((element) => {
      const style = getComputedStyle(element);
      return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
    });
    expect(outline.style).not.toBe("none");
    expect(outline.width).toBeGreaterThan(0);
  }
});

test("keyboard focus is visible on project and return links", async ({ page }) => {
  const cases = [
    { path: "/", target: page.getByRole("complementary", { name: "Proyecto destacado" }).getByRole("link", { name: "Ver caso de estudio" }) },
    { path: "/", target: page.locator("#proyectos article footer").getByRole("link", { name: "Código" }).first() },
    { path: "/projects/dental-clinic", target: page.getByRole("link", { name: "Volver a proyectos" }).first() },
    { path: "/pagina-que-no-existe", target: page.getByRole("link", { name: "Volver al inicio" }) },
  ];
  for (const { path, target } of cases) {
    await page.goto(path);
    await target.focus();
    await expect(target).toBeFocused();
    const outline = await target.evaluate((element) => getComputedStyle(element).outlineStyle);
    expect(outline).not.toBe("none");
  }
});

test("Enter on a navigation link opens its section", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Secciones" });
  const menuButton = nav.getByRole("button", { name: "Menú" });
  const isMobileMenu = await menuButton.isVisible();
  if (isMobileMenu) {
    await menuButton.click();
  }
  const link = nav.getByRole("link", { name: "Experiencia" });
  await link.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#experiencia$/);
  await expect(page.locator("#experiencia")).toBeInViewport();
  if (isMobileMenu) {
    await expect(menuButton).toHaveAttribute("aria-expanded", "false");
  }
});

test("return links are not hidden behind the header", async ({ page }) => {
  for (const [path, name] of [["/projects/dental-clinic", "Volver a proyectos"], ["/pagina-que-no-existe", "Volver al inicio"]]) {
    await page.goto(path);
    const header = (await page.locator("body > header, header").first().boundingBox())!;
    const link = (await page.getByRole("link", { name }).first().boundingBox())!;
    expect(link.y).toBeGreaterThanOrEqual(header.y + header.height);
  }
});

test("Tab moves focus into the header navigation", async ({ page }) => {
  await page.goto("/");
  for (let step = 0; step < 8; step += 1) {
    await page.keyboard.press("Tab");
    const inNav = await page.evaluate(() => Boolean(document.activeElement?.closest("nav")));
    if (inNav) return;
  }
  throw new Error("Tab never reached the header navigation");
});

test("standalone controls provide at least 44px touch targets", async ({ page }) => {
  await page.goto("/");
  const menuButton = page.getByRole("navigation", { name: "Secciones" }).getByRole("button", { name: "Menú" });
  if (await menuButton.isVisible()) {
    await menuButton.click();
  }
  const controls = page.locator(
    [
      "header a",
      "header button",
      "#inicio a",
      "#proyectos a",
      "#contacto a",
      "body > footer a:not(span a)",
    ].join(", "),
  );
  for (const control of await controls.all()) {
    if (!(await control.isVisible())) continue;
    const box = (await control.boundingBox())!;
    const label = await control.evaluate((element) => element.textContent?.trim() || element.getAttribute("href"));
    expect(box.height, `${label} height`).toBeGreaterThanOrEqual(44);
    expect(box.width, `${label} width`).toBeGreaterThanOrEqual(44);
  }
});

test("reduced motion keeps the card fan static", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const durations = await page.locator("#inicio .fan > .card").evaluateAll((cards) =>
    cards.map((card) => getComputedStyle(card).transitionDuration),
  );
  for (const duration of durations) {
    expect(duration.split(",").every((value) => Number.parseFloat(value) === 0)).toBe(true);
  }
  const scrollBehavior = await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);
  expect(scrollBehavior).toBe("auto");
});

test("home and case studies avoid desktop header CLS and pass heading, link and label-name rules", async ({ page }) => {
  await page.addInitScript(() => {
    const win = window as unknown as { __cls: number };
    win.__cls = 0;
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & { hadRecentInput?: boolean; value?: number };
        if (!shift.hadRecentInput) win.__cls += shift.value ?? 0;
      }
    }).observe({ type: "layout-shift", buffered: true });
  });

  await page.goto("/", { waitUntil: "networkidle" });
  const homeCls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls);
  expect(homeCls).toBeLessThan(0.05);

  const homeAxe = await new AxeBuilder({ page })
    .withRules(["heading-order", "label-content-name-mismatch", "link-in-text-block"])
    .analyze();
  expect(homeAxe.violations).toEqual([]);
  await expect(page.locator("#inicio .fan img")).toHaveAttribute("fetchpriority", "high");

  await page.goto("/projects/tuhospedaje", { waitUntil: "networkidle" });
  const caseAxe = await new AxeBuilder({ page })
    .withRules(["heading-order", "label-content-name-mismatch", "link-in-text-block"])
    .analyze();
  expect(caseAxe.violations).toEqual([]);
  await expect(page.locator(".lead .image img")).toHaveAttribute("fetchpriority", "high");
  await expect(page.locator(".lead .image img")).toHaveAttribute("loading", "eager");
});
