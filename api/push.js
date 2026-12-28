// Notificaciones Web Push (Vercel Serverless Function).
// GET  -> clave pública VAPID
// POST -> { accion, ... } con "Authorization: Bearer <token de Firebase>"
const crypto = require("crypto");
const webpush = require("web-push");
const { initializeApp, getApps, cert } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");
const { crearDirectorio, rolesEtiquetados, normalizar, ROLES_OFICINA } = require("./_destinatarios");

const BASE = "artifacts/ten-noc-app/public/data";
const SUSCRIPCIONES = "push_subscriptions"; // fuera de public/data a propósito
const SERVICIOS_PUSH = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];
const ESTADOS_SIN_AVISO = ["atendido", "no_atendido", "no_realizado", "rechazada", "por_aprobar_carlos"];

class ErrorHttp extends Error {
    constructor(status, mensaje) { super(mensaje); this.status = status; }
}

let listo = false;
function iniciar() {
    if (listo) return;
    const faltan = ["VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "VAPID_SUBJECT", "FIREBASE_SERVICE_ACCOUNT"].filter((v) => !process.env[v]);
    if (faltan.length) throw new ErrorHttp(500, `Faltan variables de entorno: ${faltan.join(", ")}`);

    if (!getApps().length) {
        const crudo = process.env.FIREBASE_SERVICE_ACCOUNT.trim();
        const json = crudo.startsWith("{") ? crudo : Buffer.from(crudo, "base64").toString("utf8");
        initializeApp({ credential: cert(JSON.parse(json)) });
    }
    webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
    listo = true;
}

const idDe = (endpoint) => crypto.createHash("sha256").update(endpoint).digest("hex");

// Solo se aceptan direcciones de servicios push reales
function validarSuscripcion(s) {
    let url;
    try { url = new URL(s.endpoint); } catch (e) { throw new ErrorHttp(400, "Suscripción inválida"); }
    const conocido = url.protocol === "https:" && SERVICIOS_PUSH.some((r) => r.test(url.hostname));
    if (!conocido || !s.keys || typeof s.keys.p256dh !== "string" || typeof s.keys.auth !== "string") {
        throw new ErrorHttp(400, "Suscripción inválida");
    }
    return { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } };
}

async function leerSuscripciones(db) {
    const snap = await db.collection(SUSCRIPCIONES).get();
    return snap.docs.map((d) => ({ ref: d.ref, ...d.data() }));
}

// Envía a una lista de suscripciones y borra las que ya no existen
async function enviar(subs, aviso) {
    const cuerpo = JSON.stringify(aviso);
    let enviados = 0;
    await Promise.all(subs.map(async (s) => {
        try {
            await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, cuerpo, { TTL: 86400, urgency: "high", timeout: 8000 });
            enviados++;
        } catch (e) {
            if (e.statusCode === 404 || e.statusCode === 410) await s.ref.delete();
            else console.error("Push no entregado:", e.statusCode || e.message);
        }
    }));
    return enviados;
}

async function leerTrabajo(db, id) {
    if (typeof id !== "string" || !id || id.includes("/")) return null;
    const doc = await db.doc(`${BASE}/trabajos_v4/${id}`).get();
    return doc.exists ? { id, ...doc.data() } : null;
}

const nombreZona = (t) => String(t.zona || "").toLowerCase() === "lurin" ? "Lurín" : "Cono Norte";

const exigirOficina = (yo) => {
    if (!ROLES_OFICINA.includes(yo.rol)) throw new ErrorHttp(403, "Tu rol no puede enviar este aviso");
};

const acciones = {
    async suscribir({ db, yo, uid, body }) {
        const s = validarSuscripcion(body.suscripcion || {});
        await db.collection(SUSCRIPCIONES).doc(idDe(s.endpoint)).set({
            ...s,
            email: yo.email,
            uid,
            dispositivo: String(body.dispositivo || "").slice(0, 300),
            actualizado: new Date().toISOString()
        });
        return { ok: true };
    },

    async desuscribir({ db, yo, body }) {
        const ref = db.collection(SUSCRIPCIONES).doc(idDe(String(body.endpoint || "")));
        const doc = await ref.get();
        if (doc.exists && doc.data().email === yo.email) await ref.delete();
        return { ok: true };
    },

    async probar({ db, yo, body }) {
        const ref = db.collection(SUSCRIPCIONES).doc(idDe(String(body.endpoint || "")));
        const doc = await ref.get();
        if (!doc.exists || doc.data().email !== yo.email) throw new ErrorHttp(404, "Este dispositivo no está registrado");
        const enviados = await enviar([{ ref, ...doc.data() }], {
            titulo: "🔔 Avisos activados",
            cuerpo: `${yo.nombre}, este dispositivo recibirá tus avisos.`,
            tag: "prueba"
        });
        return { enviados };
    },

    // items: [{ trabajoId, tecnicos: [nombres recién agregados] }]
    async asignacion({ db, yo, body, perfil }) {
        exigirOficina(yo);
        const porTecnico = new Map();
        for (const item of (Array.isArray(body.items) ? body.items : []).slice(0, 500)) {
            const t = await leerTrabajo(db, item.trabajoId);
            if (!t || t.tipoTarea === "biometrico" || ESTADOS_SIN_AVISO.includes(t.estado)) continue;
            const asignados = (Array.isArray(t.tecnicos) ? t.tecnicos : [t.tecnicos]).map(normalizar);
            for (const nombre of (item.tecnicos || []).map(normalizar)) {
                if (nombre === "SIN ASIGNAR" || !asignados.includes(nombre)) continue;
                if (!porTecnico.has(nombre)) porTecnico.set(nombre, []);
                porTecnico.get(nombre).push(t);
            }
        }

        const subs = porTecnico.size ? await leerSuscripciones(db) : [];
        const sinAvisos = [];
        let enviados = 0;
        for (const [nombre, trabajos] of porTecnico) {
            const suyas = subs.filter((s) => {
                const p = perfil(s.email);
                return !p.bloqueado && p.nombre === nombre;
            });
            const t = trabajos[0];
            const n = await enviar(suyas, trabajos.length === 1
                ? {
                    titulo: `📋 Nuevo trabajo asignado${t.ticket ? ` · ${t.ticket}` : ""}`,
                    cuerpo: [nombreZona(t), t.cliente, t.detalle, t.fecha, t.horaInicio].filter(Boolean).join(" · "),
                    tag: `trabajo-${t.id}`
                }
                : { titulo: "📋 Nuevos trabajos asignados", cuerpo: `Tienes ${trabajos.length} órdenes nuevas. Revisa tu bandeja.`, tag: "trabajos" });
            enviados += n;
            if (!n) sinAvisos.push(nombre);
        }
        return { enviados, sinAvisos };
    },

    // ids: trabajos de retención recién creados
    async derivacion({ db, yo, body, perfil }) {
        exigirOficina(yo);
        const porGestor = new Map();
        for (const id of (Array.isArray(body.ids) ? body.ids : []).slice(0, 500)) {
            const t = await leerTrabajo(db, id);
            if (!t || t.tipoTarea !== "retencion" || !t.asignadoRetencion) continue;
            const gestor = normalizar(t.asignadoRetencion);
            porGestor.set(gestor, (porGestor.get(gestor) || 0) + 1);
        }

        const subs = porGestor.size ? await leerSuscripciones(db) : [];
        const sinAvisos = [];
        let enviados = 0;
        for (const [gestor, total] of porGestor) {
            const suyas = subs.filter((s) => {
                const p = perfil(s.email);
                return !p.bloqueado && p.rol !== "tecnico" && p.nombre === gestor;
            });
            const n = await enviar(suyas, {
                titulo: "📥 Nuevos casos en tu bandeja",
                cuerpo: total === 1 ? "Tienes 1 cliente derivado." : `Tienes ${total} clientes derivados.`,
                tag: "bandeja"
            });
            enviados += n;
            if (!n) sinAvisos.push(gestor);
        }
        return { enviados, sinAvisos };
    },

    // Venta aprobada o rechazada: el estado, el motivo y el vendedor se leen del trabajo guardado
    async resolucion({ db, yo, body, perfil }) {
        if (!["admin", "ventas"].includes(yo.rol)) throw new ErrorHttp(403, "Tu rol no puede enviar este aviso");
        const t = await leerTrabajo(db, body.trabajoId);
        if (!t || !["alta", "venta_equipos"].includes(t.tipoTarea) || !["aprobada_wilton", "rechazada"].includes(t.estado)) return { enviados: 0 };

        // Las ventas antiguas guardaban el nombre con ".VENTAS"
        const limpio = (nombre) => normalizar(nombre).replace(/\.VENTAS/g, "");
        const vendedor = limpio(t.vendedor);
        if (!vendedor || vendedor === limpio(yo.nombre)) return { enviados: 0 };

        const suyas = (await leerSuscripciones(db)).filter((s) => {
            const p = perfil(s.email);
            return !p.bloqueado && p.rol !== "tecnico" && limpio(p.nombre) === vendedor;
        });
        const rechazada = t.estado === "rechazada";
        const motivo = String(t.notas || "").replace(/^\[RECHAZADA\] Motivo:\s*/, "").slice(0, 200);
        const enviados = await enviar(suyas, {
            titulo: `${rechazada ? "❌ Venta rechazada" : "✅ Venta aprobada"} · ${nombreZona(t)}`,
            cuerpo: [t.ticket, t.cliente, rechazada && `Motivo: ${motivo || "sin detalle"}`].filter(Boolean).join(" · "),
            tag: `venta-${t.id}`
        });
        return { enviados, sinAvisos: enviados ? [] : [vendedor] };
    },

    // El texto y las etiquetas se leen del comentario guardado, no del navegador
    async mencion({ db, yo, body, perfil }) {
        const t = await leerTrabajo(db, body.trabajoId);
        const comentario = t && (t.bitacora || []).find((c) => c.ts === body.ts);
        if (!comentario || normalizar(comentario.usuario) !== yo.nombre) throw new ErrorHttp(404, "Comentario no encontrado");

        const roles = rolesEtiquetados(comentario.msj);
        if (!roles.size) return { enviados: 0 };

        const subs = (await leerSuscripciones(db)).filter((s) => {
            const p = perfil(s.email);
            return !p.bloqueado && p.email !== yo.email && roles.has(p.rol);
        });
        const enviados = await enviar(subs, {
            titulo: `💬 ${comentario.usuario} te mencionó`,
            cuerpo: `${t.ticket || "Ticket"}: ${String(comentario.msj).slice(0, 140)}`,
            tag: `mencion-${t.id}`
        });
        return { enviados };
    }
};

module.exports = async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try {
        if (req.method === "GET") {
            if (!process.env.VAPID_PUBLIC_KEY) throw new ErrorHttp(500, "Falta VAPID_PUBLIC_KEY");
            return res.status(200).json({ publicKey: process.env.VAPID_PUBLIC_KEY });
        }
        if (req.method !== "POST") throw new ErrorHttp(405, "Método no permitido");

        const body = req.body || {};
        if (!Object.prototype.hasOwnProperty.call(acciones, body.accion)) throw new ErrorHttp(400, "Acción desconocida");

        iniciar();
        const token = String(req.headers.authorization || "").replace(/^Bearer /, "");
        let sesion;
        try { sesion = await getAuth().verifyIdToken(token); }
        catch (e) { throw new ErrorHttp(401, "Sesión inválida"); }

        const db = getFirestore();
        const usuarios = await db.collection(`${BASE}/usuarios_sistema`).get();
        const perfil = crearDirectorio(usuarios.docs.map((d) => d.data()));
        const yo = perfil(sesion.email);
        if (!yo.email || yo.bloqueado) throw new ErrorHttp(403, "Usuario sin acceso");

        return res.status(200).json(await acciones[body.accion]({ db, yo, uid: sesion.uid, body, perfil }));
    } catch (e) {
        if (!e.status) console.error(e);
        return res.status(e.status || 500).json({ error: e.status ? e.message : "Error interno" });
    }
};
