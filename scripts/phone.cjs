// VS Code starts this process directly. Expo owns the interactive terminal.
const { spawn, execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const backend = path.resolve(__dirname, "../backend");
const mobile = path.resolve(__dirname, "../mobile");
const children = new Set();
let stopping = false;

function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill();
}

function start(name, command, args, cwd, env, interactive = false) {
  const child = spawn(command, args, {
    cwd,
    env,
    shell: false,
    windowsHide: true,
    stdio: interactive ? "inherit" : ["ignore", "inherit", "pipe"],
  });
  children.add(child);
  child.stderr?.on("data", (data) => {
    for (const line of data.toString().split(/\r?\n/)) {
      if (line && !/ (Accepted|Closing)$/.test(line)) console.error(line);
    }
  });
  child.on("error", (error) => {
    console.error(name, error.message);
    stop(1);
  });
  child.on("exit", (code) => {
    children.delete(child);
    if (!stopping) {
      console.log(name + " stopped.");
      stop(code ?? 1);
    }
  });
}

function watchCodes() {
  const log = path.join(backend, "storage/logs/laravel.log");
  let offset = fs.existsSync(log) ? fs.statSync(log).size : 0;
  let partial = "";
  console.log(
    "Waiting for new local verification emails. Keep this terminal private.",
  );
  fs.watchFile(log, { interval: 500 }, ({ size }) => {
    if (size < offset) {
      offset = 0;
      partial = "";
    }
    if (size === offset) return;
    const file = fs.openSync(log, "r");
    try {
      const bytes = Buffer.alloc(size - offset);
      const count = fs.readSync(file, bytes, 0, bytes.length, offset);
      offset += count;
      const lines = (partial + bytes.toString("utf8", 0, count)).split(/\r?\n/);
      partial = lines.pop();
      for (const line of lines) {
        const match = line.match(/Your code is \d{6}/);
        if (match) console.log(match[0]);
      }
    } finally {
      fs.closeSync(file);
    }
  });
}

async function run() {
  const address = Object.entries(os.networkInterfaces())
    .sort(([a], [b]) => Number(/^wi-?fi/i.test(b)) - Number(/^wi-?fi/i.test(a)))
    .flatMap(([, entries]) => entries)
    .find(
      (ip) =>
        !ip.internal &&
        ip.family === "IPv4" &&
        /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(ip.address),
    )?.address;
  if (!address)
    throw new Error(
      "Connect your computer to the same private Wi-Fi as your phone.",
    );
  const temp = os.tmpdir();
  const php = path.join(temp, "silm-php84/php.exe");
  const executable = fs.existsSync(php) ? php : "php";
  const env = { ...process.env };
  const key =
    Object.keys(env).find((k) => k.toLowerCase() === "path") || "PATH";
  env[key] =
    path.join(temp, "silm-ffmpeg/ffmpeg-9.1-essentials_build/bin") +
    path.delimiter +
    env[key];
  const api = "http://" + address + ":8001";
  Object.assign(env, {
    APP_ENV: "local",
    APP_URL: api,
    DB_DATABASE: "silm",
    DB_PORT: "5432",
    DB_SCHEMA: "public",
    DB_QUEUE_RETRY_AFTER: "720",
    REVERB_HOST: address,
    REVERB_ALLOWED_ORIGINS: "localhost," + address,
    CORS_ALLOWED_ORIGINS: "http://localhost:8082,http://" + address + ":8082",
  });
  const options = { cwd: backend, env, windowsHide: true };
  // Reuse compiled Laravel code between requests, while checking for local edits.
  const opcache = path.join(path.dirname(executable), "ext", "php_opcache.dll");
  const phpCache = fs.existsSync(opcache)
    ? [
        ...(execFileSync(executable, ["-m"], options)
          .toString()
          .includes("Zend OPcache")
          ? []
          : ["-d", "zend_extension=" + opcache]),
        "-d",
        "opcache.enable_cli=1",
        "-d",
        "opcache.validate_timestamps=1",
        "-d",
        "opcache.revalidate_freq=0",
      ]
    : [];
  execFileSync(
    executable,
    [
      "-r",
      "exit(function_exists('imagewebp') && extension_loaded('pdo_pgsql') ? 0 : 1);",
    ],
    options,
  );
  for (const tool of ["ffmpeg", "ffprobe"])
    execFileSync(tool, ["-version"], options);
  await new Promise((resolve, reject) => {
    const socket = net.connect(5432, "127.0.0.1", () => {
      socket.destroy();
      resolve();
    });
    socket.on("error", () =>
      reject(new Error("Start PostgreSQL on port 5432 first.")),
    );
  });
  console.log("Karaktar API " + api + " | Reverb 8080 | Expo 8082");
  if (process.argv[2] === "check") return;
  process.on("SIGINT", () => stop());
  process.on("SIGTERM", () => stop());
  start(
    "Laravel",
    executable,
    [
      ...phpCache,
      "-d",
      "memory_limit=512M",
      "-d",
      "max_input_time=1800",
      "-d",
      "upload_max_filesize=512M",
      "-d",
      "post_max_size=520M",
      "-S",
      address + ":8001",
      "-t",
      "public",
      "public/index.php",
    ],
    backend,
    env,
  );
  start(
    "Reverb",
    executable,
    ["artisan", "reverb:start", "--host=" + address, "--port=8080"],
    backend,
    env,
  );
  start(
    "Live updates",
    executable,
    [
      "artisan",
      "queue:work",
      "database",
      "--queue=default",
      "--sleep=0.25",
      "--tries=2",
    ],
    backend,
    env,
  );
  start(
    "Video worker",
    executable,
    [
      "artisan",
      "queue:work",
      "database",
      "--queue=video",
      "--sleep=1",
      "--timeout=600",
      "--tries=2",
    ],
    backend,
    env,
  );
  start(
    "Expo",
    process.execPath,
    ["node_modules/expo/bin/cli", "start", "--go", "--lan", "--port", "8082"],
    mobile,
    {
      ...process.env,
      EXPO_PUBLIC_API_URL: api + "/api/v1",
      REACT_NATIVE_PACKAGER_HOSTNAME: address,
    },
    true,
  );
}

if (process.argv[2] === "codes") watchCodes();
else
  run().catch((error) => {
    console.error(error.message);
    stop(1);
  });
