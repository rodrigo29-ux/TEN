// Reglas de "quién es quién" para los avisos push (solo servidor).
// El "_" del nombre evita que Vercel publique este archivo como función.

// Respaldo por correo: solo se usa si el usuario no tiene rol en el panel.
// Debe coincidir con las listas del login en app.js.
const ADMINS = ["admin@ten.com", "rpacotaipe@ten.com", "eolortegui@ten.com", "jpalomino@ten.com", "dpacotaipe@ten.com", "ecuta@ten.com", "strujillo@ten.com"];
const SOPORTE = ["wherrera@ten.com"];
const COORDINADORES = ["carlos@ten.com", "jrodriguez@ten.com", "mventocilla@ten.com", "cpacotaipe@ten.com"];
const COBRANZAS = ["crivera@ten.com", "oalvino@ten.com"];
const GESTORES = {
    "carlos@ten.com": "JRODRIGUEZ", "jrodriguez@ten.com": "JRODRIGUEZ",
    "mventocilla@ten.com": "MVENTOCILLA", "cpacotaipe@ten.com": "CPACOTAIPE",
    "crivera@ten.com": "CRIVERA", "oalvino@ten.com": "OALVINO"
};

const ETIQUETAS = {
    "@ventas": ["ventas", "vendedor"],
    "@soporte": ["soporte"],
    "@cobranzas": ["cobranzas"],
    "@admins": ["admin"]
};

const ROLES_OFICINA = ["admin", "soporte", "ventas", "cobranzas"];

const normalizar = (texto) => String(texto || "").trim().toUpperCase();

function rolReal(email, ficha) {
    const rol = ficha && ficha.rol;
    if (rol) {
        if (rol === "admin" || rol === "admin_lurin") return "admin";
        if (rol === "noc") return "soporte";
        if (rol === "ventas") return "ventas";
        if (rol === "cobranzas") return "cobranzas";
        if (rol.startsWith("vendedor")) return "vendedor";
        return "tecnico";
    }
    if (ADMINS.includes(email)) return "admin";
    if (SOPORTE.includes(email)) return "soporte";
    if (COBRANZAS.includes(email)) return "cobranzas";
    if (COORDINADORES.includes(email)) return "ventas";
    if (email.includes("ventas")) return "vendedor";
    return "tecnico";
}

// Mismo nombre que la app muestra (y guarda en tecnicos / asignadoRetencion)
function nombreVisible(email, ficha) {
    if (ficha && ficha.nombre) return ficha.nombre;
    return GESTORES[email] || email.split("@")[0].toUpperCase().replace(/\.VENTAS/g, "");
}

// fichas: documentos de usuarios_sistema
function crearDirectorio(fichas) {
    const porEmail = new Map();
    for (const f of fichas) {
        const email = String(f.email || "").toLowerCase();
        if (email && !porEmail.has(email)) porEmail.set(email, f);
    }
    return (correo) => {
        const email = String(correo || "").toLowerCase();
        const ficha = porEmail.get(email);
        return {
            email,
            rol: rolReal(email, ficha),
            nombre: normalizar(nombreVisible(email, ficha)),
            bloqueado: !!(ficha && ficha.bloqueado === true)
        };
    };
}

function rolesEtiquetados(texto) {
    const limpio = String(texto || "").toLowerCase();
    const roles = new Set();
    for (const [etiqueta, lista] of Object.entries(ETIQUETAS)) {
        if (limpio.includes(etiqueta)) lista.forEach((r) => roles.add(r));
    }
    return roles;
}

module.exports = { crearDirectorio, rolesEtiquetados, normalizar, ROLES_OFICINA };
