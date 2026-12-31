// VOXEL FORGE SETTINGS
export default {
  // DETAIL LEVELS: the standard every model is built to. Models are written in centimetres, so the same model file
  // works at any level; a model picks one with `detail: 'medium'` (or gets the default). Change a number here and
  // every model using that level is rebuilt to it.
  //   res   cubes per metre (80 = 1.25 cm cubes; most games' worlds are in metres: a person is ~1.8 m)
  //   px    the size of one "texture pixel" in cm: each block this size gets its own brightness (the pixel-art grain)
  detail: {
    default: 'high',
    levels: {
      low:    { res: 16, px: 6.25 },      // the first version's chunky look: 6.25 cm cubes
      medium: { res: 40, px: 5 },         // big simple things: a room's walls and floor (2.5 cm cubes)
      high:   { res: 80, px: 2.5 },       // furniture and props (1.25 cm cubes): 5x the first version
      room:   { res: 80, px: 2.5, piece: 120000, total: 1000000 },  // buildings: 1.25 cm cubes; a shell piece up to 120k
                                                                      // triangles, a whole furnished building (2 storeys) 1M
      fine:   { res: 160, px: 1.25, total: 600000 },                // small things full of detail, seen close up
                                                                      // (scooters): 0.625 cm cubes
      // cars (src/core/bricks.js): cubes joined into shiny blocks of different sizes. The total counts every damage level, of which one is drawn
      car:      { res: 16, px: 6.25, bricks: true, piece: 60000, total: 450000 },   // the body: 6.25 cm cubes
      carwheel: { res: 20, px: 5, bricks: true, total: 60000 },                      // the wheels: 5 cm
      carcrack: { res: 60, px: 2, total: 60000 },                                    // cracks and broken glass
      outside:  { res: 8, px: 12.5, bricks: true, piece: 260000, total: 300000 },    // a building seen from the street (models/outside/): 12.5 cm cubes
      outfine:  { res: 16, px: 6.25, bricks: true, piece: 40000, total: 40000 },    // its small things (lamps, plants): 6.25 cm
      rack:   { res: 80, px: 2.5, total: 800000 },                  // a stand full of fine things (12 scooters)
    },
  },

  // TRIANGLE BUDGET: the preview and the export warn when a model goes over.
  //   piece  one model's own cubes (one piece of furniture); a detail level can set its own (room shells)
  //   total  everything drawn for one file (a room with all its furniture)
  budget: { piece: 40000, total: 400000 },

  // the page's address: http://127.0.0.1:<port>. What belongs to one person (their game's folder, their port, where the community is) is
  // not here but in forge.local.json, which is never published (src/server/settings.mjs).
  port: 5180,

  // the community everybody sees who has not chosen another one in Settings: a GitHub project, 'owner/name'. Empty = none.
  community: 'kieranfort/voxel-forge-community',
};
