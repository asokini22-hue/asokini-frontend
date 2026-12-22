import { readFileSync, writeFileSync } from "node:fs";

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error("Expected input.json and new-output.json");
const data = JSON.parse(readFileSync(input, "utf8").replace(/^\uFEFF/, ""));
const version = data.containerVersion;
if (version?.container?.publicId !== "GTM-T4WD5JW4") throw new Error("Unexpected container");

// Only modify the Meta tags identified in the published Asokini container.
const htmlPixels = { 26: "1556670032312549", 75: "1733701318035292" };
const templates = ["116", "117", "118", "119", "120"];
for (const id of [...Object.keys(htmlPixels), ...templates]) {
  const tag = version.tag.find(t => String(t.tagId) === id);
  const params = tag?.parameter ?? [];
  const html = params.find(p => p.key === "html")?.value ?? "";
  const matches = templates.includes(id)
    ? tag?.type === "cvt_5RM3Q" && params.some(p => p.key === "pixelId")
    : tag?.type === "html" && html.includes("fbevents.js") && html.includes(htmlPixels[id]);
  if (!matches) throw new Error("Review changed or missing tag " + id);
  tag.paused = true;
}
writeFileSync(output, JSON.stringify(data, null, 2) + "\n", { flag: "wx" });
