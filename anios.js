// Fecha y selectores de AÑO según la hora de Perú (UTC-5). Ningún año va fijo en el código.
(() => {
    const PRIMER_ANIO = 2024;

    // "AAAA-MM-DD" de hoy en Perú (toISOString solo daría la fecha UTC: desde las 7 pm ya es "mañana")
    window.fechaPeru = () => new Date(Date.now() - 5 * 3600000).toISOString().slice(0, 10);

    // Opciones desde 2024 hasta el año actual + 1, más los años presentes en los datos.
    // La primera vez elige el año actual; después respeta lo que haya elegido el usuario.
    // datos: fechas "AAAA-MM-DD" o años "AAAA"
    window.llenarSelectorAnio = (id, datos = []) => {
        const select = document.getElementById(id);
        if (!select) return;
        const actual = Number(window.fechaPeru().slice(0, 4));

        const anios = new Set();
        for (let a = PRIMER_ANIO; a <= actual + 1; a++) anios.add(String(a));
        datos.forEach((d) => {
            const anio = String(d || "").trim().slice(0, 4);
            if (/^20\d\d$/.test(anio)) anios.add(anio);
        });
        [...select.options].forEach((o) => { if (/^\d{4}$/.test(o.value)) anios.add(o.value); });

        const elegido = select.dataset.lleno ? select.value : String(actual);
        const fijas = [...select.options].filter((o) => !/^\d{4}$/.test(o.value)); // "Todos"
        select.replaceChildren(...fijas, ...[...anios].sort().map((a) => new Option(a, a)));
        select.value = elegido;
        select.dataset.lleno = "1";
    };
})();
