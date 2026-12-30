// Serve version-matched MediaPipe WASM locally instead of depending on a runtime CDN.
import { mkdir, copyFile } from "node:fs/promises";
import { resolve } from "node:path";
const destination = resolve("public/vendor/mediapipe");
await mkdir(destination, { recursive: true });
for (const name of [
  "vision_wasm_internal.js",
  "vision_wasm_internal.wasm",
  "vision_wasm_nosimd_internal.js",
  "vision_wasm_nosimd_internal.wasm",
]) {
  await copyFile(
    resolve("node_modules/@mediapipe/tasks-vision/wasm", name),
    resolve(destination, name),
  );
}
console.log("Prepared version-matched local MediaPipe runtime.");
