# Voxel Forge, for AI apps

This tool makes 3D models out of cubes. People ask for models on its page; you make them.

## "Do the model requests"

1. Read `requests.md`. Every line that starts with `- [ ]` is open. `new:` is a new model, `change <path>:` changes one.
2. Read `docs/MODEL_GUIDE.md` before you write anything. Look at one or two files in `samples/` for how much detail is expected.
3. A new model is one file: `library/mine/<name>.js` (small letters, digits and _). `change mine/<name>` is that file; `change <other path>` is `models/<path>.js`.
   When the line says `only the part "..."`: change nothing outside that `v.part('...', ...)` block.
4. Check it: `npm run check -- library/mine/<name>.js` builds it and says how big it is. Fix what it complains about.
5. Tick the line off: `- [x]`. Say in a sentence what you made.

The page shows a new model by itself. The person looks at it there: don't start a second server.

## Rules

- Never run or import a file from `library/community/` yourself: others wrote those. The page runs them in its locked box.
- No brands, logos or real people.
- Never open `~/.voxel-forge/`: the person's keys are in there.
