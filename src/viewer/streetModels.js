// THE STREET'S TREES AND LAMPS (models/street/*.js). They are written in another way than the other models (many in one file, one function each, src/core/cubes.js),
// so here each becomes a model of its own: near and far copy. models/street/_show.js, if there is one, says which of them this collection shows.
import { cubesGlb } from '../core/cubesGlb.js';
const files = import.meta.glob('/models/street/*.js', { eager: true, import: 'default' });
const NAMES = { lantern: 'Old lantern', slimlamp: 'Slim lamp', hydrant: 'Fire hydrant', dumpster: 'City dumpster', parkbench: 'Street bench', flowers: 'Flower box', neon: 'Neon sign',
  palm: 'Palm', vpalm: 'Yellow-green palm', autumn: 'Autumn tree', green: 'Green tree', vcypress: 'Cypress', cherry: 'Cherry tree', plane: 'Plane tree', locust: 'Honey locust', ginkgo: 'Ginkgo', jacaranda: 'Jacaranda', fanpalm: 'Fan palm', treepit: 'Tree pit' };
const only = files['/models/street/_show.js'];
const nameOf = (key) => { const [, kind, n] = key.match(/^(.*?)(?:_(\d+))?$/); return (NAMES[kind] || kind.replace(/_/g, ' ')) + (n && !only ? ` ${n}` : ''); };
export const streetModels = Object.entries(files).filter(([p]) => !p.endsWith('/_show.js')).flatMap(([p, all]) => Object.entries(all || {}).filter(([k, make]) => typeof make === 'function' && (!only || only.includes(k))).map(([key, make]) => ({
  path: `street/${key}`, street: true, file: p,
  def: { name: nameOf(key), build: make, variants: [{ id: '', label: 'Near' }, { id: 'far', label: 'Far' }] },
})));
export const buildStreet = (def, variant) => cubesGlb(def.build(variant.id === 'far'), def.name);
