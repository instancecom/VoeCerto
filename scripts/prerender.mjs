import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { execSync, spawn } from "child_process";
import http from "http";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const distDir = path.join(root, "dist");

const PUBLIC_ROUTES = [
  "/",
  "/guia-carreira",
  "/privacidade",
  "/termos",
  "/premium",
];

const PREVIEW_PORT = 4000;

function waitForServer(port, timeout = 30000) {
  return new Promise((resolve, reject) => {
    const start = Date.now();
    const check = () => {
      const req = http.get(`http://localhost:${port}/`, (res) => {
        if (res.statusCode === 200) resolve();
        else res.resume();
      });
      req.on("error", () => {
        if (Date.now() - start > timeout) reject(new Error("Servidor não iniciou a tempo"));
        else setTimeout(check, 500);
      });
    };
    check();
  });
}

async function prerender() {
  console.log("🚀 Iniciando build com prerendering...");

  // 1. Build do Vite
  console.log("📦 Rodando vite build...");
  execSync("npx vite build", { cwd: root, stdio: "inherit" });

  // 2. Iniciar servidor de preview
  console.log("🖥️  Iniciando servidor de preview...");
  const preview = spawn("npm", ["exec", "vite", "--", "preview", "--port", String(PREVIEW_PORT)], {
    cwd: root,
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env },
    shell: true,
  });

  preview.stdout.on("data", (data) => process.stdout.write(data));
  preview.stderr.on("data", (data) => process.stderr.write(data));

  try {
    await waitForServer(PREVIEW_PORT);
    console.log("✅ Servidor de preview pronto");

    // 3. Para cada rota pública, fazer requisição HTTP e salvar HTML
    for (const route of PUBLIC_ROUTES) {
      console.log(`📄 Prerenderizando: ${route}`);

      const html = await fetchHtml(`http://localhost:${PREVIEW_PORT}${route}`);

      const outDir = route === "/" ? distDir : path.join(distDir, route.slice(1));
      fs.mkdirSync(outDir, { recursive: true });
      fs.writeFileSync(path.join(outDir, "index.html"), html);
      console.log(`✅ Salvo: ${outDir}/index.html`);
    }

    console.log("✨ Prerendering concluído!");
  } finally {
    preview.kill();
  }
}

function fetchHtml(url) {
  return new Promise((resolve, reject) => {
    http.get(url, (res) => {
      let data = "";
      res.on("data", (chunk) => (data += chunk));
      res.on("end", () => resolve(data));
    }).on("error", reject);
  });
}

prerender().catch((err) => {
  console.error("❌ Erro no prerendering:", err);
  process.exit(1);
});
