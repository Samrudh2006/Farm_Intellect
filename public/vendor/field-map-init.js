/*
 * Field map renderer.
 *
 * The field map is drawn inside a srcdoc iframe, which inherits the app's
 * Content-Security-Policy. script-src is 'self', so an inline <script> in the
 * document is refused and the map never initialises. The drawing code lives in
 * this same-origin file instead, and the page hands it the field data after the
 * iframe has loaded.
 */
(function () {
  window.__renderFieldMap = function (cfg) {
    if (!window.L) return;
    var map = window.__fieldMap;
    if (map) {
      map.remove();
    }
    map = L.map('map').setView([cfg.centerLat, cfg.centerLng], cfg.zoom || 17);
    window.__fieldMap = map;

    var satellite = L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      {
        attribution:
          'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community'
      }
    );

    var terrain = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors'
    });

    (cfg.view === 'satellite' ? satellite : terrain).addTo(map);

    var fields = cfg.fields || [];
    fields.forEach(function (f) {
      var coords = (f.coordinates || []).map(function (c) {
        return [c.lat, c.lng];
      });
      var active = f.id === cfg.selectedId;
      var poly = L.polygon(coords, {
        color: active ? '#ff7800' : '#3388ff',
        weight: active ? 4 : 2,
        fillColor: active ? '#ff7800' : '#3388ff',
        fillOpacity: 0.35
      }).addTo(map);

      poly.bindPopup('<b>' + f.name + '</b><br>Crop: ' + f.crop + '<br>Area: ' + f.area);

      if (active) {
        poly.openPopup();
      }
    });
  };
})();
