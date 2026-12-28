import { readFileSync, writeFileSync, readdirSync, mkdirSync, cpSync, rmSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";

const parts = readdirSync("archive-parts")
  .filter(name => /^part-[0-9]{3}[.]b64$/.test(name))
  .sort();
if (parts.length !== 29) throw new Error("Expected 29 archive fragments; found " + parts.length);

const encoded = parts.map(name => readFileSync(join("archive-parts", name), "utf8").trim()).join("");
const buffers = [];
for (let offset = 0; offset < encoded.length; offset += 1736) {
  const fragment = encoded.slice(offset, offset + 1736);
  buffers.push(Buffer.from(fragment, "base64"));
}
const archive = join(process.cwd(), ".firstclass-racing-source.tar.gz");
writeFileSync(archive, Buffer.concat(buffers));

const extractDir = join(process.cwd(), ".fcr-extract");
mkdirSync(extractDir, { recursive: true });
execFileSync("tar", ["-xzf", archive, "-C", extractDir], { stdio: "inherit" });

const sourceDir = join(extractDir, "firstclass-racing");
if (!existsSync(join(sourceDir, "package.json"))) throw new Error("Source archive did not contain the Next.js app");
for (const name of readdirSync(sourceDir)) {
  cpSync(join(sourceDir, name), join(process.cwd(), name), { recursive: true });
}

rmSync(extractDir, { recursive: true, force: true });
rmSync("archive-parts", { recursive: true, force: true });
rmSync(archive, { force: true });
execFileSync("npm", ["ci"], { stdio: "inherit" });
