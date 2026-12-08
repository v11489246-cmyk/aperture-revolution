// Campaign registry: chapters in order, each with its chambers. The flat CHAMBERS list is what
// saves, chapter select and the exit lifts index into. To add a chamber, add its definition to a
// chapter file; to add a chapter, add a file and list it here.
import { THEMES } from '../themes.js';
import ch1 from './chapter1.js';
import ch2 from './chapter2.js';
import ch3 from './chapter3.js';
import ch4 from './chapter4.js';
import ch5 from './chapter5.js';

export const CHAPTERS = [ch1, ch2, ch3, ch4, ch5];

export const CHAMBERS = [];
for (const ch of CHAPTERS) {
  ch.chambers.forEach((c, i) => {
    c.chapter = ch.id;
    c.chapterTitle = ch.title;
    c.indexInChapter = i;
    c.theme = c.theme || ch.theme;
    c.areaLabel = THEMES[c.theme]?.label;
    c.intro = i === 0 ? ch.intro : null;
    CHAMBERS.push(c);
  });
}
CHAMBERS.forEach((c, i) => { c.number = i + 1; c.total = CHAMBERS.length; c.code = c.id; });

export const SECRET_IDS = CHAMBERS.flatMap(c => c.ops.filter(o => o[0] === 'secret').map(o => o[1]));
export const LOG_IDS = CHAMBERS.flatMap(c => c.ops.filter(o => o[0] === 'log').map(o => o[1]));
export const chamberIndex = (id) => CHAMBERS.findIndex(c => c.id === id);
