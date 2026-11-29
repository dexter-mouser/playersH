# playersH

## Git (excepción a la regla global)
En este proyecto Claude hace todo el git: ramas, commits (Conventional Commits en español) y PRs.

Modelo de ramas:
- `main`: solo versiones estables.
- `develop`: integración de versiones terminadas.
- `vN` (`v1`, `v2`…): rama de la versión en curso.
- Ramas de trabajo (`feat/…`, `fix/…`, `chore/…`): salen de `vN` y vuelven por PR a `vN`.

Flujo: trabajo → `vN` → `develop` → `main`.

Sin GitHub CLI: los PRs se abren desde el navegador.

## Nombres
- La vista del PC se llama `anfitrion` (no "TV"); la del celular, `control`.
