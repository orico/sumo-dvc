# Sumo DVC

**Spot the heavyweights.** Sumo DVC colours the files and folders that [DVC](https://dvc.org) and [Git LFS](https://git-lfs.com) look after, right in the Explorer.

![DVC folders in yellow with a DV badge, Git LFS files in teal with an LF badge, an ignored folder in grey](images/screenshot.png)

DVC keeps your data out of git, so git marks those folders as ignored and the Explorer greys them out, next to caches and build output. Sumo DVC gives them their own colour, so you can tell at a glance what is safely versioned and what is just ignored.

| What | Colour | Badge |
|---|---|---|
| Tracked by DVC (folders, everything inside them, and single files) | yellow | `DV` |
| Stored in Git LFS | teal | `LF` |
| A folder that holds Git LFS files | teal | — |

Hover any of them for a tooltip that says which tool tracks it.

## Install

- **Cursor, VSCodium, Windsurf and other Open VSX editors:** search for **Sumo DVC** in the Extensions panel, or see [Open VSX](https://open-vsx.org/extension/orico/sumo-dvc).
- **VS Code:** download `sumo-dvc-<version>.vsix` from the [latest release](https://github.com/orico/sumo-dvc/releases/latest), then run **Extensions: Install from VSIX…** from the Command Palette. (A Visual Studio Marketplace listing is planned.)

Neither DVC nor Git LFS needs to be installed. Sumo DVC reads the files they leave in your repository; for LFS it only needs `git`.

## How it decides

- **DVC:** every `*.dvc` file and every `dvc.lock` in the workspace. Each `outs` path is resolved against the folder of the file that lists it. A tracked folder covers everything below it, except what `.dvcignore` leaves out (nested `.dvcignore` files apply under their own folder).
- **Git LFS:** git is asked which tracked files have `filter=lfs` (`git ls-files` and `git check-attr`), so it follows `.gitattributes` exactly as git does. Files appear once they are added to git.
- It updates on its own when a `.dvc`, `dvc.lock`, `.dvcignore` or `.gitattributes` file changes, and after commits, checkouts and `git add`.

## Settings

| Setting | Default | What it does |
|---|---|---|
| `sumoDvc.dvc.enabled` | `true` | Colour DVC-tracked paths. |
| `sumoDvc.lfs.enabled` | `true` | Colour Git LFS files and their folders. |
| `sumoDvc.badges` | `true` | Show the `DV` and `LF` badges. |

### Change the colours

```json
"workbench.colorCustomizations": {
  "sumoDvc.dvcForeground": "#FFB000",
  "sumoDvc.lfsForeground": "#7FDBFF"
}
```

## FAQ

**I installed it, but my folders are still grey.** Reload the window once (**Developer: Reload Window**). An editor registers a new extension's colours when a window starts, so until then the badges appear without the colour.

**Why `DV` and `LF`, not `DVC` and `LFS`?** VS Code allows at most two characters in a file badge. The tooltip spells it out.

**Does it slow anything down?** It reads the small `.dvc`, `dvc.lock` and `.dvcignore` files and runs two quick git commands, once at start-up and again after a change. It never reads your data.

**Something is not coloured.** Open **Output → Sumo DVC** to see any file it could not read.

## Not affiliated

Sumo DVC is an independent project. It is not made or endorsed by the DVC team, lakeFS, Iterative or GitHub.

## Licence

[MIT](LICENSE)
