import { readdir } from "node:fs/promises";

export async function publicFiles() {
  const jobPhotos = (await readdir(new URL("../assets/vagas/", import.meta.url), { withFileTypes: true }))
    .filter((entry) => entry.isFile() && /^[a-z0-9]+(?:-[a-z0-9]+)*\.jpg$/u.test(entry.name));

  return new Map([
    ["/original", ["./index.html", "text/html; charset=utf-8"]],
    ["/styles.css", ["./styles.css", "text/css; charset=utf-8"]],
    ["/app.js", ["./app.js", "text/javascript; charset=utf-8"]],
    ["/assets/trampo-ja-garcom.jpg", ["./assets/trampo-ja-garcom.jpg", "image/jpeg"]],
    ["/assets/trampo-ja-marca.svg", ["./assets/trampo-ja-marca.svg", "image/svg+xml"]],
    ["/ui/trampo-ui.css", ["./dist/trampo-ui.css", "text/css; charset=utf-8"]],
    ["/ui/trampo-ui.js", ["./dist/trampo-ui.js", "text/javascript; charset=utf-8"]],
    ["/modelos/styles.css", ["./modelos/styles.css", "text/css; charset=utf-8"]],
    ...jobPhotos.map(({ name }) => [`/assets/vagas/${name}`, [`./assets/vagas/${name}`, "image/jpeg"]]),
    ...["guarulhos", "eventos", "restaurantes", "limpeza", "previa-hirael", "previa-studiova"].map((name) => {
      const path = `/assets/modelos/${name}.jpg`;
      return [path, [`.${path}`, "image/jpeg"]];
    }),
  ]);
}
