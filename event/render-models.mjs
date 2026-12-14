// Render static WebP versions of the actual Three.js meshes for WebGL fallback.
import { chromium } from "@playwright/test";
import sharp from "sharp";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage();
  await page.goto("http://localhost:4173/event/gallery.mjs");
  const shots = await page.evaluate(async () => {
    const { models } = await import("/event/sculptures.js");
    const T = await import("/event/vendor/three.module.js");
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
    const camera = new T.PerspectiveCamera(32, 1, 0.1, 50);
    camera.position.z = 11;
    const images = {};
    for (const [name, create] of Object.entries(models)) {
      const scene = new T.Scene(),
        pivot = new T.Group(),
        model = create();
      const w = name === "bee" ? 1400 : 850,
        h = name === "bee" ? 1200 : 850;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      pivot.scale.setScalar(
        (11 * Math.tan((16 * Math.PI) / 180)) / model.extent,
      );
      pivot.add(model.root);
      scene.add(pivot);
      model.update(0, 0);
      renderer.render(scene, camera);
      images[name] = renderer.domElement.toDataURL().split(",")[1];
    }
    return images;
  });
  for (const [name, data] of Object.entries(shots)) {
    const out = await sharp(Buffer.from(data, "base64"))
      .resize(name === "bee" ? 1100 : 640)
      .webp({ quality: 89 })
      .toFile("assets/editorial/" + name + "-model.webp");
    console.log(name, out.size);
  }
} finally {
  await browser.close();
}
