// Every live preview, by "<page>/<name>". Each page's previews live in their own file.
import type { Demo } from "./dom";
import { demos as examples } from "./examples";
import { demos as javascript } from "./javascript";
import { demos as python } from "./python";
import { demos as lua } from "./lua";
import { demos as rust } from "./rust";

const groups: Record<string, Record<string, Demo>> = { examples, javascript, python, lua, rust };

export const demos: Record<string, Demo> = Object.fromEntries(
  Object.entries(groups).flatMap(([page, set]) => Object.entries(set).map(([name, d]) => [`${page}/${name}`, d])),
);
export type { Demo, Libs } from "./dom";
