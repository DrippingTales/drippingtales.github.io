# Dripping Tales website

Here is the source of Dripping Tales website.

## Development

This project pins its development toolchain with [mise](https://mise.jdx.dev/).

```sh
mise install
mise exec -- bun install --frozen-lockfile
```

Run project commands through mise to use the pinned Bun version:

```sh
mise exec -- bun run dev
mise exec -- bun run check
mise exec -- bun run build
```

Mise also provides the project checks as tasks:

```sh
mise run lint
mise run check
mise run build
```

Format the code with `mise exec -- bun fmt` (configured by `.prettierrc`; editors can use the Prettier extension with the same config).

The local pre-commit hook runs `mise run pre-commit`, which runs the lint,
check and build tasks. Install or refresh it after cloning with:

```sh
mise generate git-pre-commit --write --task=pre-commit
```

## License

The content of this website is under the copyright of Dripping Tales Records.
