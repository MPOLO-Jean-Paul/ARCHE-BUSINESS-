/** Coordonnées d’origine fournies par Arche Business. */
export const officeLocation = { latitude: -11.605225, longitude: 27.474081 };

export function officeLinks({ latitude, longitude }: typeof officeLocation) {
  const coordinates = `${latitude},${longitude}`;
  const destination = encodeURIComponent(coordinates);
  return {
    coordinates,
    map: `https://maps.google.com/?q=${coordinates}&hl=fr&gl=cd&entry=ac`,
    directions: `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
    embed: `https://www.google.com/maps?q=${destination}&hl=fr&z=16&output=embed`,
  };
}
