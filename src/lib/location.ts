/** Coordonnées fournies et validées par le propriétaire. */
export const officeLocation={latitude:-11.605225,longitude:27.474081};
export const officeCoordinates=officeLocation.latitude+","+officeLocation.longitude;
export const officeMapUrl="https://maps.google.com/?q="+officeCoordinates+"&hl=fr&gl=cd&entry=ac";
export const officeDirectionsUrl="https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(officeCoordinates);
export const officeEmbedUrl="https://maps.google.com/maps?q="+encodeURIComponent(officeCoordinates)+"&hl=fr&z=16&output=embed";
