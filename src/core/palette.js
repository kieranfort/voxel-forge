// THE PALETTE: every named colour a model can use. A model can also use a raw '#rrggbb' (a matte colour).
//   color    the colour (sRGB hex, as in any paint program)
//   kind     matte (default) | metal (a little shine) | glass (see-through) | glow (lights up, for neon, bulbs, screens)
//            | beam (a see-through glowing light beam: opacity, strength) | hidden (solid but never drawn: the inside lining of hollow parts, see models/_parts.js hollow)
//   pattern  the shading pattern laid over it (src/core/patterns.js): noise (default) | wood | stone | fabric | brushed
//   grain    how strong that pattern is: the darkest shade is about 1 - 2*grain of the colour (0 = flat, 0.25 = strong)
//   relief   a pattern sunk into its flat faces (voxels.js addRelief): grain | rough | ribbed | wrinkle
//   cell     grain in blocks of this many cubes (floors and walls: bigger blocks, fewer triangles)
//   opacity  glass only (0..1)          strength  glow only (how bright the light is)
// Colours are picked to sit well together: warm woods, brass, deep reds, night-blue darks.
//
// PAINT SLOTS (recolourable parts): a colour written '@slot:finish' or '@slot:finish:#rrggbb' ('@accent:gloss:#18b8ae')
// gets its own material in the .glb, named paint_<slot> (userData.paint = the slot), with the colour in the material
// and only the shading in the cubes. So the game (and the preview's colour pickers) can repaint it at any time with
// material.color.set('#ff0000'): one file, any colours. finish = a palette name (how it shines, its grain); the colour
// is the finish's own unless given. Use paint() in models/_parts.js to write one.
export const PALETTE = {
  // finishes for paint slots (clean: little weathering)
  gloss:       { color: '#c8ccd2', kind: 'metal', grain: 0.04, weather: 0.3 },
  satin:       { color: '#24272d', kind: 'metal', grain: 0.07, weather: 0.35 },
  alloy:       { color: '#c9ced6', kind: 'metal', pattern: 'brushed', grain: 0.07, weather: 0.3 },
  rubber:      { color: '#1b1c1f', grain: 0.1, weather: 0.4 },
  griptape:    { color: '#26282e', grain: 0.16, weather: 0.4 },
  // CARS (models/cars/, drawn as blocks: bricks.js). vary: how far apart the shades of its blocks lie. carpaint is a finish for the paint slot `body`
  carpaint:      { color: '#4f6f9f', kind: 'metal', vary: 0.3 },
  carpaint_tiles: { color: '#1a5fc8', kind: 'metal', vary: 0.3, seam: 0.4, edge: 0.8 },     // the same for a car whose blocks differ much in shade: the seams keep quiet
  carpaint_light: { color: '#dedad8', kind: 'metal', vary: 0.1, seam: 0.55 },     // the same for a white car: its blocks hardly differ, softer seams
  carpaint_deep: { color: '#1f2741', vary: 0.3, edge: 1.5 },    // the same for a very dark colour: no shine that would make it grey
  car_black:     { color: '#121216', kind: 'metal', vary: 0.8 },    // trim, grilles, sills
  car_clad:      { color: '#141318', kind: 'metal', vary: 0.35 },   // rough dark plastic: bumpers, arches and sills of a van
  car_trim:      { color: '#141318', kind: 'metal', vary: 0.4, edge: 2.6 },   // black roofs, posts and arches with light edges
  car_jet:       { color: '#0c0b0f', vary: 0.5, edge: 1.6 },     // deep black without a shine: mouths, stripes, tyres of a car in a bright light
  car_jet_trim:  { color: '#16151a', vary: 0.4, edge: 2.4 },    // the same with light edges
  car_carton:    { color: '#8a6238', vary: 0.5 },    // boxes in a van
  car_case:      { color: '#1c2b50', kind: 'metal', vary: 0.3 },    // round white lamps: blue in their light
  car_roof:      { color: '#26262d', kind: 'metal', vary: 0.8 },    // the dark glass roof
  car_post:      { color: '#48464e', kind: 'metal', vary: 0.5 },    // the posts between the windows, slats
  car_tyre:      { color: '#2b2a30', kind: 'metal', vary: 0.35 },
  car_rim:       { color: '#4a4950', kind: 'metal', vary: 0.5 },
  car_silver:    { color: '#bab7be', kind: 'metal', vary: 0.35 },
  car_seat:      { color: '#2e2a29', vary: 0.4 },
  car_under:     { color: '#08080a', vary: 0.4, flat: true, plain: true },   // (plain: black plates behind the skin need no cut edges)
  car_bare:      { color: '#8d8f94', kind: 'metal', vary: 0.5 },    // paint scraped off
  car_soot:      { color: '#14110e', vary: 0.6 },
  car_lamp_off:  { color: '#5b636c', kind: 'metal', vary: 0.4 },
  car_lamp:      { color: '#eef5ff', kind: 'glow', strength: 2.2, grain: 0 },
  car_tail:      { color: '#ff2a22', kind: 'glow', strength: 0.9, grain: 0 },
  car_glass:     { color: '#12131a', kind: 'glass', opacity: 0.9, vary: 1.2 },
  car_tail_core: { color: '#ff8f78', kind: 'glow', strength: 1.15, grain: 0 },
  car_tail_deep: { color: '#a5060f', kind: 'glow', strength: 0.8, grain: 0 },   // the same for a white car, in its brighter light
  car_tail_warm: { color: '#ee3e36', kind: 'glow', strength: 0.9, grain: 0 },
  car_tail_orange: { color: '#ff7412', kind: 'glow', strength: 0.95, grain: 0 },   // turn signals, and their lighter half
  car_tail_gold: { color: '#ffa41c', kind: 'glow', strength: 0.95, grain: 0 },
  car_tail_amber: { color: '#c93e12', kind: 'glow', strength: 0.75, grain: 0 },   // the marker on a fender's side
  car_shard:     { color: '#59636d', kind: 'glass', opacity: 0.75, grain: 0 },
  car_crack:     { color: '#d3dde4', kind: 'glass', opacity: 0.9, grain: 0 },
  // BUILDINGS SEEN FROM THE STREET (models/outside/, drawn as blocks: bricks.js)
  out_stone:    { color: '#c79d8d', vary: 0.16 },    // the bank's pale stone, and its lighter, greyer and darker blocks
  out_stone_l:  { color: '#ecd0bc', vary: 0.1 },
  out_stone_m:  { color: '#a37d72', vary: 0.2 },
  out_stone_d:  { color: '#7c5f5b', vary: 0.28 },
  out_stone_1:  { color: '#d4ad9b', vary: 0.14 },    // (between them: single blocks a little paler or darker)
  out_stone_2:  { color: '#b88e80', vary: 0.16 },
  out_brown:    { color: '#70463b', vary: 0.34 },     // the brown stone in the recesses
  out_brown_d:  { color: '#472a25', vary: 0.34 },
  out_lime:     { color: '#cbb48f', vary: 0.14 },    // the Central Bank's honey limestone (the same family as its banking hall: bank_stone_*), lighter, greyer and darker
  out_lime_l:   { color: '#e9dabb', vary: 0.1 },
  out_lime_m:   { color: '#a8916e', vary: 0.18 },
  out_lime_d:   { color: '#776650', vary: 0.24 },
  out_lime_1:   { color: '#d8c4a0', vary: 0.12 },
  out_lime_2:   { color: '#bba37d', vary: 0.14 },
  out_marble:   { color: '#274236', vary: 0.3 },      // its dark green marble foot, as inside
  out_marble_d: { color: '#1a2e26', vary: 0.3 },
  out_copper:   { color: '#4e8a78', vary: 0.26 },     // the dome: old copper
  out_copper_l: { color: '#6fa893', vary: 0.22 },
  out_copper_d: { color: '#356457', vary: 0.26 },
  out_walnut:   { color: '#4a2c1c', vary: 0.3 },
  out_letter:   { color: '#1d1013', vary: 0.2 },
  out_roof:     { color: '#42305a', vary: 0.5 },    // purple slates
  out_pave:     { color: '#d0a88a', vary: 0.24 },
  out_iron:     { color: '#15151b', kind: 'metal', vary: 0.4 },   // window frames, lamps
  out_bronze:   { color: '#4a2c20', kind: 'metal', vary: 0.35 },
  out_gold:     { color: '#c99a34', kind: 'metal', vary: 0.25 },
  out_gold_d:   { color: '#7d5a1a', kind: 'metal', vary: 0.25 },
  out_lamp:     { color: '#ffc56a', kind: 'glow', strength: 0.9 },
  out_purple:   { color: '#a24bff', kind: 'glow', strength: 0.85, grain: 0 },     // neon outside: soft, so it doesn't blind
  out_cyan:     { color: '#4fd8e6', kind: 'glow', strength: 0.8, grain: 0 },
  out_red:      { color: '#ff4048', kind: 'glow', strength: 0.9, grain: 0 },
  out_pink:     { color: '#ff62c6', kind: 'glow', strength: 0.9, grain: 0 },
  cas_pane:     { color: '#f0cf8a', kind: 'glow', strength: 0.6 },     // the lit panes of the casino's marquee
  cas_pane_l:   { color: '#fff0c4', kind: 'glow', strength: 0.75 },
  cas_pane_d:   { color: '#d99a52', kind: 'glow', strength: 0.5 },
  out_leaf:     { color: '#355c28', vary: 0.35 },
  out_leaf_l:   { color: '#4f7f36', vary: 0.35 },
  out_leaf_d:   { color: '#24431f', vary: 0.35 },
  out_bark:     { color: '#5b3d2a', vary: 0.35 },
  out_soil:     { color: '#4a3021', vary: 0.35 },
  // woods
  wood_dark:   { color: '#4a2b19', pattern: 'wood', grain: 0.48, cell: 2, relief: 'grain' },
  wood:        { color: '#6a4026', pattern: 'wood', grain: 0.42, cell: 2, relief: 'grain' },
  wood_light:  { color: '#93603a', pattern: 'wood', grain: 0.38, cell: 2, relief: 'grain' },
  wood_red:    { color: '#5c2418', pattern: 'wood', grain: 0.44, cell: 2, relief: 'grain' },
  // metals
  brass:       { color: '#c79a45', kind: 'metal', pattern: 'brushed', grain: 0.2 },
  gold:        { color: '#efc35a', kind: 'metal', pattern: 'brushed', grain: 0.12 },
  gold_dark:   { color: '#9c7428', kind: 'metal', pattern: 'brushed', grain: 0.2 },
  silver:      { color: '#c2c8cf', kind: 'metal', pattern: 'brushed', grain: 0.1 },
  steel:       { color: '#6b737c', kind: 'metal', pattern: 'brushed', grain: 0.2 },
  chrome:      { color: '#dfe4ea', kind: 'metal', pattern: 'brushed', grain: 0.06 },
  // darks and neutrals
  black:       { color: '#17181c', pattern: 'noise', grain: 0.2 },
  charcoal:    { color: '#2b2d33', pattern: 'noise', grain: 0.2, relief: 'rough' },
  navy:        { color: '#1c2438', pattern: 'noise', grain: 0.22 },
  cream:       { color: '#e6dac0', pattern: 'noise', grain: 0.08 },
  paper:       { color: '#efe7d4', pattern: 'noise', grain: 0.06 },
  white:       { color: '#f2f2ee', pattern: 'noise', grain: 0.05 },
  grey:        { color: '#8a8d93', pattern: 'noise', grain: 0.14 },
  // fabrics
  velvet:      { color: '#6e1a26', pattern: 'fabric', grain: 0.26 },
  velvet_dark: { color: '#2c1116', pattern: 'fabric', grain: 0.3 },
  leather:     { color: '#4a1e16', pattern: 'stone', grain: 0.26, relief: 'wrinkle' },
  rug_red:     { color: '#86262a', pattern: 'fabric', grain: 0.22 },
  rug_gold:    { color: '#b78a3f', pattern: 'fabric', grain: 0.2 },
  rug_navy:    { color: '#23304f', pattern: 'fabric', grain: 0.26 },
  // rooms
  plaster:     { color: '#b9a88a', pattern: 'stone', grain: 0.16, cell: 2, relief: 'chipped' },
  plaster_dark:{ color: '#4a3530', pattern: 'stone', grain: 0.2, cell: 2, relief: 'chipped' },
  tile_dark:   { color: '#2a2c33', pattern: 'stone', grain: 0.22, cell: 2 },
  tile_light:  { color: '#c9bfab', pattern: 'stone', grain: 0.14, cell: 2 },
  skirting:    { color: '#2e1b11', pattern: 'wood', grain: 0.44, cell: 2, relief: 'grain' },
  // nature
  leaf:        { color: '#3c7a37', pattern: 'noise', grain: 0.22 },
  leaf_dark:   { color: '#26532a', pattern: 'noise', grain: 0.22 },
  leaf_light:  { color: '#64a04a', pattern: 'noise', grain: 0.2 },
  petal_pink:  { color: '#d8607e', pattern: 'noise', grain: 0.2 },
  petal_white: { color: '#ece4d4', pattern: 'noise', grain: 0.14 },
  petal_red:   { color: '#b52a32', pattern: 'noise', grain: 0.2 },
  bark:        { color: '#6b5034', pattern: 'wood', grain: 0.3 },
  terracotta:  { color: '#9a4d2c', pattern: 'stone', grain: 0.18, relief: 'rough' },
  terracotta_dark: { color: '#6e3420', pattern: 'stone', grain: 0.18, relief: 'rough' },
  soil:        { color: '#3a2a1e', pattern: 'stone', grain: 0.24 },
  // colours for things
  red:         { color: '#b3262d', pattern: 'noise', grain: 0.14 },
  blue:        { color: '#2d5ea8', pattern: 'noise', grain: 0.14 },
  green:       { color: '#2f7a4a', pattern: 'noise', grain: 0.14 },
  orange:      { color: '#d9762b', pattern: 'noise', grain: 0.12 },
  sunburst:    { color: '#c2451f', pattern: 'noise', grain: 0.12 },
  amber:       { color: '#e0a040', pattern: 'noise', grain: 0.1 },
  // gems (a little shine)
  ruby:        { color: '#c21a3a', kind: 'metal', grain: 0.02 },
  sapphire:    { color: '#2a55c9', kind: 'metal', grain: 0.02 },
  emerald:     { color: '#1f9a5a', kind: 'metal', grain: 0.02 },
  // pawn shop set
  leather_brown: { color: '#7b3e1f', pattern: 'stone', grain: 0.24, relief: 'wrinkle' },
  leather_shadow:{ color: '#3f1c0c', pattern: 'stone', grain: 0.2 },
  leather_black: { color: '#26262b', pattern: 'stone', grain: 0.22, relief: 'wrinkle' },
  leather_tan:   { color: '#b0703c', pattern: 'stone', grain: 0.22, relief: 'wrinkle' },   // lighter cushions
  leather_grey:  { color: '#55555e', pattern: 'stone', grain: 0.2, relief: 'wrinkle' },
  velvet_rose:   { color: '#a3293d', pattern: 'fabric', grain: 0.3, relief: 'ribbed' },
  velvet_black:{ color: '#17151b', pattern: 'fabric', grain: 0.28, relief: 'ribbed' },
  metal_dark:  { color: '#363940', kind: 'metal', pattern: 'brushed', grain: 0.2 },
  metal_grey:  { color: '#5f646e', kind: 'metal', pattern: 'brushed', grain: 0.18 },
  ceramic:     { color: '#ddd5c5', pattern: 'stone', grain: 0.1, relief: 'rough' },
  plastic_white: { color: '#e6e2d8', grain: 0.06 },
  plastic_beige: { color: '#bdb39d', grain: 0.1 },
  counter_top: { color: '#d4cdbf', pattern: 'stone', grain: 0.1 },
  tolex:       { color: '#1c1c20', pattern: 'fabric', grain: 0.28, relief: 'ribbed' },
  grille:      { color: '#463b2c', pattern: 'fabric', grain: 0.34, relief: 'ribbed' },
  guitar_yellow: { color: '#e3a524', grain: 0.1 },
  sign_purple: { color: '#2a1842', grain: 0.18 },
  rug_brown:   { color: '#5b2a1b', pattern: 'fabric', grain: 0.22, relief: 'ribbed' },
  cardboard:   { color: '#a9804e', pattern: 'fabric', grain: 0.14 },
  cardboard_dark: { color: '#86613a', pattern: 'fabric', grain: 0.14 },
  pegboard:    { color: '#b59468', pattern: 'noise', grain: 0.1 },
  tile_mid:    { color: '#7a746c', pattern: 'stone', grain: 0.18, cell: 2 },
  // casino (Las Vegas): ornate carpet, damask walls, marble, night-stone outside, felt, velvet, painted slot cabinets
  carpet_casino: { color: '#d4923c', pattern: 'carpet', grain: 0.75, cell: 1 },
  wallpaper_red: { color: '#5e1622', pattern: 'damask', grain: 0.28, cell: 1 },
  wallpaper_navy:{ color: '#1c2348', pattern: 'damask', grain: 0.3, cell: 1 },    // the Vegas pawn shop's walls
  lacquer:     { color: '#141016', pattern: 'brushed', grain: 0.14 },              // glossy black furniture (Vegas look)
  lacquer_red: { color: '#6a0f1c', pattern: 'brushed', grain: 0.16 },
  marble_cream: { color: '#dccfb4', pattern: 'marble', grain: 0.2, cell: 1 },
  marble_dark: { color: '#3b3142', pattern: 'marble', grain: 0.3, cell: 1 },
  tile_blue:   { color: '#a9bfdc', pattern: 'tiles', grain: 0.3, cell: 1 },
  // THE CROWN LOOK (rooms/casino/casino_crown.js recolours the casino with these): a casino of
  // dusty mauve stone #846675, oxblood #5c2029, peach trim #d7a899, plum
  // #5b0e5a and violet #8d15ae accents, amber lights, ivy #42691c, with heavier grain like its chunky pixels
  crown_carpet:  { color: '#8e4e6e', pattern: 'carpet_plum', grain: 0.8, cell: 1 },
  crown_wall:    { color: '#5a1f48', pattern: 'damask_plum', grain: 0.34, cell: 1 },
  crown_panel:   { color: '#4e1a22', pattern: 'wood', grain: 0.5, cell: 2 },           // oxblood wainscot
  crown_stone:   { color: '#7e6270', pattern: 'marble', grain: 0.32, cell: 1 },        // dusty mauve arcades
  crown_stone_dark: { color: '#4c3442', pattern: 'marble', grain: 0.34, cell: 1 },
  crown_plaster: { color: '#6e5462', pattern: 'stone', grain: 0.24, cell: 2, relief: 'chipped' },
  crown_peach:   { color: '#d7a899', pattern: 'stone', grain: 0.18 },
  crown_gold:    { color: '#e8a24e', kind: 'metal', pattern: 'brushed', grain: 0.2 },
  crown_gold_dark: { color: '#8a5424', kind: 'metal', pattern: 'brushed', grain: 0.24 },
  crown_velvet:  { color: '#6e1240', pattern: 'fabric', grain: 0.32, relief: 'wrinkle' },  // plum-oxblood seats
  crown_violet:  { color: '#7a1aa0', pattern: 'fabric', grain: 0.32, relief: 'wrinkle' },  // the violet accent
  crown_rug:     { color: '#5b0e5a', pattern: 'fabric', grain: 0.3 },
  crown_wood:    { color: '#5a2a20', pattern: 'wood', grain: 0.5, cell: 2, relief: 'grain' },
  crown_brick:   { color: '#5c2029', pattern: 'stone', grain: 0.3, cell: 2 },
  crown_ivy:     { color: '#42691c', pattern: 'noise', grain: 0.3 },
  crown_ivy_dark:{ color: '#2a4512', pattern: 'noise', grain: 0.3 },
  crown_ivy_light:{ color: '#6a8a26', pattern: 'noise', grain: 0.28 },
  crown_felt:    { color: '#245a3a', pattern: 'fabric', grain: 0.24 },
  // THE PAWN LOOK (the pawn shop's theme): natural colours: red brick #8f343a, warm
  // brown wood #5d3126, worn grey stone, near-black, brass signs #e0bd70, blue-grey glass; heavier grain
  pawn_brick:    { color: '#80342e', pattern: 'brick', grain: 0.42, cell: 0.4 },
  pawn_panel:    { color: '#4a2818', pattern: 'wood', grain: 0.5, cell: 2 },          // brown wainscot
  pawn_stone:    { color: '#6e6662', pattern: 'marble', grain: 0.3, cell: 1 },        // worn grey stone trim
  pawn_stone_dark: { color: '#33302f', pattern: 'marble', grain: 0.32, cell: 1 },
  pawn_plaster:  { color: '#7c7068', pattern: 'stone', grain: 0.24, cell: 2, relief: 'chipped' },
  pawn_brass:    { color: '#d8b064', kind: 'metal', pattern: 'brushed', grain: 0.2 },
  pawn_brass_dark: { color: '#7c5a2c', kind: 'metal', pattern: 'brushed', grain: 0.24 },
  pawn_red:      { color: '#7a2226', pattern: 'fabric', grain: 0.3, relief: 'wrinkle' },  // deep red seats
  pawn_wood:     { color: '#66381f', pattern: 'wood', grain: 0.5, cell: 2, relief: 'grain' },
  pawn_rug:      { color: '#6a2c22', pattern: 'fabric', grain: 0.3 },
  // THE GUN STORE (an airsoft shop): tan brick over charcoal steel, warm plank floors, polymer black / tan / olive guns
  gun_brick:     { color: '#a58a66', pattern: 'brick', grain: 0.4, cell: 0.4 },        // sandy tan brick walls
  gun_steel:     { color: '#2e2f33', kind: 'metal', pattern: 'brushed', grain: 0.22 },  // charcoal steel wainscot, trim
  gun_stone:     { color: '#77706a', pattern: 'stone', grain: 0.3, cell: 1 },
  gun_stone_dark: { color: '#3a3836', pattern: 'stone', grain: 0.3, cell: 1 },
  gun_plaster:   { color: '#8f8270', pattern: 'stone', grain: 0.24, cell: 2, relief: 'chipped' },
  gun_metal:     { color: '#8a8478', kind: 'metal', pattern: 'brushed', grain: 0.2 },  // dull gunmetal (for brass/gold)
  gun_wood:      { color: '#7a4a2a', pattern: 'wood', grain: 0.5, cell: 2, relief: 'grain' },   // warm plank floors
  gun_rug:       { color: '#34302c', pattern: 'fabric', grain: 0.3 },
  gun_leather:   { color: '#2a2422', pattern: 'fabric', grain: 0.26, relief: 'wrinkle' },
  gun_black:     { color: '#1d1e21', pattern: 'noise', grain: 0.16 },                   // polymer
  gun_tan:       { color: '#9c8259', pattern: 'noise', grain: 0.18 },                   // flat dark earth
  gun_olive:     { color: '#4d5232', pattern: 'noise', grain: 0.18 },                   // olive drab
  gun_slat:      { color: '#3a3b3e', pattern: 'brushed', grain: 0.16 },                 // slat wall boards
  gun_crate:     { color: '#5b5a36', pattern: 'wood', grain: 0.4, cell: 2 },            // army green crates
  gun_foam:      { color: '#26272a', pattern: 'fabric', grain: 0.2, relief: 'ribbed' }, // case foam, range mats
  // the arcade (models/rooms/_themes.js ARCADE): night purple brick, black steel, purple and plum checker tiles
  arc_brick:     { color: '#3d3448', pattern: 'brick', grain: 0.42, cell: 0.4 },        // dark purple-grey brick walls
  arc_steel:     { color: '#1c1a24', kind: 'metal', pattern: 'brushed', grain: 0.2 },   // black steel wainscot, trim
  arc_tile:      { color: '#5c4a6e', pattern: 'stone', grain: 0.26, cell: 1 },          // checker floor, light
  arc_tile_dark: { color: '#2f2639', pattern: 'stone', grain: 0.26, cell: 1 },          // checker floor, dark
  arc_plaster:   { color: '#3f3750', pattern: 'stone', grain: 0.22, cell: 2 },          // dark ceilings
  arc_metal:     { color: '#6c6680', kind: 'metal', pattern: 'brushed', grain: 0.2 },   // (for brass / gold)
  arc_wood:      { color: '#4a3128', pattern: 'wood', grain: 0.45, cell: 2, relief: 'grain' },
  arc_carpet:    { color: '#2c2142', pattern: 'carpet', grain: 0.35 },
  arc_block_a:   { color: '#5b4a70', pattern: 'stone', grain: 0.32, cell: 1 },          // the arcade's rough stone blocks
  arc_block_b:   { color: '#4c3e5e', pattern: 'stone', grain: 0.32, cell: 1 },
  arc_block_c:   { color: '#66547c', pattern: 'stone', grain: 0.32, cell: 1 },
  arc_block_dark: { color: '#352b44', pattern: 'stone', grain: 0.3, cell: 1 },          // plinths, door linings, pillars' cores
  arc_mortar:    { color: '#211a2a', pattern: 'noise', grain: 0.15 },
  arc_pave_a:    { color: '#8a6a68', pattern: 'stone', grain: 0.3, cell: 1 },           // mauve-brown stone floor slabs
  arc_pave_b:    { color: '#7a5c5e', pattern: 'stone', grain: 0.3, cell: 1 },
  arc_pave_c:    { color: '#957575', pattern: 'stone', grain: 0.3, cell: 1 },
  arc_pave_d:    { color: '#6c5054', pattern: 'stone', grain: 0.3, cell: 1 },
  arc_grout:     { color: '#3b2f38', pattern: 'noise', grain: 0.15 },
  arc_check_light: { color: '#a698b0', pattern: 'stone', grain: 0.2, cell: 1 },         // the retro corner's checkerboard
  arc_check_dark: { color: '#3c3346', pattern: 'stone', grain: 0.2, cell: 1 },
  arc_rug_purple: { color: '#5a2f82', pattern: 'carpet', grain: 0.3 },
  arc_rug_red:   { color: '#7a2030', pattern: 'carpet', grain: 0.3 },
  arc_rug_border: { color: '#2a1d36', pattern: 'fabric', grain: 0.2 },
  arc_mat:       { color: '#24222c', pattern: 'fabric', grain: 0.2 },                   // the racing games' rubber mat
  bank_stone_a:  { color: '#cbb89a', pattern: 'stone', grain: 0.2, cell: 1 },          // the bank's dressed limestone blocks
  bank_stone_b:  { color: '#bfac8f', pattern: 'stone', grain: 0.2, cell: 1 },
  bank_stone_c:  { color: '#d4c3a6', pattern: 'stone', grain: 0.2, cell: 1 },
  bank_joint:    { color: '#8d7c66', pattern: 'noise', grain: 0.1 },                    // thin sunk joints between them
  bank_stone_dark: { color: '#6f6252', pattern: 'stone', grain: 0.22, cell: 1 },        // plinths, door linings, cornice shadows
  bank_dado:     { color: '#2b1a12', pattern: 'wood', grain: 0.32, cell: 2 },               // dark walnut wainscot panels
  bank_dado_edge: { color: '#170d08', pattern: 'wood', grain: 0.2, cell: 2 },
  bank_bronze:   { color: '#a07a3c', kind: 'metal', pattern: 'brushed', grain: 0.16 },  // rails, grilles, lamp brass
  bank_bronze_dark: { color: '#5e4524', kind: 'metal', pattern: 'brushed', grain: 0.18 },
  bank_iron:     { color: '#25221f', kind: 'metal', pattern: 'brushed', grain: 0.12 },  // balcony balusters
  bank_tile_cream: { color: '#e2d6bd', kind: 'metal', pattern: 'marble', grain: 0.14 }, // the hall's polished floor squares
  bank_tile_rust: { color: '#b39470', kind: 'metal', pattern: 'marble', grain: 0.14 },  // (tan: the hall's second stone)
  bank_tile_dark: { color: '#2b2622', kind: 'metal', pattern: 'marble', grain: 0.12 },
  bank_oak:      { color: '#7a4f2e', pattern: 'wood', grain: 0.38, cell: 2, relief: 'grain' },   // office floor boards
  bank_door:     { color: '#4a2c1c', pattern: 'wood', grain: 0.4, cell: 2 },                 // walnut, smooth (door leaves)
  bank_walnut:   { color: '#4a2c1c', pattern: 'wood', grain: 0.4, cell: 2, relief: 'grain' },    // desks, counters, doors
  bank_leather:  { color: '#24452f', pattern: 'fabric', grain: 0.2, relief: 'wrinkle' },  // green desk leather, chairs
  bank_carpet:   { color: '#5e1a20', pattern: 'damask', grain: 0.22 },                   // burgundy office carpet
  bank_plaster:  { color: '#efe6d4', pattern: 'stone', grain: 0.08, cell: 2 },           // warm white ceilings
  bank_concrete: { color: '#6c6c68', pattern: 'stone', grain: 0.2, cell: 2 },            // the basement
  bank_concrete_dark: { color: '#4a4a47', pattern: 'stone', grain: 0.2, cell: 2 },
  bank_steel:    { color: '#8b9097', kind: 'metal', pattern: 'brushed', grain: 0.14 },   // the vault
  bank_red:      { color: '#7c1518', pattern: 'carpet', grain: 0.2 },                     // the red carpets
  bank_red_dark: { color: '#55090d', pattern: 'carpet', grain: 0.18 },
  bank_gold_trim: { color: '#c0913c', kind: 'metal', pattern: 'brushed', grain: 0.12 },   // the carpets' gold borders
  bank_vblock_a: { color: '#55524f', pattern: 'stone', grain: 0.22, cell: 1 },            // the vault's dark granite
  bank_vblock_b: { color: '#4a4744', pattern: 'stone', grain: 0.22, cell: 1 },
  bank_vblock_c: { color: '#605c58', pattern: 'stone', grain: 0.22, cell: 1 },
  bank_vblock_dark: { color: '#2e2c2a', pattern: 'stone', grain: 0.2, cell: 1 },
  bank_vjoint:   { color: '#252321', pattern: 'noise', grain: 0.1 },
  bank_cctv:     { color: '#6fa0c8', kind: 'glow', strength: 0.9, grain: 0 },             // camera screens
  burlap:        { color: '#8a6a43', pattern: 'fabric', grain: 0.25, relief: 'ribbed' },   // coin sacks
  bank_sea:      { color: '#16335e', kind: 'glow', strength: 0.7, grain: 0 },             // the map screen's dark sea
  bank_diamond:  { color: '#dff4ff', kind: 'glow', strength: 1.1, grain: 0 },             // the vault's diamonds (they shine)
  bank_diamond_b: { color: '#8fd0f2', kind: 'glow', strength: 0.85, grain: 0 },           // (their blue facets)
  bank_glint:    { color: '#ffffff', kind: 'glow', strength: 2.2, grain: 0 },             // sparkles over the diamonds
  bank_opal:     { color: '#fff1d6', kind: 'glow', strength: 1.3, grain: 0 },            // opal glass globes
  bank_cash:     { color: '#5f8a55', pattern: 'fabric', grain: 0.2 },                  // bundles of notes
  bank_shade:    { color: '#1f6b3f', kind: 'metal', pattern: 'brushed', grain: 0.08 },  // a banker's lamp's green glass shade
  club_block_a:  { color: '#3a2c48', pattern: 'stone', grain: 0.3, cell: 1 },          // dark purple-black bricks
  club_block_b:  { color: '#30253d', pattern: 'stone', grain: 0.3, cell: 1 },
  club_block_c:  { color: '#443453', pattern: 'stone', grain: 0.3, cell: 1 },
  club_block_dark: { color: '#1f1828', pattern: 'stone', grain: 0.28, cell: 1 },         // plinths, door linings, pillars' cores
  club_mortar:   { color: '#140f1a', pattern: 'noise', grain: 0.15 },
  club_tile_a:   { color: '#3d3046', pattern: 'stone', grain: 0.24, cell: 1 },          // dark glossy purple-grey floor tiles
  club_tile_b:   { color: '#342940', pattern: 'stone', grain: 0.24, cell: 1 },
  club_tile_c:   { color: '#46384f', pattern: 'stone', grain: 0.24, cell: 1 },
  club_tile_d:   { color: '#2e2438', pattern: 'stone', grain: 0.24, cell: 1 },
  club_grout:    { color: '#18121e', pattern: 'noise', grain: 0.15 },
  club_ceiling:  { color: '#221a2b', pattern: 'stone', grain: 0.2, cell: 2 },
  club_stage:    { color: '#1c1522', kind: 'metal', pattern: 'brushed', grain: 0.08 },  // the stage's glossy black top
  club_wood:     { color: '#2b1a1e', pattern: 'wood', grain: 0.4, cell: 2, relief: 'grain' },
  club_rug:      { color: '#5a1a2e', pattern: 'carpet', grain: 0.3 },                   // deep red rugs
  wst_block_a:   { color: '#3a3533', pattern: 'stone', grain: 0.3, cell: 1 },          // the watch store's charcoal stone blocks
  wst_block_b:   { color: '#2f2b2a', pattern: 'stone', grain: 0.3, cell: 1 },
  wst_block_c:   { color: '#443e3a', pattern: 'stone', grain: 0.3, cell: 1 },
  wst_block_dark: { color: '#1e1b1a', pattern: 'stone', grain: 0.28, cell: 1 },         // plinths, door linings, pillars' cores
  wst_mortar:    { color: '#131111', pattern: 'noise', grain: 0.15 },
  wst_tile_a:    { color: '#4b4440', pattern: 'stone', grain: 0.26, cell: 1 },          // dark stone floor tiles
  wst_tile_b:    { color: '#423b38', pattern: 'stone', grain: 0.26, cell: 1 },
  wst_tile_c:    { color: '#544b45', pattern: 'stone', grain: 0.26, cell: 1 },
  wst_tile_d:    { color: '#3a3431', pattern: 'stone', grain: 0.26, cell: 1 },
  wst_grout:     { color: '#221e1c', pattern: 'noise', grain: 0.15 },
  wst_ceiling:   { color: '#2c2826', pattern: 'stone', grain: 0.2, cell: 2 },
  wst_wood:      { color: '#2a1d16', pattern: 'wood', grain: 0.4, cell: 2, relief: 'grain' },   // the cases' dark wood
  wst_rug:       { color: '#272220', pattern: 'carpet', grain: 0.3 },
  wst_felt:      { color: '#e9e2d4', pattern: 'fabric', grain: 0.1 },                    // the pale beds the watches sit on
  // THE HERB STORE: dark grey stone blocks with a green cast,
  // grey stone tiles downstairs, beige tiles in the grow rooms upstairs, warm wood, green neon, purple and warm grow light
  wd_block_a:    { color: '#45474a', pattern: 'stone', grain: 0.3, cell: 1 },
  wd_block_b:    { color: '#3a3d3f', pattern: 'stone', grain: 0.3, cell: 1 },
  wd_block_c:    { color: '#50524f', pattern: 'stone', grain: 0.3, cell: 1 },
  wd_block_dark: { color: '#222426', pattern: 'stone', grain: 0.28, cell: 1 },
  wd_mortar:     { color: '#171918', pattern: 'noise', grain: 0.15 },
  wd_tile_a:     { color: '#6a6862', pattern: 'stone', grain: 0.24, cell: 1 },
  wd_tile_b:     { color: '#5e5c57', pattern: 'stone', grain: 0.24, cell: 1 },
  wd_tile_c:     { color: '#74716a', pattern: 'stone', grain: 0.24, cell: 1 },
  wd_tile_d:     { color: '#55534f', pattern: 'stone', grain: 0.24, cell: 1 },
  wd_grout:      { color: '#2c2b29', pattern: 'noise', grain: 0.15 },
  wd_ceiling:    { color: '#2f3130', pattern: 'stone', grain: 0.2, cell: 2 },
  wd_floor:      { color: '#a8977a', pattern: 'tiles', grain: 0.16, cell: 1 },             // the grow rooms' beige tiles
  wd_wood:       { color: '#6b4a2e', pattern: 'wood', grain: 0.38, cell: 2 },              // counters, shelves (no relief)
  wd_wood_dark:  { color: '#3b2a1d', pattern: 'wood', grain: 0.38, cell: 2 },
  wd_rug:        { color: '#2e4a2c', pattern: 'carpet', grain: 0.28 },
  wd_soil:       { color: '#3a2a1e', pattern: 'noise', grain: 0.3 },
  wd_pot:        { color: '#1f2120', pattern: 'fabric', grain: 0.2 },                     // black fabric grow pots
  wd_bud:        { color: '#8db04a', pattern: 'noise', grain: 0.3 },                      // buds (frosty light green)
  wd_hair:       { color: '#c9803c', pattern: 'noise', grain: 0.2 },                      // their orange hairs
  wd_plastic:    { color: '#d9d6cc', pattern: 'noise', grain: 0.1 },                      // tanks, jugs
  // THE APARTMENTS (rooms/apartment/, props in models/apartment/)
  apt_corridor:  { color: '#6e6250', pattern: 'stone', grain: 0.06, cell: 3 },          // the corridors' warm grey-brown paint
  apt_tape:      { color: '#e2c23a', grain: 0.05 },                                    // floor tape marking a pot's place
  apt_bamboo:    { color: '#c7a865', pattern: 'wood', grain: 0.2, cell: 1 },            // plant stakes
  apt_blanket:   { color: '#7d8088', pattern: 'fabric', grain: 0.22 },                 // the basic bed's grey blanket
  // THE APARTMENTS (rooms/apartment_building/, models/apartment/): bright and clean (the theme's weather), warm cream
  // walls over white panelling, honey oak floorboards, white trim, brass; the beds, sofas and rugs in strong colours
  // (the pictures' look, through the APARTMENT theme: dark charcoal stone block walls, grey stone ledges, warm floors)
  // PEOPLE: skin tones (each with a shade for the creases), hair, faces and their clothes
  dnc_skin_light: { color: '#f2b98b', pattern: 'noise', grain: 0.05 }, dnc_skin_light_d: { color: '#d99368', pattern: 'noise', grain: 0.05 },
  dnc_skin_tan:   { color: '#dc9963', pattern: 'noise', grain: 0.05 }, dnc_skin_tan_d: { color: '#bb7648', pattern: 'noise', grain: 0.05 },
  dnc_skin_brown: { color: '#a5603a', pattern: 'noise', grain: 0.05 }, dnc_skin_brown_d: { color: '#7f4428', pattern: 'noise', grain: 0.05 },
  dnc_bikini:    { color: '#b0226c', pattern: 'fabric', grain: 0.12 },
  dnc_bikini_dark: { color: '#7a1450', pattern: 'fabric', grain: 0.1 },
  dnc_boot:      { color: '#c42a7c', pattern: 'noise', grain: 0.08 },
  dnc_sole:      { color: '#6c1244', pattern: 'noise', grain: 0.08 },
  dnc_gold:      { color: '#e6b845', kind: 'metal', pattern: 'brushed', grain: 0.1 },
  dnc_band:      { color: '#c8a2d8', pattern: 'fabric', grain: 0.1 },
  dnc_eye:       { color: '#2c1912', grain: 0.02 }, dnc_eye_lit: { color: '#fff6ee', grain: 0 },
  dnc_lash:      { color: '#1a1014', grain: 0.02 },
  dnc_lip:       { color: '#d0506a', grain: 0.04 }, dnc_blush: { color: '#ee9a8c', grain: 0.04 },
  dnc_hair_brown: { color: '#5c2f1d', pattern: 'noise', grain: 0.28 },
  dnc_hair_blonde: { color: '#e9b748', pattern: 'noise', grain: 0.28 },
  dnc_hair_dark: { color: '#3a1f17', pattern: 'noise', grain: 0.3 },
  dnc_hair_black: { color: '#251820', pattern: 'noise', grain: 0.26 },
  dnc_hair_pink: { color: '#e03f80', pattern: 'noise', grain: 0.26 },
  dnc_ear_pink:  { color: '#f28db0', grain: 0.05 },
  apt_stone:     { color: '#4b4550', pattern: 'brick', grain: 0.26, cell: 2 },           // dark stone blocks, 60 x 30 cm
  apt_stone_low: { color: '#3a3540', pattern: 'brick', grain: 0.24, cell: 2 },           // the lower courses, darker
  apt_stone_cap: { color: '#625b68', pattern: 'stone', grain: 0.12, cell: 2 },           // ledges, skirting, door linings
  apt_step:      { color: '#3b3436', pattern: 'stone', grain: 0.12, cell: 2 },           // the stair core's dark stone steps
  apt_step_nose: { color: '#8c8288', pattern: 'stone', grain: 0.08, cell: 2 },           // their pale nosing (each step reads)
  apt_step_riser: { color: '#2b2628', pattern: 'stone', grain: 0.1, cell: 2 },
  apt_door_wood: { color: '#8a5a33', pattern: 'wood', grain: 0.3, cell: 2 },             // the doors inside a flat
  apt_grow_wall: { color: '#4a2a66', pattern: 'stone', grain: 0.14, cell: 2 },           // a grow room's purple walls
  apt_grow_floor: { color: '#4d4952', pattern: 'stone', grain: 0.12, cell: 2 },          // its concrete floor
  apt_spot:      { color: '#5c5862', pattern: 'stone', grain: 0.08, cell: 2 },           // a pot's place: lighter concrete
  apt_hall_stone: { color: '#9d8c82', pattern: 'tiles', grain: 0.16, cell: 1 },          // the corridors' greige stone tiles
  apt_wall:      { color: '#ecdcbf', pattern: 'stone', grain: 0.05, cell: 4 },           // warm cream plaster
  apt_wall_sage: { color: '#cdd6b8', pattern: 'stone', grain: 0.05, cell: 4 },
  apt_wall_blue: { color: '#c9d9e2', pattern: 'stone', grain: 0.05, cell: 4 },
  apt_wall_blush: { color: '#efd2c3', pattern: 'stone', grain: 0.05, cell: 4 },
  apt_wall_hall: { color: '#c7b598', pattern: 'stone', grain: 0.06, cell: 4 },           // the corridors' warm taupe
  apt_paper:     { color: '#e6d2ad', pattern: 'damask', grain: 0.1, cell: 2 },           // a feature wall's wallpaper
  apt_dado:      { color: '#f1ebe0', pattern: 'stone', grain: 0.03, cell: 4 },           // white painted panelling
  apt_trim:      { color: '#faf7f1', grain: 0.02 },                                      // skirting, rails, cornice, casings
  apt_ceiling:   { color: '#f7f3ec', pattern: 'stone', grain: 0.02, cell: 4 },
  apt_oak:       { color: '#bf8048', pattern: 'planks', grain: 0.3, cell: 1 },           // honey oak floorboards
  apt_oak_pale:  { color: '#c98d52', pattern: 'planks', grain: 0.28, cell: 1 },
  apt_walnut:    { color: '#8e5430', pattern: 'planks', grain: 0.3, cell: 1 },
  apt_hex:       { color: '#e9e8e2', pattern: 'hex', grain: 0.22, cell: 1 },             // white hexagon tiles (bathrooms)
  apt_subway:    { color: '#f1f2ee', pattern: 'subway', grain: 0.18, cell: 2 },          // white wall tiles
  apt_subway_teal: { color: '#8fc2bd', pattern: 'subway', grain: 0.18, cell: 2 },
  apt_hall_tile: { color: '#9a938a', pattern: 'tiles', grain: 0.16, cell: 1 },           // the corridors' warm grey stone tiles
  apt_runner:    { color: '#8c2f2a', pattern: 'weave', grain: 0.16 },                    // the corridors' carpet runner
  apt_runner_edge: { color: '#d2a24c', pattern: 'fabric', grain: 0.1 },
  apt_mylar:     { color: '#d9d9e2', kind: 'metal', pattern: 'brushed', grain: 0.12 },   // a grow room's reflective walls
  apt_grow_mat:  { color: '#3a3542', pattern: 'stone', grain: 0.14, cell: 2 },           // its rubber floor
  apt_door:      { color: '#f4efe6', grain: 0.03 },                                      // white painted doors
  apt_front:     { color: '#6e4528', pattern: 'wood', grain: 0.3, cell: 2 },             // the front doors: walnut
  apt_brass:     { color: '#d6ad55', kind: 'metal', pattern: 'brushed', grain: 0.1 },
  apt_lift:      { color: '#b9bec4', kind: 'metal', pattern: 'brushed', grain: 0.14 },   // the lift's brushed steel doors
  apt_lift_frame: { color: '#3c3f45', kind: 'metal', pattern: 'brushed', grain: 0.12 },
  apt_lift_glow: { color: '#ffb347', kind: 'glow', strength: 1.3, grain: 0 },            // its floor number and arrows
  apt_cab_white: { color: '#eeebe4', grain: 0.03 },                                      // kitchen cupboards
  apt_cab_sage:  { color: '#8fa287', grain: 0.04 },
  apt_cab_navy:  { color: '#2f3d55', grain: 0.04 },
  apt_counter:   { color: '#d9d2c5', pattern: 'marble', grain: 0.16, cell: 2 },
  apt_wood_light: { color: '#c49462', pattern: 'wood', grain: 0.26, cell: 2 },           // furniture woods (no relief: cheap)
  apt_wood:      { color: '#8e5a33', pattern: 'wood', grain: 0.28, cell: 2 },
  apt_wood_dark: { color: '#4e3120', pattern: 'wood', grain: 0.3, cell: 2 },
  apt_linen:     { color: '#f3efe6', pattern: 'fabric', grain: 0.08 },                   // sheets, pillows
  apt_shade:     { color: '#ffe7b5', kind: 'glow', strength: 0.9, grain: 0 },            // a lit lamp shade
  apt_bulb:      { color: '#fff1d6', kind: 'glow', strength: 1.6, grain: 0 },
  yard_steel:    { color: '#929ca6', kind: 'metal' },            // the back yard's substation: painted sheet steel
  yard_steel_b:  { color: '#b2bbc3', kind: 'metal' },            // (its frames, where the light catches)
  yard_steel_d:  { color: '#6a737c', kind: 'metal' },            // (patches painted over)
  yard_steel_k:  { color: '#23272c', kind: 'metal' },            // (between the slats)
  gas_white:     { color: '#e6e3dc', kind: 'metal' },            // the gas stations (models/gas/): the canopy's painted steel
  gas_red:       { color: '#b3221f', kind: 'metal' },            // (its band of colour, the pumps' red)
  gas_steel:     { color: '#4c5259', kind: 'metal' },            // (columns, frames, the underside)
  gas_panel:     { color: '#f4f7ff', kind: 'glow', strength: 1.7, grain: 0 },     // the lights under the canopy
  gas_sign:      { color: '#ffffff', kind: 'glow', strength: 1.25, grain: 0 },    // the lit letters
  gas_sign_red:  { color: '#ff3b2f', kind: 'glow', strength: 1.3, grain: 0 },
  gas_digit:     { color: '#ffb02e', kind: 'glow', strength: 1.5, grain: 0 },     // the prices
  // OUTDOORS (models/plaza/, models/lot/): weathered concrete, park water, lamp glass, painted street steel
  pz_concrete:   { color: '#9b968b', pattern: 'stone', grain: 0.2, cell: 2 },
  pz_concrete_dk:{ color: '#706c64', pattern: 'stone', grain: 0.22, cell: 2 },
  pz_water:      { color: '#3f7f9c', pattern: 'noise', grain: 0.16 },
  pz_water_lt:   { color: '#8ccbe0', pattern: 'noise', grain: 0.1 },
  pz_lamp:       { color: '#ffe3a6', kind: 'glow', strength: 1.4, grain: 0 },
  pz_green:      { color: '#2e4a37', kind: 'metal', pattern: 'brushed', grain: 0.16 },
  pz_iron:       { color: '#1f2124', kind: 'metal', pattern: 'brushed', grain: 0.16 },
  gas_ice:       { color: '#5bb8ff', kind: 'glow', strength: 1.1, grain: 0 },
  apt_screen:    { color: '#5b8fd6', kind: 'glow', strength: 0.8, grain: 0 },            // a TV / monitor showing a picture
  apt_screen_b:  { color: '#9fd0ff', kind: 'glow', strength: 0.9, grain: 0 },
  apt_grow_led:  { color: '#d27bff', kind: 'glow', strength: 1.6, grain: 0 },            // grow lights
  apt_black:     { color: '#25252a', pattern: 'noise', grain: 0.06 },
  apt_book_a:    { color: '#b0412f', pattern: 'fabric', grain: 0.1 }, apt_book_b: { color: '#2f5a8a', pattern: 'fabric', grain: 0.1 },
  apt_book_c:    { color: '#3f7a4a', pattern: 'fabric', grain: 0.1 }, apt_book_d: { color: '#d8b04a', pattern: 'fabric', grain: 0.1 },
  apt_quilt_blue: { color: '#2e4596', pattern: 'quilt', grain: 0.2, cell: 2 }, apt_sofa_blue: { color: '#2e4596', pattern: 'fabric', grain: 0.2 }, apt_rug_blue: { color: '#2e4596', pattern: 'weave', grain: 0.22 }, apt_deep_blue: { color: '#1d2b66', pattern: 'fabric', grain: 0.16 },
  apt_quilt_red: { color: '#a82c2c', pattern: 'quilt', grain: 0.2, cell: 2 }, apt_sofa_red: { color: '#a82c2c', pattern: 'fabric', grain: 0.2 }, apt_rug_red: { color: '#a82c2c', pattern: 'weave', grain: 0.22 }, apt_deep_red: { color: '#6e1a1c', pattern: 'fabric', grain: 0.16 },
  apt_quilt_green: { color: '#3d6d31', pattern: 'quilt', grain: 0.2, cell: 2 }, apt_sofa_green: { color: '#3d6d31', pattern: 'fabric', grain: 0.2 }, apt_rug_green: { color: '#3d6d31', pattern: 'weave', grain: 0.22 }, apt_deep_green: { color: '#26461f', pattern: 'fabric', grain: 0.16 },
  apt_quilt_yellow: { color: '#d29a22', pattern: 'quilt', grain: 0.2, cell: 2 }, apt_sofa_yellow: { color: '#d29a22', pattern: 'fabric', grain: 0.2 }, apt_rug_yellow: { color: '#d29a22', pattern: 'weave', grain: 0.22 }, apt_deep_yellow: { color: '#9a6b12', pattern: 'fabric', grain: 0.16 },
  apt_quilt_purple: { color: '#6b3a9e', pattern: 'quilt', grain: 0.2, cell: 2 }, apt_sofa_purple: { color: '#6b3a9e', pattern: 'fabric', grain: 0.2 }, apt_rug_purple: { color: '#6b3a9e', pattern: 'weave', grain: 0.22 }, apt_deep_purple: { color: '#45246a', pattern: 'fabric', grain: 0.16 },
  apt_quilt_grey: { color: '#7c7f87', pattern: 'quilt', grain: 0.2, cell: 2 }, apt_sofa_grey: { color: '#7c7f87', pattern: 'fabric', grain: 0.2 }, apt_rug_grey: { color: '#7c7f87', pattern: 'weave', grain: 0.22 }, apt_deep_grey: { color: '#4f5259', pattern: 'fabric', grain: 0.16 },
  apt_quilt_olive: { color: '#7d7f30', pattern: 'quilt', grain: 0.2, cell: 2 }, apt_sofa_olive: { color: '#7d7f30', pattern: 'fabric', grain: 0.2 }, apt_rug_olive: { color: '#7d7f30', pattern: 'weave', grain: 0.22 }, apt_deep_olive: { color: '#53551f', pattern: 'fabric', grain: 0.16 },
  apt_quilt_cream: { color: '#e5d6b8', pattern: 'quilt', grain: 0.2, cell: 2 }, apt_sofa_cream: { color: '#e5d6b8', pattern: 'fabric', grain: 0.2 }, apt_rug_cream: { color: '#e5d6b8', pattern: 'weave', grain: 0.22 }, apt_deep_cream: { color: '#b9a684', pattern: 'fabric', grain: 0.16 },
  apt_quilt_teal: { color: '#227f7a', pattern: 'quilt', grain: 0.2, cell: 2 }, apt_sofa_teal: { color: '#227f7a', pattern: 'fabric', grain: 0.2 }, apt_rug_teal: { color: '#227f7a', pattern: 'weave', grain: 0.22 }, apt_deep_teal: { color: '#155552', pattern: 'fabric', grain: 0.16 },
  grow_purple:   { color: '#c46cff', kind: 'glow', strength: 1.4, grain: 0 },             // LED grow lights
  grow_warm:     { color: '#ffc56a', kind: 'glow', strength: 1.4, grain: 0 },
  // THE HOTEL (rooms/hotel/, props in models/hotel/): lilac-grey stone blocks, warm beige stone floor tiles, warm wood,
  // deep red rugs, royal blue bed covers, navy and gold signs
  htl_block_a:   { color: '#77697a', pattern: 'stone', grain: 0.3, cell: 1 },          // the walls' stone blocks
  htl_block_b:   { color: '#685b6c', pattern: 'stone', grain: 0.3, cell: 1 },
  htl_block_c:   { color: '#857688', pattern: 'stone', grain: 0.3, cell: 1 },
  htl_block_dark: { color: '#4b4050', pattern: 'stone', grain: 0.28, cell: 1 },         // plinths, door linings, pillars' cores
  htl_mortar:    { color: '#2d2530', pattern: 'noise', grain: 0.15 },
  htl_tile_a:    { color: '#b39787', pattern: 'stone', grain: 0.24, cell: 1 },          // warm beige stone floor tiles
  htl_tile_b:    { color: '#a68a7c', pattern: 'stone', grain: 0.24, cell: 1 },
  htl_tile_c:    { color: '#bfa393', pattern: 'stone', grain: 0.24, cell: 1 },
  htl_tile_d:    { color: '#987d70', pattern: 'stone', grain: 0.24, cell: 1 },
  htl_grout:     { color: '#5a4842', pattern: 'noise', grain: 0.15 },
  htl_ceiling:   { color: '#cdbfae', pattern: 'stone', grain: 0.12, cell: 2 },
  htl_plaster:   { color: '#c9b29c', pattern: 'stone', grain: 0.1, cell: 3 },   // the upper floors' warm beige plaster walls
  htl_wood:      { color: '#7a4a2a', pattern: 'wood', grain: 0.42, cell: 2, relief: 'grain' },   // the furniture's warm wood
  htl_wood_dark: { color: '#4a2c1c', pattern: 'wood', grain: 0.44, cell: 2, relief: 'grain' },
  htl_rug:       { color: '#8e1e26', pattern: 'carpet', grain: 0.3 },                   // the deep red rugs
  htl_rug_border: { color: '#4e1016', pattern: 'fabric', grain: 0.2 },
  htl_duvet:     { color: '#2f4fa3', pattern: 'fabric', grain: 0.2, relief: 'ribbed' },  // the royal blue bed covers
  htl_duvet_dark: { color: '#223a7a', pattern: 'fabric', grain: 0.2 },
  htl_linen:     { color: '#eeeae2', pattern: 'fabric', grain: 0.1 },                   // sheets, pillows, towels
  htl_navy:      { color: '#1d2a52', pattern: 'noise', grain: 0.15 },                    // the sign and the desk's panels
  htl_shade:     { color: '#ffd9a0', kind: 'glow', strength: 0.8, grain: 0 },            // a lit lampshade
  htl_sign:      { color: '#fff1d6', kind: 'glow', strength: 1.0, grain: 0 },            // the HOTEL sign's letters
  // THE BAR (rooms/bar/, props in models/pub/): red brick walls with grey stone pillars, dark wood, a dark brown
  // checkerboard floor, red rugs and seats, brass, candlelight and neon
  bar_brick:     { color: '#7a3226', pattern: 'brick', grain: 0.42, cell: 0.4 },        // the red brick walls
  bar_wood:      { color: '#5a3320', pattern: 'wood', grain: 0.42, cell: 2, relief: 'grain' },
  bar_wood_dark: { color: '#2e1a12', pattern: 'wood', grain: 0.44, cell: 2 },            // wainscot, beams, the rail
  bar_stone:     { color: '#8a8186', pattern: 'stone', grain: 0.24, cell: 1 },          // cornices, stair sides and treads
  bar_stone_a:   { color: '#7e767c', pattern: 'stone', grain: 0.3, cell: 1 },           // the grey stone pillars
  bar_stone_b:   { color: '#6c656b', pattern: 'stone', grain: 0.3, cell: 1 },
  bar_stone_c:   { color: '#908890', pattern: 'stone', grain: 0.3, cell: 1 },
  bar_stone_dark: { color: '#4a4448', pattern: 'stone', grain: 0.28, cell: 1 },
  bar_mortar:    { color: '#2a2426', pattern: 'noise', grain: 0.15 },
  bar_check_a:   { color: '#6b4632', pattern: 'stone', grain: 0.22, cell: 1 },          // the checkerboard floor, light
  bar_check_b:   { color: '#3a241b', pattern: 'stone', grain: 0.22, cell: 1 },          // and dark
  bar_ceiling:   { color: '#3a2a24', pattern: 'stone', grain: 0.2, cell: 2 },
  bar_rug:       { color: '#86201f', pattern: 'carpet', grain: 0.32 },
  bar_rug_border: { color: '#4a1210', pattern: 'fabric', grain: 0.2 },
  candle:        { color: '#ffc46a', kind: 'glow', strength: 1.4, grain: 0 },
  // THE LUXURY HOTEL (rooms/luxury_hotel/, props in models/luxe/): cream limestone and damask, dark walnut, red and gold
  // carpets, brass and gold, crystal, white marble, beds in jewel colours
  lux_wall:      { color: '#d6c09c', pattern: 'damask', grain: 0.1, cell: 1 },          // cream damask walls
  lux_panel:     { color: '#3a2217', pattern: 'wood', grain: 0.4, cell: 2 },            // the walls' walnut wainscot (kit: no relief)
  lux_walnut:    { color: '#45291b', pattern: 'wood', grain: 0.42, cell: 2 },            // furniture (no relief: there's a lot of it)
  lux_stone:     { color: '#e4d6bc', pattern: 'stone', grain: 0.12, cell: 1 },           // cream limestone
  lux_stone_dark: { color: '#7a6654', pattern: 'stone', grain: 0.2, cell: 1 },
  lux_marble:    { color: '#efe8dc', pattern: 'marble', grain: 0.14, cell: 1 },          // white marble (baths, tops)
  lux_marble_dark: { color: '#33282a', pattern: 'marble', grain: 0.26, cell: 1 },
  lux_ceiling:   { color: '#eadcc3', pattern: 'stone', grain: 0.08, cell: 2 },
  lux_carpet:    { color: '#7a1822', pattern: 'carpet', grain: 0.3 },                    // red and gold carpets
  lux_rug_gold:  { color: '#b88a3a', pattern: 'fabric', grain: 0.18 },
  lux_linen:     { color: '#f2ede3', pattern: 'fabric', grain: 0.08 },
  lux_bed_navy:  { color: '#26355f', pattern: 'fabric', grain: 0.2, relief: 'ribbed' },  // bed covers
  lux_bed_burgundy: { color: '#6e1828', pattern: 'fabric', grain: 0.2, relief: 'ribbed' },
  lux_bed_emerald: { color: '#1f5a43', pattern: 'fabric', grain: 0.2, relief: 'ribbed' },
  lux_bed_gold:  { color: '#b88a3c', pattern: 'fabric', grain: 0.18, relief: 'ribbed' },
  lux_bed_plum:  { color: '#4e2a55', pattern: 'fabric', grain: 0.2, relief: 'ribbed' },
  lux_bed_ivory: { color: '#e4d9c2', pattern: 'fabric', grain: 0.14, relief: 'ribbed' },
  lux_bed_grey:  { color: '#55565e', pattern: 'fabric', grain: 0.2, relief: 'ribbed' },
  lux_tile:      { color: '#3d8cc0', pattern: 'tiles', grain: 0.18, cell: 1 },             // the pool's blue tiles
  lux_fire:      { color: '#ff8a2a', kind: 'glow', strength: 1.6, grain: 0 },
  lux_crystal:   { color: '#fff3d6', kind: 'glow', strength: 1.2, grain: 0 },
  lux_book_red:  { color: '#6a1a22', pattern: 'fabric', grain: 0.12 },                  // book spines (flat: no relief)
  lux_book_navy: { color: '#22305a', pattern: 'fabric', grain: 0.12 },
  lux_book_green: { color: '#1e4d3a', pattern: 'fabric', grain: 0.12 },
  lux_book_tan:  { color: '#9a6a3a', pattern: 'fabric', grain: 0.12 },
  lux_rubber:    { color: '#1d1e22', pattern: 'noise', grain: 0.12 },                    // gym mats, machines
  dial_blue:     { color: '#26468f', kind: 'metal', pattern: 'brushed', grain: 0.08 },
  dial_black:    { color: '#141518', kind: 'metal', pattern: 'brushed', grain: 0.08 },
  ink_brick:     { color: '#5e2a24', pattern: 'brick', grain: 0.42, cell: 0.4 },        // the tattoo parlour's dark red brick walls
  ink_black:     { color: '#1c191b', pattern: 'stone', grain: 0.24, cell: 1 },          // black wainscot, trim, beams
  ink_stone_a:   { color: '#2a2629', pattern: 'stone', grain: 0.3, cell: 1 },           // the black stone pillars
  ink_stone_b:   { color: '#221f22', pattern: 'stone', grain: 0.3, cell: 1 },
  ink_stone_c:   { color: '#312c2f', pattern: 'stone', grain: 0.3, cell: 1 },
  ink_mortar:    { color: '#121012', pattern: 'noise', grain: 0.15 },
  ink_floor:     { color: '#7a3f2e', pattern: 'brick', grain: 0.36, cell: 0.6 },        // terracotta brick floor
  ink_ceiling:   { color: '#2a2224', pattern: 'stone', grain: 0.2, cell: 2 },
  ink_wood:      { color: '#3e2218', pattern: 'wood', grain: 0.42, cell: 2, relief: 'grain' },   // dark red-brown wood
  ink_rug:       { color: '#7e1f24', pattern: 'carpet', grain: 0.32 },                  // red rugs
  ink_paper:     { color: '#e8dcc0', pattern: 'noise', grain: 0.08 },                   // flash art sheets
  // CLOTHES on racks, shelves and mannequins (no relief: small folds, kept cheap)
  cloth_denim:   { color: '#3d5478', pattern: 'fabric', grain: 0.3 },
  cloth_denim_dark: { color: '#26334d', pattern: 'fabric', grain: 0.3 },
  cloth_khaki:   { color: '#a08a5e', pattern: 'fabric', grain: 0.22 },
  cloth_blush:   { color: '#d29aa6', pattern: 'fabric', grain: 0.2 },
  cloth_mustard: { color: '#c8962e', pattern: 'fabric', grain: 0.22 },
  cloth_olive:   { color: '#5e6234', pattern: 'fabric', grain: 0.24 },
  cloth_white:   { color: '#e8e4dc', pattern: 'fabric', grain: 0.12 },
  cloth_black:   { color: '#22202a', pattern: 'fabric', grain: 0.24 },
  cloth_red:     { color: '#9a2a32', pattern: 'fabric', grain: 0.24 },
  cloth_teal:    { color: '#2f6a6c', pattern: 'fabric', grain: 0.24 },
  cloth_grey:    { color: '#8a8890', pattern: 'fabric', grain: 0.2 },
  cloth_lilac:   { color: '#9a86b8', pattern: 'fabric', grain: 0.2 },
  cloth_yellow:  { color: '#e2b93b', pattern: 'fabric', grain: 0.2 },
  cloth_orange:  { color: '#d4693a', pattern: 'fabric', grain: 0.22 },
  cloth_cobalt:  { color: '#2f58b4', pattern: 'fabric', grain: 0.22 },
  cloth_pink:    { color: '#e57b9e', pattern: 'fabric', grain: 0.2 },
  cloth_green:   { color: '#4f8f5e', pattern: 'fabric', grain: 0.22 },
  cloth_sky:     { color: '#8db8e0', pattern: 'fabric', grain: 0.2 },
  mannequin:     { color: '#d8d2c8', grain: 0.05 },
  // THE BOUTIQUE LOOK (the clothes store's theme): dusty rose walls #a97492, mauve
  // grey stone #635360, deep plum #2c2028 / #392d3d, hot pink signs #d17bb0, olive ivy
  boutique_wall:   { color: '#a07088', pattern: 'damask', grain: 0.18, cell: 1 },
  boutique_panel:  { color: '#3a2c3a', pattern: 'wood', grain: 0.4, cell: 2 },
  boutique_stone:  { color: '#8c7a84', pattern: 'marble', grain: 0.22, cell: 1 },
  boutique_stone_dark: { color: '#2c2028', pattern: 'marble', grain: 0.3, cell: 1 },
  boutique_plaster: { color: '#b8a2ac', pattern: 'stone', grain: 0.18, cell: 2, relief: 'chipped' },
  boutique_wood:   { color: '#8a6450', pattern: 'wood', grain: 0.42, cell: 2, relief: 'grain' },
  boutique_carpet: { color: '#6a4a60', pattern: 'carpet_plum', grain: 0.7 },
  boutique_gold:   { color: '#e0c08a', kind: 'metal', pattern: 'brushed', grain: 0.16 },
  boutique_gold_dark: { color: '#8a6a44', kind: 'metal', pattern: 'brushed', grain: 0.2 },
  boutique_velvet: { color: '#7e496a', pattern: 'fabric', grain: 0.3, relief: 'ribbed' },
  // MODERN (the clothes store and other new buildings): painted plaster, light oak, polished concrete, black steel
  modern_wall:   { color: '#e7e2dc', pattern: 'stone', grain: 0.035, cell: 3 },        // warm white paint
  modern_grey:   { color: '#a9a7a4', pattern: 'stone', grain: 0.04, cell: 3 },        // a grey feature wall
  modern_blush:  { color: '#d8a3ad', pattern: 'stone', grain: 0.035, cell: 3 },        // the brand's pink, matte
  modern_ceiling: { color: '#f0ede8', pattern: 'stone', grain: 0.025, cell: 3 },
  oak:           { color: '#c89f72', pattern: 'wood', grain: 0.32, cell: 2 },         // light oak (fixtures, floors)
  oak_dark:      { color: '#8a6446', pattern: 'wood', grain: 0.34, cell: 2 },
  concrete:      { color: '#8f8d89', pattern: 'stone', grain: 0.12, cell: 3 },         // polished concrete
  concrete_dark: { color: '#5f5e5c', pattern: 'stone', grain: 0.22, cell: 3 },
  terrazzo:      { color: '#d6d0c6', pattern: 'noise', grain: 0.12 },                  // speckled
  vinyl:         { color: '#77797b', pattern: 'noise', grain: 0.14 },                 // back-of-house floors
  office_carpet: { color: '#4b5058', pattern: 'fabric', grain: 0.32 },
  tile_white:    { color: '#e4e4e0', pattern: 'tiles', grain: 0.22 },
  tile_grey:     { color: '#8c8e90', pattern: 'tiles', grain: 0.22 },
  steel_black:   { color: '#2b2b2f', kind: 'metal', pattern: 'brushed', grain: 0.12 },
  steel:         { color: '#a4a9ae', kind: 'metal', pattern: 'brushed', grain: 0.1 },
  laminate_white: { color: '#ecebe7', grain: 0.04 },                                  // furniture tops, cabinets
  upholstery_grey: { color: '#6f7074', pattern: 'fabric', grain: 0.26 },
  upholstery_green: { color: '#3e6b57', pattern: 'fabric', grain: 0.24 },
  upholstery_mustard: { color: '#c99234', pattern: 'fabric', grain: 0.24 },
  upholstery_blush: { color: '#c98f9b', pattern: 'fabric', grain: 0.24 },
  led:           { color: '#fff4e4', kind: 'glow', strength: 1.4, grain: 0 },        // LED panels, strips
  // the clothes store's colour: feature walls and arches, rugs, lightbox posters
  modern_terracotta: { color: '#c4643f', pattern: 'stone', grain: 0.04, cell: 3 },
  modern_peach:  { color: '#efcdb5', pattern: 'stone', grain: 0.035, cell: 3 },
  modern_sage:   { color: '#a9b9a0', pattern: 'stone', grain: 0.035, cell: 3 },
  modern_green:  { color: '#2f5f4c', pattern: 'stone', grain: 0.04, cell: 3 },
  modern_navy:   { color: '#2b3f66', pattern: 'stone', grain: 0.04, cell: 3 },
  modern_mustard: { color: '#dba23a', pattern: 'stone', grain: 0.04, cell: 3 },
  modern_coral:  { color: '#e3796a', pattern: 'stone', grain: 0.04, cell: 3 },
  rug_cream:     { color: '#e9dcc4', pattern: 'fabric', grain: 0.2 },
  rug_terracotta: { color: '#b95a3a', pattern: 'fabric', grain: 0.22 },
  rug_green:     { color: '#3d6b55', pattern: 'fabric', grain: 0.22 },
  rug_mustard:   { color: '#d39a35', pattern: 'fabric', grain: 0.22 },
  rug_navy:      { color: '#2d4068', pattern: 'fabric', grain: 0.22 },
  poster_peach:  { color: '#ffb48a', kind: 'glow', strength: 0.9, grain: 0 },
  poster_pink:   { color: '#ff8fb0', kind: 'glow', strength: 0.9, grain: 0 },
  poster_sky:    { color: '#8fd0ff', kind: 'glow', strength: 0.9, grain: 0 },
  poster_lemon:  { color: '#ffe27a', kind: 'glow', strength: 0.9, grain: 0 },
  poster_mint:   { color: '#9df0c8', kind: 'glow', strength: 0.9, grain: 0 },
  stone_night: { color: '#2f2939', pattern: 'stone', grain: 0.24, cell: 2, relief: 'chipped' },
  stone_night_dark: { color: '#1d1824', pattern: 'stone', grain: 0.22, cell: 2 },
  roof:        { color: '#26222c', pattern: 'stone', grain: 0.18, cell: 2 },
  wood_ebony:  { color: '#2a160f', pattern: 'wood', grain: 0.45, cell: 2, relief: 'grain' },
  panel_ebony: { color: '#2a160f', pattern: 'wood', grain: 0.45, cell: 2 },     // (no relief: building kit, big runs)
  stone_block: { color: '#2f2939', pattern: 'stone', grain: 0.24, cell: 2 },     // (no relief: its joints are drawn)
  felt_green:  { color: '#1d7343', pattern: 'fabric', grain: 0.18 },
  felt_dark:   { color: '#14502f', pattern: 'fabric', grain: 0.18 },
  velvet_red:  { color: '#8c1a2b', pattern: 'fabric', grain: 0.26, relief: 'wrinkle' },
  velvet_purple: { color: '#4a2066', pattern: 'fabric', grain: 0.26, relief: 'wrinkle' },
  fabric_grey: { color: '#5b5a63', pattern: 'fabric', grain: 0.24, relief: 'wrinkle' },
  rope_red:    { color: '#a3192c', pattern: 'fabric', grain: 0.2 },
  slot_red:    { color: '#9e1d2c', kind: 'metal', pattern: 'brushed', grain: 0.12 },
  slot_blue:   { color: '#20409a', kind: 'metal', pattern: 'brushed', grain: 0.12 },
  slot_purple: { color: '#51267f', kind: 'metal', pattern: 'brushed', grain: 0.12 },
  slot_green:  { color: '#1f6e3d', kind: 'metal', pattern: 'brushed', grain: 0.12 },
  slot_black:  { color: '#1c1c23', kind: 'metal', pattern: 'brushed', grain: 0.12 },
  chip_white:  { color: '#efe9dc', grain: 0.04 },
  mirror:      { color: '#8d9aa8', kind: 'metal', pattern: 'brushed', grain: 0.05 },
  porcelain:   { color: '#f1efe9', grain: 0.04 },
  // never drawn
  hidden:      { color: '#000000', kind: 'hidden', grain: 0 },
  // see-through
  beam_pink:   { color: '#ff5ec4', kind: 'beam', opacity: 0.16, strength: 1.3 },    // beams of light (see-through, glowing)
  beam_blue:   { color: '#5c9cff', kind: 'beam', opacity: 0.16, strength: 1.3 },
  beam_purple: { color: '#a45cff', kind: 'beam', opacity: 0.16, strength: 1.3 },
  beam_green:  { color: '#5cff9a', kind: 'beam', opacity: 0.14, strength: 1.2 },
  beam_white:  { color: '#fff4ea', kind: 'beam', opacity: 0.22, strength: 1.6 },
  beam_warm:   { color: '#ffd79a', kind: 'beam', opacity: 0.12, strength: 1.0 },
  glass:       { color: '#bcdde6', kind: 'glass', opacity: 0.42, pattern: 'smudge', grain: 0.35 },   // (a little cloudy, with smudges)
  water:       { color: '#4d8fe0', kind: 'glass', opacity: 0.6, grain: 0 },
  // lights
  neon_pink:   { color: '#ff4fb3', kind: 'glow', strength: 1.1, grain: 0 },
  neon_gold:   { color: '#ffa63a', kind: 'glow', strength: 1.0, grain: 0 },
  neon_blue:   { color: '#4fa8ff', kind: 'glow', strength: 1.1, grain: 0 },
  bulb:        { color: '#ffe2a6', kind: 'glow', strength: 1.6, grain: 0 },
  screen:      { color: '#7fe39a', kind: 'glow', strength: 1.2, grain: 0 },
  screen_blue: { color: '#6fa8ff', kind: 'glow', strength: 0.9, grain: 0 },
  neon_purple: { color: '#b45cff', kind: 'glow', strength: 1.3, grain: 0 },
  neon_yellow: { color: '#ffcf3a', kind: 'glow', strength: 1.1, grain: 0 },
  sign_white:  { color: '#f4ecff', kind: 'glow', strength: 1.0, grain: 0 },
  neon_red:    { color: '#ff3346', kind: 'glow', strength: 1.2, grain: 0 },
  neon_green:  { color: '#3dff86', kind: 'glow', strength: 1.1, grain: 0 },
  bulb_warm:   { color: '#ffc861', kind: 'glow', strength: 1.5, grain: 0 },
  reel:        { color: '#fff4dc', kind: 'glow', strength: 0.7, grain: 0 },
  screen_tv:   { color: '#3f9b5a', kind: 'glow', strength: 0.8, grain: 0 },
  screen_purple: { color: '#a05cff', kind: 'glow', strength: 0.9, grain: 0 },
  // stained glass (a skylight: lit from outside, so it glows softly)
  stained_red:   { color: '#c83a3c', kind: 'glow', strength: 0.55, grain: 0 },
  stained_blue:  { color: '#3f6fd0', kind: 'glow', strength: 0.55, grain: 0 },
  stained_green: { color: '#3fa860', kind: 'glow', strength: 0.5, grain: 0 },
  stained_amber: { color: '#e9a040', kind: 'glow', strength: 0.65, grain: 0 },
  stained_gold:  { color: '#ffdc80', kind: 'glow', strength: 0.85, grain: 0 },
  stained_white: { color: '#f2e4c2', kind: 'glow', strength: 0.6, grain: 0 },
};

const DEFAULT = { kind: 'matte', pattern: 'noise', grain: 0.12, cell: 1 };

// the full description of a material name or '#rrggbb'
export function material(name) {
  if (typeof name === 'string' && name[0] === '@') {                  // a paint slot
    const [slot, finish, color] = name.slice(1).split(':'), p = PALETTE[finish];
    if (!/^\w+$/.test(slot) || !p || (color && !/^#[0-9a-f]{6}$/i.test(color))) throw new Error(`Bad paint "${name}": write '@slot:finish' or '@slot:finish:#rrggbb' (finish = a palette name).`);
    if (p.kind && p.kind !== 'metal') throw new Error(`Paint "${name}": the finish must be a matte or metal colour.`);
    return { ...DEFAULT, ...p, ...(color ? { color } : {}), name, slot };
  }
  if (typeof name === 'string' && name[0] === '#') return { ...DEFAULT, name, color: name };
  const p = PALETTE[name];
  if (!p) throw new Error(`Unknown colour "${name}". Use a palette name (src/core/palette.js) or '#rrggbb'.`);
  return { ...DEFAULT, ...p, name };
}

// '#rrggbb' -> [r, g, b] in linear light (what 3D files and the renderer expect)
export function linear(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
}
