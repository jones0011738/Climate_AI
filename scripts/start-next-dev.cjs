const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const frontend = path.join(root, "frontend");
const standalone = path.join(frontend, ".next", "standalone");
const server = path.join(standalone, "server.js");
const out = fs.createWriteStream(path.join(root, "frontend-server.log"), { flags: "a" });
const err = fs.createWriteStream(path.join(root, "frontend-server.err.log"), { flags: "a" });

const child = spawn(process.execPath, [server], {
  cwd: standalone,
  env: {
    ...process.env,
    HOSTNAME: "127.0.0.1",
    PORT: "3100",
    NODE_ENV: "production",
  },
  stdio: ["pipe", "pipe", "pipe"],
  windowsHide: true,
});

child.stdout.pipe(out);
child.stderr.pipe(err);
child.stdin.write("\n");

const keepAlive = setInterval(() => {
  if (!child.killed) child.stdin.write("\n");
}, 30_000);

child.on("exit", (code, signal) => {
  clearInterval(keepAlive);
  err.write(`\nNext dev exited with code=${code} signal=${signal}\n`);
  process.exit(code ?? 1);
});

process.on("SIGTERM", () => child.kill("SIGTERM"));
process.on("SIGINT", () => child.kill("SIGINT"));
