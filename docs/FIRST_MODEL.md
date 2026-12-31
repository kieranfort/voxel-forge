# Make your first model

You need Voxel Forge running (`npm run dev`) and any text editor.

## 1. A box

Make a file `library/mine/stool.js` with this in it:

```js
/* voxel-forge
{ "name": "Stool", "category": "home", "tags": ["seat"] }
*/
export default {
  name: 'Stool',
  detail: 'high',
  freeStanding: true,
  build(v) {
    v.box(0, 42, 0, 36, 5, 36, 'wood');
  },
};
```

Save it. "Stool" shows up on the first page under "Made by you". `v.box(x, y, z, width, height, depth, colour)` is in centimetres, so this is a seat 36 wide that floats 42 above the ground.

## 2. Legs

Put this under the first `v.box`, and save:

```js
    for (const x of [3, 28]) for (const z of [3, 28]) v.box(x, 0, z, 5, 42, 5, 'wood_dark');
```

The page builds it again by itself.

## 3. Something nicer

Round the seat off, and put a cushion on it:

```js
    v.rbox(0, 42, 0, 36, 5, 36, 'wood', 2);
    v.rbox(3, 47, 3, 30, 5, 30, '#c0453b', 2);
```

A colour is a name from the list in the guide, or any `#rrggbb`.

## 4. Use it

Open the stool and press "Save as .glb". Any 3D program or game engine opens that file. "Share" puts it in the community.

## Next

- [How to write a cube model](MODEL_GUIDE.md): every shape, colour and trick
- `samples/`: six whole models, from a campfire to a lighthouse
- `models/`: the big examples, made of many files
