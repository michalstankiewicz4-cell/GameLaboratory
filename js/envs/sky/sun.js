// Położenie słońca z godziny, szerokości i dnia roku — czysty wzór, bez Three.js: niebo (skykit.js) i zegar stanu środowiska (js/envs/conditions.js).
// Sun position for a time of day (hours, local solar time), latitude and day of the year; degrees, azimuth from north.
export function sunAt(hour, lat = 55, day = 290) {
  const R = Math.PI / 180, dec = -23.44 * Math.cos(2 * Math.PI * (day + 10) / 365) * R, H = (hour - 12) * 15 * R, phi = lat * R;
  const el = Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H));
  const az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / R + 180;
  return { sunEl: el / R, sunAz: (az + 360) % 360 };
}
