// WHAT IS IN THIS COLLECTION: the gallery's categories, the colour of the paper their models stand on, and the groups inside them. It is only how they are SHOWN.
// A group lists what is in it: 'cars/' a whole folder, 'street/plane_*' names that begin so, 'yard/bike' one model. The most exact line wins, wherever it stands.
// A new model in a listed folder is sorted by itself; what fits nowhere shows under "Not sorted yet".
export const CATALOG = [
  { id: 'vehicles', paper: '#8fc8ec', name: 'Vehicles', groups: { 'Cars': ['cars/'] } },
  { id: 'buildings', paper: '#f3b98a', name: 'Buildings', groups: { 'Buildings': ['outside/'] } },
  { id: 'nature', paper: '#a6d8a0', name: 'Trees and plants', groups: { 'Trees': ['street/'] } },
  { id: 'things', paper: '#9ad6cf', name: 'Small things', groups: { 'Small things': ['yard/', 'pawn/', 'plaza/'] } },
];
// another name on the page than the model's own
export const LABELS = {};
