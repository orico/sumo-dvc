# Changelog

## 0.1.0

- First release.
- Colours DVC-tracked files and folders yellow with a `DV` badge, from every `.dvc` file and `dvc.lock` in the workspace, honouring `.dvcignore`.
- Colours Git LFS files teal with an `LF` badge, and the folders that hold them, using git's own `.gitattributes` rules.
- Updates on its own when `.dvc`, `dvc.lock`, `.dvcignore` or `.gitattributes` files change, and after commits and checkouts.
- Settings to turn DVC, LFS or badges off; colours can be changed per theme.
