import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { Script } from "node:vm";

const browserFiles = [
  "web/app.js",
  "web/photo-utils.js",
  "web/config.js",
  "web/sw.js"
];

for (const file of browserFiles) {
  const result = spawnSync(process.execPath, ["--check", file], {
    encoding: "utf8",
    stdio: "pipe"
  });
  if (result.status !== 0) {
    process.stderr.write(result.stderr || result.stdout);
    process.exit(result.status || 1);
  }
}

new Script(readFileSync("apps-script/Code.gs", "utf8"), {
  filename: "apps-script/Code.gs"
});

console.log(`Syntax OK: ${browserFiles.length + 1} JavaScript files`);
