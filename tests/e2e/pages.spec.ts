import { expect, test } from "@playwright/test";

test("case study provides readable content and a return link", async ({ page }) => {
  await page.goto("/projects/dental-clinic");
  await expect(page.getByRole("link", { name: "Volver a proyectos" }).first()).toHaveAttribute("href", "/#proyectos");
  await expect(page.getByRole("link", { name: "Demo en vivo" })).toHaveAttribute("href", "https://dental-clinic.ginolencina.com.ar");
  await expect(page.getByRole("link", { name: "Código" })).toHaveAttribute("href", "https://github.com/GinoL221/Dental-Clinic");
  await expect(page.locator(".case-study-content h2").first()).toBeVisible();
  await expect(page.locator(".case-study-content :not(pre) > code").first()).toBeVisible();
  const diagram = page.locator("figure.architecture-diagram");
  await expect(diagram).toBeVisible();
  await diagram.getByRole("button", { name: /Ampliar diagrama/i }).click();
  const dialog = page.locator("dialog.diagram-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("svg [data-node]")).toHaveCount(8);
  const authFlow = dialog.getByRole("button", { name: /Sesión BFF sin localStorage/i });
  await authFlow.click();
  await expect(authFlow).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.locator(".diagram-inspector")).toContainText("httpOnly");
  await dialog.locator('svg [data-node="backend"]').click();
  await expect(dialog.locator(".diagram-inspector")).toContainText("Spring Boot 4.1");
  await expect(dialog.locator(".diagram-inspector")).toContainText("Si falla");
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).not.toBeVisible();
});

test("Clara case study links its demo and code", async ({ page }) => {
  await page.goto("/projects/clara");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Clara");
  await expect(page.getByRole("link", { name: "Demo en vivo" })).toHaveAttribute("href", "https://d1azp2zk5c2nay.cloudfront.net");
  await expect(page.getByRole("link", { name: "Código" })).toHaveAttribute("href", "https://github.com/GinoL221/clara-aws-hackathon");
  await expect(page.locator(".case-study-content h2").first()).toBeVisible();
  const diagram = page.locator("figure.architecture-diagram");
  await expect(diagram).toBeVisible();
  await diagram.getByRole("button", { name: /Ampliar diagrama/i }).click();
  const dialog = page.locator("dialog.diagram-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("svg [data-node]")).toHaveCount(8);
  const ocrFlow = dialog.getByRole("button", { name: /Foto con OCR y respaldo/i });
  await ocrFlow.click();
  await expect(ocrFlow).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.locator(".diagram-inspector")).toContainText("Textract");
  await dialog.locator('svg [data-node="bedrock"]').click();
  await expect(dialog.locator(".diagram-inspector")).toContainText("Amazon Bedrock");
  await expect(dialog.locator(".diagram-inspector")).toContainText("Si falla");
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).not.toBeVisible();
});

test("Clara case study shows a captioned screenshot gallery", async ({ page }) => {
  await page.goto("/projects/clara");
  const gallery = page.getByRole("region", { name: "Capturas" });
  const figures = gallery.locator("figure");
  await expect(figures).toHaveCount(2);
  await expect(figures.nth(0).locator("figcaption")).toHaveText("Primero el nivel de riesgo, después qué hacer.");
  await expect(figures.nth(1).locator("figcaption")).toHaveText("En un celular de 360 px, la jerarquía se mantiene.");
  for (const figure of await figures.all()) {
    await expect(figure.locator("img")).toBeVisible();
    expect((await figure.locator("img").getAttribute("alt"))?.length).toBeGreaterThan(20);
  }
});

test("case studies without a gallery render no screenshot region", async ({ page }) => {
  await page.goto("/projects/mundo-3d");
  await expect(page.getByRole("region", { name: "Capturas" })).toHaveCount(0);
  await page.locator(".lead .image button").click();
  const dialog = page.locator("dialog.gallery-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".gallery-dialog-stage img")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Siguiente" })).toHaveCount(0);
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).not.toBeVisible();
});

test("screenshot gallery opens in a modal dialog with next, previous and keyboard navigation", async ({ page }) => {
  await page.goto("/projects/tuhospedaje");
  const gallery = page.getByRole("region", { name: "Capturas" });
  const figures = gallery.locator("figure");
  const firstCaption = (await figures.nth(0).locator("figcaption").textContent())!.trim();
  const secondCaption = (await figures.nth(1).locator("figcaption").textContent())!.trim();
  const lastCaption = (await figures.nth(3).locator("figcaption").textContent())!.trim();

  await page.locator(".lead .image button").click();
  const dialog = page.locator("dialog.gallery-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".gallery-counter")).toHaveText("1 / 5");
  await expect(dialog.locator(".gallery-dialog-caption")).toContainText("TuHospedaje");

  const stageImg = dialog.locator(".gallery-dialog-stage img");
  await expect(stageImg).toBeVisible();
  expect(await stageImg.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  const stageBox = (await dialog.locator(".gallery-dialog-stage").boundingBox())!;
  const imgBox = (await stageImg.boundingBox())!;
  expect(imgBox.height).toBeLessThanOrEqual(stageBox.height + 1);
  expect(imgBox.width).toBeLessThanOrEqual(stageBox.width + 1);

  await dialog.getByRole("button", { name: "Siguiente" }).click();
  await expect(dialog.locator(".gallery-counter")).toHaveText("2 / 5");
  await expect(dialog.locator(".gallery-dialog-caption")).toHaveText(firstCaption);

  await page.keyboard.press("ArrowLeft");
  await expect(dialog.locator(".gallery-counter")).toHaveText("1 / 5");

  await dialog.getByRole("button", { name: "Anterior" }).click();
  await expect(dialog.locator(".gallery-counter")).toHaveText("5 / 5");
  await expect(dialog.locator(".gallery-dialog-caption")).toHaveText(lastCaption);

  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).not.toBeVisible();

  await figures.nth(1).locator("button.gallery-trigger").click();
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".gallery-counter")).toHaveText("3 / 5");
  await expect(dialog.locator(".gallery-dialog-caption")).toHaveText(secondCaption);

  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).not.toBeVisible();
});

test("Mundo-3D case study links its demo and code", async ({ page }) => {
  await page.goto("/projects/mundo-3d");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Mundo-3D");
  await expect(page.getByRole("link", { name: "Demo en vivo" })).toHaveAttribute("href", "https://mundo-3d.pages.dev");
  await expect(page.getByRole("link", { name: "Código" })).toHaveAttribute("href", "https://github.com/GinoL221/Mundo-3D");
  await expect(page.locator(".case-study-content h2").first()).toBeVisible();
  const diagram = page.locator("figure.architecture-diagram");
  await expect(diagram).toBeVisible();
  await diagram.getByRole("button", { name: /Ampliar diagrama/i }).click();
  const dialog = page.locator("dialog.diagram-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("svg [data-node]")).toHaveCount(8);
  const checkoutFlow = dialog.getByRole("button", { name: /Checkout idempotente y QR/i });
  await checkoutFlow.click();
  await expect(checkoutFlow).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.locator(".diagram-inspector")).toContainText("idempotencia");
  await dialog.locator('svg [data-node="control"]').click();
  await expect(dialog.locator(".diagram-inspector")).toContainText("Plano de control");
  await expect(dialog.locator(".diagram-inspector")).toContainText("Si falla");
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).not.toBeVisible();
});

test("CineRadar case study links its demo, code and captioned gallery", async ({ page }) => {
  await page.goto("/projects/cineradar");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("CineRadar");
  await expect(page.getByRole("link", { name: "Demo en vivo" })).toHaveAttribute("href", "https://peliradar.netlify.app/");
  await expect(page.getByRole("link", { name: "Código" })).toHaveAttribute("href", "https://github.com/GinoL221/Buscador_Peliculas");
  await expect(page.locator(".case-study-content h2").first()).toBeVisible();
  const diagram = page.locator("figure.architecture-diagram");
  await expect(diagram).toBeVisible();
  await diagram.getByRole("button", { name: /Ampliar diagrama/i }).click();
  const dialog = page.locator("dialog.diagram-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("svg [data-node]")).toHaveCount(8);
  const searchFlow = dialog.getByRole("button", { name: /Búsqueda sin carreras/i });
  await searchFlow.click();
  await expect(searchFlow).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.locator(".diagram-inspector")).toContainText("AbortController");
  await dialog.locator('svg [data-node="store"]').click();
  await expect(dialog.locator(".diagram-inspector")).toContainText("useCollection");
  await expect(dialog.locator(".diagram-inspector")).toContainText("Si falla");
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).not.toBeVisible();
  const gallery = page.getByRole("region", { name: "Capturas" });
  const figures = gallery.locator("figure");
  await expect(figures).toHaveCount(3);
  for (const figure of await figures.all()) {
    await expect(figure.locator("img")).toBeVisible();
    expect((await figure.locator("img").getAttribute("alt"))?.length).toBeGreaterThan(20);
  }
});

test("architecture diagram dialog keeps all nodes visible in side-panel desktop and stacked tablet layouts", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "Tests responsive desktop and tablet dialog viewports");

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto("/projects/cineradar");
  await page.locator("figure.architecture-diagram").getByRole("button", { name: /Ampliar diagrama/i }).click();

  const dialog = page.locator("dialog.diagram-dialog");
  const body = dialog.locator(".diagram-dialog-body");
  const inspector = dialog.locator(".diagram-inspector");

  await dialog.getByRole("button", { name: /Única fuente y resiliencia/i }).click();
  const desktopBody = (await body.boundingBox())!;
  const desktopInspector = (await inspector.boundingBox())!;
  expect(desktopInspector.x).toBeGreaterThanOrEqual(desktopBody.x + desktopBody.width - 2);
  expect(await body.evaluate((el) => el.scrollHeight <= el.clientHeight + 2)).toBe(true);

  for (const node of await dialog.locator("svg [data-node]").all()) {
    const box = (await node.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(desktopBody.y - 1);
    expect(box.y + box.height).toBeLessThanOrEqual(desktopBody.y + desktopBody.height + 1);
  }

  await page.setViewportSize({ width: 820, height: 700 });
  const tabletBody = (await body.boundingBox())!;
  const tabletInspector = (await inspector.boundingBox())!;
  expect(tabletInspector.y).toBeGreaterThanOrEqual(tabletBody.y + tabletBody.height - 2);

  for (const node of await dialog.locator("svg [data-node]").all()) {
    const box = (await node.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(tabletBody.y - 1);
    expect(box.y + box.height).toBeLessThanOrEqual(tabletBody.y + tabletBody.height + 1);
  }
});

test("TuHospedaje case study links its live demo, code and captioned gallery", async ({ page }) => {
  await page.goto("/projects/tuhospedaje");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("TuHospedaje");
  await expect(page.getByRole("link", { name: "Demo en vivo" })).toHaveAttribute("href", "https://tuhospedaje.ginolencina.com.ar");
  await expect(page.getByRole("link", { name: "Código" })).toHaveAttribute("href", "https://github.com/GinoL221/TuHospedaje");
  await expect(page.locator(".case-study-content h2").first()).toBeVisible();
  const diagram = page.locator("figure.architecture-diagram");
  await expect(diagram).toBeVisible();
  const diagramImg = diagram.locator("img");
  await expect(diagramImg).toBeVisible();
  await expect(diagramImg).toHaveAttribute("src", "/diagrams/tuhospedaje-arquitectura.svg");
  expect((await diagramImg.getAttribute("alt"))?.length).toBeGreaterThan(40);
  expect(await diagramImg.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect((await diagramImg.boundingBox())!.width).toBeGreaterThanOrEqual(600);
  await expect(diagram.locator("figcaption")).toBeVisible();
  const trigger = diagram.getByRole("button", { name: /Ampliar diagrama/i });
  await expect(trigger).toBeVisible();
  await trigger.click();
  const dialog = page.locator("dialog.diagram-dialog");
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/projects\/tuhospedaje\/?$/);
  await expect(dialog.locator("svg [data-node]")).toHaveCount(8);
  const outboxFlow = dialog.getByRole("button", { name: /Correo por outbox/i });
  await outboxFlow.click();
  await expect(outboxFlow).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.locator(".diagram-inspector")).toContainText("FOR UPDATE SKIP LOCKED");
  await expect(dialog.locator('svg [data-node="client"]')).toHaveClass(/is-dimmed/);
  await expect(dialog.locator('svg [data-node="outbox"]')).toHaveClass(/is-active/);
  await dialog.locator('svg [data-node="db"]').click();
  await expect(dialog.locator(".diagram-inspector")).toContainText("MariaDB 10.11 + Flyway");
  await expect(dialog.locator(".diagram-inspector")).toContainText("Si falla");
  await dialog.getByRole("button", { name: "Vista completa" }).click();
  await expect(dialog.locator('svg [data-node="client"]')).not.toHaveClass(/is-dimmed/);
  await dialog.getByRole("button", { name: "Cerrar" }).click();
  await expect(dialog).not.toBeVisible();
  const gallery = page.getByRole("region", { name: "Capturas" });
  const figures = gallery.locator("figure");
  await expect(figures).toHaveCount(4);
  for (const figure of await figures.all()) {
    await expect(figure.locator("img")).toBeVisible();
    expect((await figure.locator("img").getAttribute("alt"))?.length).toBeGreaterThan(20);
  }
});

test("404 provides a heading and return home", async ({ page }) => {
  await page.goto("/missing-page");
  await expect(page.getByRole("heading", { name: "Página no encontrada" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Volver al inicio" })).toHaveAttribute("href", "/");
});

test("footer provides navigation, attribution and copyright", async ({ page }) => {
  await page.goto("/");
  const footer = page.locator(".site-footer");
  await expect(footer.getByRole("link", { name: "Inicio" })).toHaveAttribute("href", "/");
  await expect(footer.getByRole("link", { name: "Contacto" })).toHaveAttribute("href", "/#contacto");
  await expect(footer.getByRole("link", { name: "Gino" })).toHaveAttribute("href", "https://www.linkedin.com/in/ginolencina/");
  await expect(footer).toContainText(/©\s*\d{4}\s*Gino/);
});
