// Missweisung: Der Kompass zeigt zum magnetischen Nordpol, die Sternkarte rechnet mit dem wahren Norden.
// Erdmagnetfeld nach dem World Magnetic Model 2025 (NOAA/BGS, gemeinfrei), bis Grad 8, gültig 2025 bis 2030.
const G = [-29351.8,-1410.8,-2556.6,2951.1,1649.3,1361,-2404.1,1243.8,453.6,895,799.5,55.7,-281.1,12.1,-233.2,368.9,187.2,-138.7,-142,20.9,64.4,63.8,76.9,-115.7,-40.9,14.9,-60.7,79.5,-77,-8.8,59.3,15.8,2.5,-11.1,14.2,23.2,10.8,-17.5,2,-21.7,16.9,15,-16.8,0.9],
  H = [0,4545.4,0,-3133.6,-815.1,0,-56.6,237.5,-549.5,0,278.6,-133.9,212,-375.6,0,45.4,220.2,-122.9,43,106.1,0,-18.4,16.8,48.8,-59.8,10.9,72.7,0,-48.9,-14.4,-1,23.4,-7.4,-25.1,-2.3,0,7.1,-12.6,11.4,-9.7,12.7,0.7,-5.2,3.9],
  DG = [12,9.7,-11.6,-5.2,-8,-1.3,-4.2,0.4,-15.6,-1.6,-2.4,-6,5.6,-7,0.6,1.4,0,0.6,2.2,0.9,-0.2,-0.4,0.9,1.2,-0.9,0.3,0.9,0,-0.1,-0.1,0.5,-0.1,-0.8,-0.8,0.8,-0.1,0.2,0,0.5,-0.1,0.3,0.2,0,0.2],
  DH = [0,-21.5,0,-27.7,-12.1,0,4,-0.3,-4.1,0,-1.1,4.1,1.6,-4.4,0,-0.5,2.2,0.4,1.7,1.9,0,0.3,-1.6,-0.4,0.9,0.7,0.9,0,0.6,0.5,-0.8,0,-1,0.6,-0.2,0,-0.2,0.5,-0.4,0.4,-0.5,-0.6,0.3,0.2];
const RAD = Math.PI / 180, N = 8;

/** Grad, um die die Kompassnadel vom wahren Norden abweicht (Osten positiv) */
export function missweisung({ breite, laenge }, ms = Date.now()) {
  const jahre = Math.min(5, Math.max(0, (ms - Date.UTC(2025, 0, 1)) / 31557600000));
  const t = (90 - Math.max(-89, Math.min(89, breite))) * RAD, c = Math.cos(t), s = Math.sin(t), l = laenge * RAD;
  // Legendre-Funktionen (Schmidt-normiert) und ihre Ableitung nach dem Polabstand
  const P = [[1]], D = [[0]]; let nord = 0, ost = 0, runter = 0;
  for (let n = 1; n <= N; n++) {
    P[n] = []; D[n] = [];
    for (let m = 0; m <= n; m++) {
      if (m === n) {
        const k = n === 1 ? 1 : Math.sqrt((2 * n - 1) / (2 * n));
        P[n][m] = k * s * P[n - 1][n - 1]; D[n][m] = k * (s * D[n - 1][n - 1] + c * P[n - 1][n - 1]);
      } else {
        const a = (2 * n - 1) / Math.sqrt(n * n - m * m), b = n - 2 >= m ? Math.sqrt(((n - 1) ** 2 - m * m) / (n * n - m * m)) : 0;
        P[n][m] = a * c * P[n - 1][m] - (b && b * P[n - 2][m]); D[n][m] = a * (c * D[n - 1][m] - s * P[n - 1][m]) - (b && b * D[n - 2][m]);
      }
      const i = n * (n + 1) / 2 + m - 1, g = G[i] + jahre * DG[i], h = H[i] + jahre * DH[i];
      const cm = Math.cos(m * l), sm = Math.sin(m * l), r = (6371.2 / 6371) ** (n + 2);
      nord += r * (g * cm + h * sm) * D[n][m]; ost += r * m * (g * sm - h * cm) * P[n][m] / s; runter -= r * (n + 1) * (g * cm + h * sm) * P[n][m];
    }
  }
  return Math.atan2(ost, nord) / RAD;
}
