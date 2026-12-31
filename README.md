<div align="center">

# Voxel Forge

**Make detailed 3D models out of cubes, change them in every way, and take them into your game.**

[![Tests](https://github.com/kieranfort/voxel-forge/actions/workflows/test.yml/badge.svg)](https://github.com/kieranfort/voxel-forge/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-f6c453)](LICENSE)
[![Node.js 20 or newer](https://img.shields.io/badge/node-20%2B-6aa84f)](https://nodejs.org)
[![Status: beta](https://img.shields.io/badge/status-beta-f08a5d)](CHANGELOG.md)

[Start it](#start-it) &nbsp; [What it does](#what-it-does) &nbsp; [Your AI](#your-ai-or-none) &nbsp; [Use it in a game](#use-it-in-a-game) &nbsp; [Community](#the-community) &nbsp; [Help out](CONTRIBUTING.md)

</div>

![The first page: a box to describe a model, and seven example models](docs/pictures/home.webp)

Voxel Forge runs on your own computer. Describe a thing and the AI you already use writes it as a short, readable file; Voxel Forge builds the model from it. Or write that file yourself. Then change its colours, wear, size and detail, and save it as a `.glb`, which most game engines and 3D programs read.

## Start it

You need [Node.js](https://nodejs.org) 20.19 or newer (the version its page offers you is right).

1. Press the green **Code** button above, then **Download ZIP**, and unpack it.
2. Open a terminal in that folder and run these two, one after the other:

```bash
npm install
```

```bash
npm run dev
```

3. Open http://127.0.0.1:5180/

There are 13 finished models to play with straight away, no AI needed.

## What it does

![One van in five forms: as it was made, teal and longer, in the snow, abandoned, and a simple copy for far away](docs/pictures/forms.webp)

One model, many forms. Each form is worked out from the finished model on your computer, and the original never changes.

| Page | What you do there |
|---|---|
| **Detail** | Three simpler copies for far away, with their real cubes, triangles and file sizes. See them side by side, try the distances, fix single cubes by hand |
| **Damage** | From light scratches to abandoned: how much, where, and which parts |
| **Looks** | Other colours, wood, stone or metal, snow, moss, dirt, rust, lights on or off |
| **Size** | Wider, taller or longer without stretching windows and wheels. Rows, stacks and a family of six |
| **For games** | Fewer triangles and draw calls, collision boxes, places to fasten things, and one `.zip` for your engine |

(Whole rooms only have the model page.)

![The detail page: a restaurant with four levels of detail](docs/pictures/detail.webp)

And while you work:

- **History.** The last 40 versions of every model you make are kept. See then and now side by side, and put one back.
- **Change one part.** In a model with named parts, pick one, and only that part of the file is replaced.
- **Your style.** Pick a model you like, and new ones are asked to follow its colours and shapes.

## Your AI, or none

Voxel Forge has no AI of its own and no server. You bring the one you already use:

| Way | What you need | How it works |
|---|---|---|
| **My AI app** | An app that works with files, such as Claude Code, Codex, Cursor or Gemini CLI | Your wish goes on a list. Open the app in this folder and say "do the model requests" |
| **My API key** | A key from Anthropic, OpenAI, Google or OpenRouter, or an AI on your own computer | It is made right on the page. The company charges your account |
| **Copy and paste** | Any AI chat | Copy a text into the chat, paste its answer back |

A key is kept in a file in your home folder, outside this project.

Prefer to do it yourself? [Make your first model](docs/FIRST_MODEL.md) is a short lesson, and [How to write a cube model](docs/MODEL_GUIDE.md) has every tool. This is a whole model:

```js
export default {
  name: 'Lamp', detail: 'high', freeStanding: true,
  build(v) {
    v.box(10, 0, 10, 20, 3, 20, '#3a3d46');          // x, y, z, width, height, depth, in centimetres
    v.box(18, 3, 18, 4, 40, 4, '#8a8f9c');
    v.sphere(20, 50, 20, 10, 'bulb');                // 'bulb' glows
  },
};
```

## Use it in a game

![The page for games: triangles and draw calls before and after](docs/pictures/games.webp)

**Save .glb** gives you one file. **For games** gives you a `.zip` made for Three.js, Godot, Unity, Unreal or another engine, with the simpler copies, collision boxes and a short text on how to put it in. Or write your game's folder in Settings and press **Send to game**.

Models are in metres, stand on the ground and face +z.

> **Beta:** the files are checked by tests, but the `.zip`s have not been tried in every engine yet. If yours does something odd, [tell us](https://github.com/kieranfort/voxel-forge/issues/new/choose).

## The community

![The community page with six shared models](docs/pictures/community.webp)

The Community page shows models people shared in [voxel-forge-community](https://github.com/kieranfort/voxel-forge-community). Looking and downloading needs no account; sharing needs a free GitHub account.

A model is a small program, so one that somebody else or an AI wrote runs in a locked box: it is kept away from your files, the internet and the page, and it is stopped when it takes too long.

Want one of your own? `npm run community -- ../my-community` makes it, ready to put on GitHub.

## What is where

| Folder | What is in it |
|---|---|
| `models/` | the example models |
| `samples/` | whole models in one file each, good to learn from |
| `library/` | what you make and download (yours, left out of git) |
| `src/core/` | turns cubes into a mesh |
| `src/viewer/` | the page |
| `docs/` | the guides |

`npm run export` writes every example as a `.glb` into `out/`. `npm test` checks the tool.

## Help out

Ideas, bugs and models are welcome: [CONTRIBUTING.md](CONTRIBUTING.md) says how. Found a security problem? See [SECURITY.md](SECURITY.md).

## License

The tool and its examples have the [MIT license](LICENSE). Models in the community have [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/): use them anywhere and name who made them.
