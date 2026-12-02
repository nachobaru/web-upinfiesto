// Mapa de las iglesias con Leaflet y OpenStreetMap: sin claves, sin cookies y sin rastreo.
// Lee las iglesias de la lista de enlaces que hay dentro de cada [data-mapa].
// Si Leaflet no carga, la lista se queda visible como enlaces normales.
(() => {
  if (!window.L) return;

  const icono = (aprox) =>
    L.divIcon({
      className: "marca-iglesia" + (aprox ? " marca-iglesia--aprox" : ""),
      html:
        '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false">' +
        '<path d="M32 4v8M28 8h8" stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none"/>' +
        '<path d="M22 60V28l10-12 10 12v32h-6V48a4 4 0 0 0-8 0v12z" fill="currentColor"/>' +
        '<path d="M8 60V40l14-8v28zM42 32l14 8v20H42z" fill="currentColor" opacity=".75"/></svg>',
      iconSize: [34, 34],
      iconAnchor: [17, 17],
      popupAnchor: [0, -15],
    });

  // Pueblos tan cercanos que sus nombres se pisarían: el nombre va a un lado en vez de debajo.
  const LADO = { sevares: "left", sorribas: "right", cadanes: "right", berbio: "left" };
  const DESPLAZA = { left: [-14, 0], right: [14, 0], bottom: [0, 14] };

  const texto = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  document.querySelectorAll("[data-mapa]").forEach((caja) => {
    const enlaces = [...caja.querySelectorAll("a[data-lat]")];
    if (!enlaces.length) return;
    const lienzo = caja.querySelector(".mapa__lienzo");
    const una = enlaces.length === 1;
    caja.classList.add("mapa--listo"); // muestra el lienzo antes de crear el mapa, para que sepa su tamaño

    const mapa = L.map(lienzo, {
      scrollWheelZoom: false, // que la rueda del ratón siga bajando por la página
      dragging: !L.Browser.mobile, // en el móvil, arrastrar con el dedo sigue bajando por la página…
      zoomSnap: 0.5,
      tap: true,
    });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">colaboradores de OpenStreetMap</a>',
    }).addTo(mapa);
    mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    mapa.zoomControl.getContainer().querySelectorAll("a").forEach((a) => {
      a.title = a.classList.contains("leaflet-control-zoom-in") ? "Acercar" : "Alejar";
      a.setAttribute("aria-label", a.title);
    });

    const puntos = enlaces.map((a) => {
      const lat = parseFloat(a.dataset.lat);
      const lon = parseFloat(a.dataset.lon);
      const aprox = a.hasAttribute("data-aprox");
      const nombre = a.textContent.trim();
      const lado = LADO[a.getAttribute("href").split("/").filter(Boolean).pop()] || "bottom";
      const marca = L.marker([lat, lon], {
        icon: icono(aprox),
        title: nombre,
        alt: nombre,
        riseOnHover: true,
      }).addTo(mapa);
      marca.bindPopup(
        '<p class="burbuja__nombre">' + texto(nombre) + "</p>" +
        (a.dataset.templo ? '<p class="burbuja__templo">' + texto(a.dataset.templo) + "</p>" : "") +
        (aprox ? '<p class="burbuja__aviso">Situación aproximada</p>' : "") +
        (una ? "" : '<a class="burbuja__enlace" href="' + a.getAttribute("href") + '">Ver la parroquia</a>')
      );
      // Etiqueta con el nombre, siempre visible, para no tener que adivinar qué marca es cada pueblo.
      marca.bindTooltip(texto(nombre), { permanent: true, direction: lado, offset: DESPLAZA[lado], className: "rotulo-iglesia" });
      return [lat, lon];
    });

    if (una) mapa.setView(puntos[0], Number(caja.dataset.zoom) || 15);
    else mapa.fitBounds(puntos, { paddingTopLeft: [18, 18], paddingBottomRight: [18, 36] });

    // Con muchas iglesias juntas, los nombres se pisan: se ocultan si el mapa está muy alejado.
    const ajustarRotulos = () => caja.classList.toggle("mapa--lejos", !una && mapa.getZoom() < 11.5);
    mapa.on("zoomend", ajustarRotulos);
    ajustarRotulos();

    // …y solo se puede mover el mapa con el dedo después de acercarlo.
    if (L.Browser.mobile) {
      const inicial = mapa.getZoom();
      mapa.on("zoomend", () => (mapa.getZoom() > inicial ? mapa.dragging.enable() : mapa.dragging.disable()));
    }
  });
})();
