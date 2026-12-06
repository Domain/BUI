# Platform logos

The marks in the landing page's "Available on" and "Dev tools" rows (`src/components/landing/AvailableOn.astro`).

| File | Source |
| --- | --- |
| `windows.svg`, `apple.svg`, `webassembly.svg` | [devicon](https://github.com/devicons/devicon) v2.16.0 (MIT): `windows11-original`, `apple-original`, `wasm-original` |
| `terminal.svg` | Drawn for this site: a generic prompt (`>_`) for the `bui` command |
| `linux.svg`, `android.svg`, `vscode.svg`, `zed.svg` | [svgl](https://github.com/pheralb/svgl) (MIT): `linux`, `android-icon`, `vscode`, `zed-logo` |

Edits: `width`/`height` removed (the component sizes them), ids prefixed with the file name so they
can't clash when several are inlined in one page, and `fill="currentColor"` on the single-colour
Apple and Zed marks so they follow the theme.

The logos are trademarks of their owners and are shown only to say where BUI runs.
