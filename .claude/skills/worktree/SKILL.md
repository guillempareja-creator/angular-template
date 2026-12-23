---
name: worktree
description: >
  Use when the user wants to develop in a separate Git worktree, integrate it back into its
  original branch or clean it up. Also use when the user asks in Spanish to crear un worktree,
  trabajar en paralelo, hacerlo en un work tree aparte, partir de la rama actual, traer los cambios
  del worktree or borrar el worktree. Covers dynamic branch detection, isolated npm dependencies,
  verification, merge, push and safe cleanup.
user-invocable: true
---

# Skill: Trabajar en paralelo desde la rama actual

## 1. Cuándo usar esta skill

Para aislar una tarea sin cambiar de rama en la carpeta de origen. Si solo se pide crear el
worktree, entrega la ruta y la rama; no integres ni publiques hasta que se solicite. Sigue el
[flujo del proyecto](../../../docs/ai/workflow.md) en la nueva carpeta.

## 2. Capturar el origen y crear el worktree

Ejecuta desde donde se recibió la petición, **aunque ya sea otro worktree**. Adapta `$type` y
`$topic` a la tarea (tema en kebab-case). Conserva los valores y rutas entre llamadas de PowerShell;
no vuelvas a calcular la base desde la carpeta nueva. Si un comando falla, para antes del siguiente.

```powershell
$root = git rev-parse --show-toplevel
if ($LASTEXITCODE -ne 0) { throw 'Not in a Git worktree' }
$root = (Get-Item -LiteralPath $root).FullName
$base = git -C $root branch --show-current
if (!$base) { throw 'Detached HEAD: select a base branch first' }
$start = git -C $root rev-parse --verify "refs/heads/$base^{commit}"
if ($LASTEXITCODE -ne 0) { throw 'Missing base commit' }

$type = 'feat'
$topic = 'profile-filter'
$branch = "$type/$topic"
$wt = Join-Path (Split-Path $root -Parent) "$(Split-Path $root -Leaf)-$topic"
if (Test-Path -LiteralPath $wt) { throw 'Worktree path already exists' }
git -C $root worktree add -b $branch $wt $start
if ($LASTEXITCODE -ne 0) { throw 'Could not create worktree' }
```

Solo se heredan los commits, no los cambios pendientes. Si la tarea necesita esos cambios, consulta
antes de continuar. Ante una colisión, elige otro tema; nunca uses `-B`, `--force` ni una carpeta
de otra tarea.

## 3. Desarrollar y verificar

- Edita exclusivamente dentro de `$wt`. Ejecuta `Set-Location -LiteralPath $wt` al inicio de cada
  sesión y activa la versión de Node de `.nvmrc` (`fnm use`).
- En el worktree nuevo, ejecuta `npm ci` para instalar las dependencias y preparar Husky. No enlaces
  `node_modules` al original: compartirías las cachés y el sello de verificación entre tareas.
- Para probar la app en paralelo usa `npm start -- --port 4210` con un puerto libre. No solapes
  dos verificaciones completas: Playwright usa el puerto 4300.
- Sigue [verify](../verify/SKILL.md): `npm run check` o `npm run check:static` si solo cambió
  Markdown. Revisa `git status --short`, añade solo las rutas de la tarea con `git add --`,
  revisa `git diff --cached` y crea el commit convencional según [AGENTS.md](../../../AGENTS.md).

## 4. Integrar y publicar

Vuelve a `$root`. Si la rama activa cambió, hay cambios locales, falta el upstream o no está claro
qué publicar, para y consulta. No hagas `stash`, `reset` ni descartes trabajo ajeno. Si aparece
`index.lock`, espera y reintenta sin borrarlo.

```powershell
Set-Location -LiteralPath $root
if ((git branch --show-current) -cne $base) { throw 'Base branch changed' }
if (git status --porcelain) { throw 'Base worktree is not clean' }
$remote = git config --get "branch.$base.remote"
$target = git config --get "branch.$base.merge"
if (!$remote -or !$target) { throw 'Missing upstream' }
git pull --ff-only
if ($LASTEXITCODE -ne 0) { throw 'Cannot fast-forward base' }
git merge-base --is-ancestor $start HEAD
if ($LASTEXITCODE -ne 0) { throw 'Base history changed' }
git merge --no-ff --no-commit "refs/heads/$branch"
if ($LASTEXITCODE -ne 0) { throw 'Resolve merge before continuing' }
```

En caso de conflicto conserva el trabajo de ambos lados y consulta si hay dudas. Revisa el
resultado y **vuelve a verificar en la base** antes de cerrar el merge. Si Git indica que ya estaba
integrado, no crees otro commit. Examina `git log --oneline '@{u}..HEAD'` antes de publicar:
no subas commits ajenos sin autorización.

```powershell
git commit -m "Merge branch '$branch' into $base"
if ($LASTEXITCODE -ne 0) { throw 'Merge commit failed' }
git push $remote "refs/heads/${base}:$target"
if ($LASTEXITCODE -ne 0) { throw 'Push failed; keep the worktree' }
```

## 5. Limpiar solo tras publicar o si se autorizó el cierre local

Detén los servidores que arrancaste en `$wt`. Desde `$root`, comprueba que es el worktree creado
para esta tarea y que no contiene archivos locales que se deban conservar. Mantén la rama local.

```powershell
if ((git -C $wt branch --show-current) -cne $branch) { throw 'Unexpected worktree' }
if (git -C $wt status --porcelain) { throw 'Worktree is not clean' }
git -C $root merge-base --is-ancestor "refs/heads/$branch" "refs/heads/$base"
if ($LASTEXITCODE -ne 0) { throw 'Branch not integrated' }
git -C $root worktree remove $wt
if ($LASTEXITCODE -ne 0 -or (Test-Path -LiteralPath $wt)) { throw 'Cleanup failed' }
git -C $root worktree list
```

## Checklist

- [ ] Rama de origen, commit de partida, rama nueva y ruta identificados.
- [ ] [Verificación](../verify/SKILL.md) en verde antes de cada commit, sin saltarse hooks.
- [ ] Informar de commits, merge, push y limpieza; si se interrumpe, indicar el paso y la ruta conservada.
