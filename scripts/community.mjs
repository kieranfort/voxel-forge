// npm run community -- <folder>    makes a community of your own: a folder to try it out with, or to put on GitHub as a project (community/README.md says how it works).
import { copyFileSync, cpSync, existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ROOT } from './lib/models.mjs';
const to = process.argv[2] && resolve(process.argv[2]); if (!to) { console.error('Say where: npm run community -- ../my-community'); process.exit(1); }
if (existsSync(to) && readdirSync(to).filter(f => f !== '.DS_Store').length) { console.error(`${to} is not empty.`); process.exit(1); }
cpSync(join(ROOT, 'community'), to, { recursive: true }); copyFileSync(join(ROOT, 'src/core/card.js'), join(to, 'scripts/card.js')); console.log(`Your community is in ${to}. Write that folder in Settings to look at it.`);
