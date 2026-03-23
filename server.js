require("dotenv").config();

const http = require("http");
const fs = require("fs/promises");
const path = require("path");
const { initDatabase } = require("./db/postgres/schema");
const {
  getAllEntries,
  getEntryByCompany,
  getEntryById,
  upsertEntry,
  deleteEntryById,
  clearAllEntries,
} = require("./db/postgres/jobTrackerRepo");

const PORT = Number(process.env.PORT || 5500);
const ROOT = __dirname;

function json(res, statusCode, payload) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(payload));
}

function contentTypeFor(filePath) {
  if (filePath.endsWith(".html")) return "text/html; charset=utf-8";
  if (filePath.endsWith(".css")) return "text/css; charset=utf-8";
  if (filePath.endsWith(".js")) return "application/javascript; charset=utf-8";
  if (filePath.endsWith(".json")) return "application/json; charset=utf-8";
  return "text/plain; charset=utf-8";
}

async function parseJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8").trim();
  if (!text) return {};
  return JSON.parse(text);
}

async function handleApi(req, res, pathname) {
  try {
    if (req.method === "GET" && pathname === "/api/db") {
      const entries = await getAllEntries();
      return json(res, 200, { entries });
    }

    if (req.method === "GET" && pathname.startsWith("/api/db/company/")) {
      const rawKey = decodeURIComponent(pathname.replace("/api/db/company/", ""));
      const entry = await getEntryByCompany(rawKey);
      return json(res, 200, { entry });
    }

    if (req.method === "GET" && pathname.startsWith("/api/db/id/")) {
      const id = decodeURIComponent(pathname.replace("/api/db/id/", ""));
      const entry = await getEntryById(id);
      return json(res, 200, { entry });
    }

    if (req.method === "POST" && pathname === "/api/db/upsert") {
      const body = await parseJsonBody(req);
      const entry = await upsertEntry(body.entry);
      return json(res, 200, { entry });
    }

    if (req.method === "DELETE" && pathname.startsWith("/api/db/id/")) {
      const id = decodeURIComponent(pathname.replace("/api/db/id/", ""));
      const deleted = await deleteEntryById(id);
      return json(res, 200, { deleted });
    }

    if (req.method === "POST" && pathname === "/api/db/clear") {
      await clearAllEntries();
      return json(res, 200, { ok: true });
    }
  } catch (error) {
    return json(res, 500, { error: error.message || "Server error" });
  }

  return json(res, 404, { error: "Not found" });
}

async function handleStatic(req, res, pathname) {
  const safePath = pathname === "/" ? "/index.html" : pathname;
  const filePath = path.join(ROOT, safePath);
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end("Forbidden");
    return;
  }

  try {
    const content = await fs.readFile(filePath);
    res.writeHead(200, { "Content-Type": contentTypeFor(filePath) });
    res.end(content);
  } catch {
    res.writeHead(404);
    res.end("Not found");
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  if (pathname.startsWith("/api/db")) {
    await handleApi(req, res, pathname);
    return;
  }

  await handleStatic(req, res, pathname);
});

async function startServer() {
  await initDatabase();
  server.listen(PORT, () => {
    console.log(`Job Hunt server running at http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error.message || error);
  process.exit(1);
});
