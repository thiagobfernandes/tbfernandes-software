// Run on a local, disposable instance with Mathematics already imported.
// node scripts/check-study-workspace.mjs before|after http://127.0.0.1:8095 ./screenshots
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { createRequire } from "node:module";

const [phase, origin, destination] = process.argv.slice(2);
assert(
  ["before", "after"].includes(phase) && destination,
  "Informe before|after, a origem local e a pasta de saída.",
);
assert(
  ["localhost", "127.0.0.1", "[::1]"].includes(new URL(origin).hostname),
  "Use a prévia local.",
);
const { chromium } = createRequire(import.meta.url)(
  process.env.PLAYWRIGHT_MODULE || "playwright",
);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    deviceScaleFactor: 1,
  });
  const response = await page.request.get(
    new URL("/api/v1/course-library", origin).href,
  );
  assert(response.ok(), "A API local precisa estar disponível.");
  const { items } = await response.json();
  const content = new Map(items.map((item) => [item.id, item]));
  const video = items.find((item) => item.kind === "video");
  assert(video, "Importe o curso na prévia local.");
  const lesson = content.get(video.parent);
  let course = lesson;
  while (course.parent) course = content.get(course.parent);
  await page.goto(
    new URL(
      "/studies?" +
        new URLSearchParams({ course: course.id, lesson: lesson.id }),
      origin,
    ).href,
  );
  await page
    .getByRole("heading", { name: lesson.title, exact: true })
    .first()
    .waitFor();
  await page
    .getByRole("tab", { name: /^Vídeo$|^Videoaula$/ })
    .first()
    .click();
  await page.locator(".aspect-video").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await mkdir(destination, { recursive: true });
  const capture = (name) =>
    page.screenshot({
      path: resolve(destination, phase + "-" + name + ".png"),
      animations: "disabled",
    });
  const metrics = await page.evaluate(() => {
    const rect = (element) => element?.getBoundingClientRect().toJSON() ?? null;
    const center = document.querySelector('[aria-label="Conteúdo da aula"]');
    const ancestors = [];
    for (let node = center; node; node = node.parentElement) {
      const css = getComputedStyle(node);
      ancestors.push({
        element: node.tagName,
        class: node.className,
        rect: rect(node),
        display: css.display,
        maxWidth: css.maxWidth,
        minHeight: css.minHeight,
        overflowX: css.overflowX,
        overflowY: css.overflowY,
        marginInline: css.marginInline,
        paddingInline: css.paddingInline,
      });
    }
    return {
      ancestors,
      workspace: rect(document.querySelector("[data-study-workspace]")),
      main: rect(document.querySelector("main")),
      header: rect(document.querySelector("main")?.previousElementSibling),
      tree: rect(document.querySelector("#lesson-course-tree")),
      center: rect(center),
      notes: rect(document.querySelector("#lesson-notebook")),
      scope: rect(document.querySelector("#lesson-notebook select")),
      video: rect(document.querySelector(".aspect-video")),
      width: innerWidth,
      height: innerHeight,
      documentWidth: document.documentElement.scrollWidth,
      documentHeight: document.documentElement.scrollHeight,
    };
  });
  await writeFile(
    resolve(destination, phase + "-dimensoes.json"),
    JSON.stringify(metrics, null, 2),
  );
  await capture("desktop");
  if (phase === "after") {
    const { workspace, header, main, tree, center, notes, scope, video } =
      metrics;
    const near = (a, b) => assert(Math.abs(a - b) <= 2, `${a} ≠ ${b}`);
    near(workspace.width, main.width);
    near(workspace.x, main.x);
    near(workspace.y, header.bottom);
    near(workspace.bottom, metrics.height);
    near(tree.y, workspace.y);
    near(tree.right, center.x);
    near(center.right, notes.x);
    near(notes.height, workspace.height);
    near(metrics.width, metrics.documentWidth);
    near(metrics.height, metrics.documentHeight);

    assert(
      Math.abs(video.width / video.height - 16 / 9) < 0.03 &&
        video.width >= center.width - 48,
    );
    assert(scope.width > 0 && scope.right <= notes.right);
    const panel = page
      .getByRole("tabpanel")
      .filter({ has: page.locator(".aspect-video") });
    const heading = page.getByRole("heading", { level: 1 }),
      footer = page.getByRole("navigation", { name: "Sequência de aulas" });
    const top = await heading.boundingBox(),
      bottom = await footer.boundingBox();
    await panel.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
    near((await heading.boundingBox()).y, top.y);
    near((await footer.boundingBox()).y, bottom.y);
    await page.getByRole("button", { name: "Aulas", exact: true }).click();
    near(
      (await page.locator('[aria-label="Conteúdo da aula"]').boundingBox())
        .width,
      center.width + tree.width,
    );
    await page.getByRole("button", { name: "Caderno", exact: true }).click();
    near(
      (await page.locator('[aria-label="Conteúdo da aula"]').boundingBox())
        .width,
      workspace.width,
    );
    await capture("expandido");
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.getByRole("button", { name: "Aulas", exact: true }).click();
    await page.getByRole("button", { name: "Caderno", exact: true }).click();
    await capture("desktop-1920");
    await page.setViewportSize({ width: 390, height: 844 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await capture("celular");
    await page.getByRole("button", { name: "Caderno", exact: true }).click();
    await page.getByRole("tab", { name: "Tutor IA" }).click();
    await page.getByRole("textbox", { name: "Dúvida para o tutor" }).waitFor();
    if (process.env.STUDY_TEST_PDF) {
      await page.goto(new URL("/studies?tab=presentations", origin).href);
      await page.getByRole("button", { name: "Importar apresentação" }).click();
      await page
        .getByLabel("Título", { exact: true })
        .fill("Revisão visual de estudos");
      await page
        .locator('input[type="file"]')
        .setInputFiles(process.env.STUDY_TEST_PDF);
      await page
        .locator('form button[type="submit"], form button:not([type])')
        .last()
        .click();
      const canvas = page.getByRole("region", { name: "Conteúdo do material" });
      await canvas.locator("img").first().waitFor();
      for (const [width, height] of [
        [1366, 768],
        [1920, 1080],
      ]) {
        await page.setViewportSize({ width, height });
        const pane = await canvas.boundingBox();
        assert(pane.width > width * 0.4 && pane.height > height * 0.65);
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await capture("apresentacao-" + width);
      }
      await page.getByRole("button", { name: "Próxima página" }).click();
      assert(new URL(page.url()).searchParams.get("page") === "2");
      await page.keyboard.press("ArrowLeft");
      await page.waitForURL((url) => url.searchParams.get("page") === "1");
    }
    await page.goto(new URL("/learning", origin).href);
    await page
      .getByRole("heading", { name: "Aprendizado", exact: true })
      .waitFor();
    assert.equal(await page.locator("[data-study-workspace]").count(), 0);
  }
} finally {
  await browser.close();
}
