const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function constantTimeEqual(a, b) {
  const left = new TextEncoder().encode(String(a));
  const right = new TextEncoder().encode(String(b));
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i++) diff |= left[i] ^ right[i];
  return diff === 0;
}

function toBase64Url(bytes) {
  let binary = "";
  bytes.forEach(byte => binary += String.fromCharCode(byte));
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function fromBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

async function sign(payload, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const data = new TextEncoder().encode(toBase64Url(new TextEncoder().encode(JSON.stringify(payload))));
  return toBase64Url(new Uint8Array(await crypto.subtle.sign("HMAC", key, data)));
}

async function createToken(secret) {
  const payload = { exp: Math.floor(Date.now() / 1000) + 60 * 60 * 12 };
  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  return encoded + "." + await sign(payload, secret);
}

async function verifyToken(token, secret) {
  if (!token || !secret) return false;
  const [encoded, signature] = token.split(".");
  if (!encoded || !signature) return false;
  let payload;
  try { payload = JSON.parse(new TextDecoder().decode(fromBase64Url(encoded))); } catch { return false; }
  const expected = await sign(payload, secret);
  return constantTimeEqual(signature, expected) && payload.exp > Math.floor(Date.now() / 1000);
}

async function isAdmin(request, env) {
  const authorization = request.headers.get("authorization") || "";
  return authorization.startsWith("Bearer ") && verifyToken(authorization.slice(7), env.SESSION_SECRET);
}

function clean(value, maxLength) {
  return String(value ?? "").trim().slice(0, maxLength);
}

async function handleApi(request, env, url) {
  if (request.method === "POST" && url.pathname === "/api/rsvp") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Solicitud no válida." }, 400); }
    const guestName = clean(body.guestName, 120);
    const attendance = body.attendance === "yes" ? "yes" : body.attendance === "no" ? "no" : "";
    const adultsCount = Math.min(20, Math.max(0, Number.parseInt(body.adultsCount, 10) || 0));
    const childrenCount = Math.min(20, Math.max(0, Number.parseInt(body.childrenCount, 10) || 0));
    const partySize = adultsCount + childrenCount;
    const dietary = clean(body.dietary, 1200);
    const message = clean(body.message, 1200);
    if (!guestName || !attendance) return json({ error: "Indica tu nombre y si podrás asistir." }, 400);
    if (attendance === "yes" && (partySize < 1 || partySize > 20)) return json({ error: "Indica al menos una persona y un máximo de 20." }, 400);
    await env.DB.prepare(
      "INSERT INTO rsvps (guest_name, attendance, party_size, adults_count, children_count, dietary, message) VALUES (?, ?, ?, ?, ?, ?, ?)"
    ).bind(guestName, attendance, attendance === "yes" ? partySize : 0, attendance === "yes" ? adultsCount : 0, attendance === "yes" ? childrenCount : 0, dietary, message).run();
    return json({ ok: true, message: "¡Gracias! Hemos recibido tu respuesta." }, 201);
  }

  if (request.method === "POST" && url.pathname === "/api/admin/login") {
    let body;
    try { body = await request.json(); } catch { return json({ error: "Solicitud no válida." }, 400); }
    if (!env.ADMIN_PASSWORD || !env.SESSION_SECRET) return json({ error: "El acceso privado todavía no está configurado." }, 503);
    if (!constantTimeEqual(clean(body.password, 300), env.ADMIN_PASSWORD)) return json({ error: "La contraseña no es correcta." }, 401);
    return json({ token: await createToken(env.SESSION_SECRET) });
  }

  if (url.pathname.startsWith("/api/admin/")) {
    if (!(await isAdmin(request, env))) return json({ error: "Sesión caducada. Vuelve a iniciar sesión." }, 401);

    if (request.method === "GET" && url.pathname === "/api/admin/rsvps") {
      const { results } = await env.DB.prepare(
        "SELECT id, guest_name, attendance, party_size, adults_count, children_count, dietary, message, created_at, updated_at FROM rsvps ORDER BY created_at DESC"
      ).all();
      return json({ rsvps: results || [] });
    }

    const match = url.pathname.match(/^\/api\/admin\/rsvps\/(\d+)$/);
    if (match && request.method === "PATCH") {
      let body;
      try { body = await request.json(); } catch { return json({ error: "Solicitud no válida." }, 400); }
      const guestName = clean(body.guestName, 120);
      const attendance = body.attendance === "yes" ? "yes" : body.attendance === "no" ? "no" : "";
      const adultsCount = Math.min(20, Math.max(0, Number.parseInt(body.adultsCount, 10) || 0));
      const childrenCount = Math.min(20, Math.max(0, Number.parseInt(body.childrenCount, 10) || 0));
      const partySize = adultsCount + childrenCount;
      if (!guestName || !attendance) return json({ error: "Revisa el nombre y la asistencia." }, 400);
      if (attendance === "yes" && (partySize < 1 || partySize > 20)) return json({ error: "Indica al menos una persona y un máximo de 20." }, 400);
      const result = await env.DB.prepare(
        "UPDATE rsvps SET guest_name = ?, attendance = ?, party_size = ?, adults_count = ?, children_count = ?, dietary = ?, message = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?"
      ).bind(guestName, attendance, attendance === "yes" ? partySize : 0, attendance === "yes" ? adultsCount : 0, attendance === "yes" ? childrenCount : 0, clean(body.dietary, 1200), clean(body.message, 1200), Number(match[1])).run();
      if (!result.meta.changes) return json({ error: "No se ha encontrado esa respuesta." }, 404);
      return json({ ok: true });
    }

    if (match && request.method === "DELETE") {
      const result = await env.DB.prepare("DELETE FROM rsvps WHERE id = ?").bind(Number(match[1])).run();
      if (!result.meta.changes) return json({ error: "No se ha encontrado esa respuesta." }, 404);
      return json({ ok: true });
    }

    return json({ error: "Ruta no encontrada." }, 404);
  }

  return json({ error: "Ruta no encontrada." }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await handleApi(request, env, url); }
      catch (error) {
        console.error("API error", error);
        return json({ error: "No se ha podido completar la operación. Inténtalo de nuevo." }, 500);
      }
    }
    return env.ASSETS.fetch(request);
  }
};