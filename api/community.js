"use strict";

/* ==========================================================================
   Hiperfoco · Vercel Serverless Proxy -> Supabase hiperfoco-api
   --------------------------------------------------------------------------
   Reenvía peticiones POST de mismo origen a la Edge Function aislada
   `hiperfoco-api` de Supabase (esquema `hiperfoco`, rol `app_hiperfoco`),
   preservando `x-admin-token` y la IP real del cliente.
   ========================================================================== */

const SUPABASE_URL = (
  process.env.SUPABASE_URL || "https://llhtwmbtpuzjuzijufnl.supabase.co"
).replace(/\/$/, "");
const SUPABASE_PUBLISHABLE_KEY =
  process.env.SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_7VBedrNmI8DrqOO1xTmTVw_TY5KSx20";

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

async function readJsonBody(req) {
  if (req.body && typeof req.body === "object" && !Buffer.isBuffer(req.body)) {
    return req.body;
  }
  if (typeof req.body === "string") {
    return req.body.trim() ? JSON.parse(req.body) : {};
  }
  if (Buffer.isBuffer(req.body)) {
    const text = req.body.toString("utf8").trim();
    return text ? JSON.parse(text) : {};
  }

  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  return raw ? JSON.parse(raw) : {};
}

function resolveClientIp(req) {
  const xff = req.headers["x-forwarded-for"];
  if (Array.isArray(xff) && xff.length) return xff.join(", ");
  if (typeof xff === "string" && xff.trim()) return xff.trim();
  const realIp = req.headers["x-real-ip"];
  if (typeof realIp === "string" && realIp.trim()) return realIp.trim();
  return req.socket?.remoteAddress || "";
}

module.exports = async (req, res) => {
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.setHeader("Allow", "POST, OPTIONS");
    res.setHeader("Cache-Control", "no-store");
    res.end();
    return;
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    sendJson(res, 405, { ok: false, error: "Método no permitido." });
    return;
  }

  let body;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { ok: false, error: "Cuerpo JSON inválido." });
    return;
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    sendJson(res, 400, { ok: false, error: "El cuerpo debe ser un objeto JSON." });
    return;
  }

  const upstreamHeaders = {
    "content-type": "application/json",
    apikey: SUPABASE_PUBLISHABLE_KEY,
    authorization: `Bearer ${SUPABASE_PUBLISHABLE_KEY}`,
    accept: "application/json"
  };

  const adminToken = req.headers["x-admin-token"];
  if (typeof adminToken === "string" && adminToken.trim()) {
    upstreamHeaders["x-admin-token"] = adminToken.trim();
  }

  const clientIp = resolveClientIp(req);
  if (clientIp) {
    upstreamHeaders["x-forwarded-for"] = clientIp;
  }

  try {
    const upstream = await fetch(`${SUPABASE_URL}/functions/v1/hiperfoco-api`, {
      method: "POST",
      headers: upstreamHeaders,
      body: JSON.stringify({ ...body, app: "hiperfoco" })
    });

    const text = await upstream.text();
    let payload;
    try {
      payload = text ? JSON.parse(text) : { ok: upstream.ok };
    } catch {
      payload = { ok: false, error: "Respuesta inválida de Supabase." };
    }

    sendJson(res, upstream.status, payload);
  } catch {
    sendJson(res, 502, {
      ok: false,
      error: "No se pudo conectar con hiperfoco-api en Supabase."
    });
  }
};
