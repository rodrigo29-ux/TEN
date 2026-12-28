// ============================================================ //
// 🔔 AVISOS PUSH (Web Push) - lado del navegador               //
// Debe cargarse DESPUÉS del script que inicializa Firebase.    //
// ============================================================ //
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

const auth = getAuth();
const boton = document.getElementById("btnPush"); // solo existe en index.html

const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const esAppInstalada = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
const soportado = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const avisar = (mensaje) => {
    const t = document.getElementById("toast");
    if (!t) return;
    t.innerHTML = mensaje; t.className = "show";
    setTimeout(() => { t.className = t.className.replace("show", ""); }, 4000);
};

async function api(accion, datos) {
    const usuario = auth.currentUser;
    if (!usuario) throw new Error("Sin sesión");
    const r = await fetch("/api/push", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${await usuario.getIdToken()}` },
        body: JSON.stringify({ accion, ...datos })
    });
    const cuerpo = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(cuerpo.error || `Error ${r.status}`);
    return cuerpo;
}

async function registro() {
    await navigator.serviceWorker.register("./sw.js");
    return navigator.serviceWorker.ready;
}

async function clavePublica() {
    const r = await fetch("/api/push");
    const { publicKey, error } = await r.json();
    if (!publicKey) throw new Error(error || "Sin clave VAPID");
    const base64 = publicKey.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - publicKey.length % 4) % 4);
    return Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
}

async function suscripcionActual() {
    return (await registro()).pushManager.getSubscription();
}

async function suscribir() {
    const reg = await registro();
    const clave = await clavePublica();
    let sub = await reg.pushManager.getSubscription();

    // Una suscripción hecha con otra clave (la antigua de OneSignal) hay que darla de baja
    if (sub) {
        const anterior = new Uint8Array(sub.options.applicationServerKey || []);
        if (anterior.length !== clave.length || anterior.some((b, i) => b !== clave[i])) {
            await sub.unsubscribe();
            sub = null;
        }
    }
    if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });

    await api("suscribir", { suscripcion: sub.toJSON(), dispositivo: navigator.userAgent });
    return sub;
}

function pintar(estado) {
    if (!boton) return;
    const vistas = {
        inactivo: ['🔔<span class="push-texto">Activar avisos</span>', "Recibe avisos aunque la app esté cerrada", "var(--accent)"],
        activo: ["🔔 ✓", "Avisos activados. Toca para enviar una prueba", "var(--success)"],
        bloqueado: ["🔕", "Avisos bloqueados. Toca para ver cómo activarlos", "var(--danger)"],
        cargando: ["⏳", "Un momento...", "var(--border)"]
    };
    const [texto, titulo, color] = vistas[estado];
    boton.innerHTML = texto; // textos fijos, definidos arriba
    boton.title = titulo;
    boton.style.borderColor = color;
    boton.dataset.estado = estado;
    boton.style.display = "flex";
}

async function revisarEstado() {
    if (!soportado) return pintar("inactivo");
    if (Notification.permission === "denied") return pintar("bloqueado");
    if (Notification.permission !== "granted") return pintar("inactivo");
    try {
        // Con permiso ya dado, se vuelve a registrar a nombre de quien inició sesión
        if (await suscripcionActual()) { await suscribir(); return pintar("activo"); }
    } catch (e) { console.warn("Avisos push:", e.message); }
    pintar("inactivo");
}

const AYUDA_IOS = "En iPhone o iPad (iOS 16.4 o superior):\n\n1. Abre la plataforma en Safari.\n2. Toca Compartir y luego \"Añadir a pantalla de inicio\".\n3. Abre TEN NOC desde el ícono nuevo.\n4. Toca \"Activar avisos\".";

async function alTocar() {
    if (esIOS && !esAppInstalada) return alert(AYUDA_IOS);
    if (!soportado) return alert("Este navegador no admite avisos. Usa Chrome, Edge o Firefox actualizado.");
    if (Notification.permission === "denied") {
        return alert("Los avisos están bloqueados. Abre los ajustes del sitio (candado junto a la dirección, o Ajustes del celular > Aplicaciones) y permite las Notificaciones. Luego recarga.");
    }

    const yaActivo = boton.dataset.estado === "activo";
    pintar("cargando");
    try {
        if (!yaActivo && await Notification.requestPermission() !== "granted") return revisarEstado();
        const sub = await suscribir();
        const { enviados } = await api("probar", { endpoint: sub.endpoint });
        pintar("activo");
        avisar(enviados ? "✅ Te enviamos un aviso de prueba." : "⚠️ El aviso de prueba no salió. Intenta de nuevo.");
    } catch (e) {
        console.error("Avisos push:", e);
        pintar("inactivo");
        avisar(`❌ No se pudo activar: ${e.message}`);
    }
}

if (boton) boton.addEventListener("click", alTocar);

onAuthStateChanged(auth, (usuario) => {
    if (usuario) return revisarEstado();
    if (boton) boton.style.display = "none";
    // Sin sesión, este dispositivo deja de recibir avisos (cubre cualquier forma de salir)
    if (soportado) navigator.serviceWorker.getRegistration()
        .then((reg) => reg && reg.pushManager.getSubscription())
        .then((sub) => sub && sub.unsubscribe())
        .catch(() => {});
});

// Los envíos nunca interrumpen el guardado: si fallan, solo queda en consola
async function notificar(accion, datos) {
    try {
        const r = await api(accion, datos);
        if (r.sinAvisos && r.sinAvisos.length) avisar(`ℹ️ Sin avisos en el celular: ${r.sinAvisos.join(", ")}`);
    } catch (e) { console.warn(`Aviso push (${accion}) no enviado:`, e.message); }
}

window.tenPush = {
    // items: [{ trabajoId, antes, ahora }] -> solo avisa a los recién agregados
    asignacion(items) {
        const lista = items.map(({ trabajoId, antes, ahora }) => {
            const previos = [].concat(antes || []);
            return { trabajoId, tecnicos: [].concat(ahora || []).filter((t) => t && t !== "Sin Asignar" && !previos.includes(t)) };
        }).filter((i) => i.tecnicos.length);
        if (lista.length) notificar("asignacion", { items: lista });
    },
    derivacion(ids) { if (ids.length) notificar("derivacion", { ids }); },
    // Avisa al vendedor que su venta fue aprobada o rechazada
    resolucion(id) { notificar("resolucion", { trabajoId: id }); },
    mencion(trabajoId, ts) { notificar("mencion", { trabajoId, ts }); },
    async cerrarSesion() {
        if (!soportado) return;
        try {
            const reg = await navigator.serviceWorker.getRegistration();
            const sub = reg && await reg.pushManager.getSubscription();
            if (!sub) return;
            await api("desuscribir", { endpoint: sub.endpoint });
            await sub.unsubscribe();
        } catch (e) { console.warn("Avisos push:", e.message); }
    }
};
