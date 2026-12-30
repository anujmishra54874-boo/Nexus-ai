#!/usr/bin/env node
// Optional local backend proxy for Nexus AI -> FreeLLMAPI.
// Keeps FREELLMAPI_API_KEY strictly server-side (never exposed in script.js or HTML).
// Binds to 127.0.0.1 only. Default port: 8787.
//
// Usage:
//   export FREELLMAPI_URL="https://freellmapi-889981044895.asia-south1.run.app"
//   export FREELLMAPI_API_KEY="freellmapi-..."
//   node freellmapi-server.mjs

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 8787);
const MAX_BODY = 32 * 1024;
const STATIC_FILES = new Map([
  ["/", ["index.html", "text/html; charset=utf-8"]],
  ["/index.html", ["index.html", "text/html; charset=utf-8"]],
  ["/style.css", ["style.css", "text/css; charset=utf-8"]],
  ["/script.js", ["script.js", "text/javascript; charset=utf-8"]],
]);

function chatEndpoint() {
  const raw = (process.env.FREELLMAPI_URL || "https://freellmapi-889981044895.asia-south1.run.app").trim().replace(/\/+$/, "");
  return raw.endsWith("/v1") ? `${raw}/chat/completions` : `${raw}/v1/chat/completions`;
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(body),
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(body);
}

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (req.method === "GET" && STATIC_FILES.has(urlPath)) {
    const [filename, contentType] = STATIC_FILES.get(urlPath);
    try {
      const data = fs.readFileSync(path.join(ROOT, filename));
      res.writeHead(200, {
        "Content-Type": contentType,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      });
      res.end(data);
    } catch {
      sendJson(res, 404, { error: "File not found" });
    }
    return;
  }

  if (req.method === "GET" && urlPath === "/api/health") {
    sendJson(res, 200, {
      ok: true,
      freellmapiConfigured: Boolean((process.env.FREELLMAPI_API_KEY || "").trim()),
    });
    return;
  }

  if (req.method === "POST" && urlPath === "/api/chat") {
    const key = (process.env.FREELLMAPI_API_KEY || "").trim();
    if (!key) {
      sendJson(res, 503, { error: "FREELLMAPI_API_KEY is not configured on the server." });
      return;
    }
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > MAX_BODY) {
        sendJson(res, 413, { error: "Request body too large" });
        return;
      }
      chunks.push(chunk);
    }
    let body;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    } catch {
      sendJson(res, 400, { error: "Invalid JSON" });
      return;
    }
    const prompt = String(body?.prompt || "").trim().slice(0, 4000);
    if (!prompt) {
      sendJson(res, 400, { error: "Missing prompt" });
      return;
    }
    const model = (process.env.FREELLMAPI_MODEL || "auto").trim() || "auto";
    try {
      const upstream = await fetch(chatEndpoint(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
        }),
      });
      const text = await upstream.text();
      if (!upstream.ok) {
        sendJson(res, 502, { error: `Upstream HTTP ${upstream.status}` });
        return;
      }
      const data = JSON.parse(text);
      const reply = data?.choices?.[0]?.message?.content?.trim();
      if (!reply) {
        sendJson(res, 502, { error: "Empty reply from FreeLLMAPI" });
        return;
      }
      sendJson(res, 200, { reply, provider: "freellmapi", model: data.model || model });
    } catch {
      sendJson(res, 502, { error: "Could not reach FreeLLMAPI upstream" });
    }
    return;
  }

  sendJson(res, 404, { error: "Not found" });
});

server.listen(PORT, HOST, () => {
  console.log(`Nexus AI running at http://${HOST}:${PORT} (FreeLLMAPI key: ${(process.env.FREELLMAPI_API_KEY || "").trim() ? "configured" : "unset"})`);
});
