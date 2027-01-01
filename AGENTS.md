# AGENTS.md

Every container in this repository is built with **forge** and run under
**ezx**. There are no setup scripts and no shell entrypoints: the build is a
declarative `forge.toml` manifest, and the entrypoint is a single
`ezx bootstrap` JavaScript program. Shell is only allowed when it comes from an
upstream application (e.g. `pgpool-ii`'s own launchers); never write new shell.

## Dockerfile Pattern

Multi-stage builds with four stages: `base → toolchain → setup → runtime`.

```dockerfile
# syntax=docker/dockerfile:1.6
FROM debian:bookworm AS base         # FROM, ARGs, LABELs, ENV for paths

FROM base AS toolchain               # download + checksum-verify forge
FROM toolchain AS setup              # COPY forge.toml; RUN forge build ...
FROM setup AS runtime                # download + checksum-verify ezx; COPY entrypoint.d/
```

Stage rules:

- **`toolchain`** downloads the pinned, checksum-verified `forge` release
  binary and nothing else, so bumping `FORGE_VERSION` invalidates a curl-sized
  layer instead of the entire build.
- **`setup`** copies `forge.toml`, inherits forge from `toolchain`, and runs
  `forge build`. The RUN refreshes the apt index first (forge shells out to
  apt-get), and removes forge afterwards.
- **`runtime`** downloads the pinned, checksum-verified `ezx` release binary
  (runtime-only, so it lives here, not in the build path), then copies the
  entrypoint scripts. This makes an `EZX_VERSION` bump a curl-sized layer and
  keeps entrypoint edits from re-downloading ezx.
- Never merge the forge download back into the `setup` RUN, and never download
  ezx before the `runtime` stage.

Version pins live in `ARG`s on the Dockerfile and are passed to forge as
`--var NAME=${NAME}`; the manifest declares matching values in `[vars]` as
fallbacks. `TARGETARCH` is mapped to the artifact architecture (e.g.
`--var ARCH=${TARGETARCH}`).

The `runtime` stage also pre-creates `/opt/containers/{data,config,logs,run,backup}`
and chowns them to the application user, because the parent `/opt` is root-owned
and `ezx` stays PID 1 (each supervised node drops privileges via
`process.user`/`process.group`). A container whose binary is copied forward from
the build stage (etcd, minio) creates its user in the runtime stage instead —
accounts from the build stage do not carry over.

## forge Manifests (`forge.toml`)

One `forge.toml` per container. A component is an ordered `ops` list and
dependencies are explicit `needs` edges. Typical shape:

1. **system-deps** — `packages` (`build`/`runtime`/`remove`), locale setup.
2. **identity** — the application `user`.
3. **application / jdk** — `binary_install`, `source_install`, or `raw` for
   pinned downloads (JDK tarballs are downloaded and checksum-verified via
   `raw`, exactly like the forge/ezx binaries, because `source_install.archive`
   has no checksum field).
4. **cleanup** — strip binaries, drop docs/man and non-English locales. Forge
   removes `build` packages automatically after all components finish, so the
   cleanup component only handles the extra trimming.

Notes:

- Source builds (`source_install { type = "git", strategy = "none" }`) run their
  build in `after` hooks, e.g. minio/etcd `make build` after a Go toolchain
  install. See `minio/forge.toml` and `etcd/forge.toml`.
- `no_cache = true` is set on manifests whose source build must not be cached
  (mariadb, kafka, wordpress).
- Package `remove` lists are filtered by forge to packages that are actually
  installed, so the same list is portable across base images.

## Entrypoint: `entrypoint.d/bootstrap/`

Every container ships the same small module set. `main.js` is the only
entrypoint script; it validates, sets up directories, writes config, registers
health routes, then calls a `start<App>()` that runs `chain.run({ nodes: [...] })`.

```
entrypoint.d/bootstrap/
  main.js         # orchestrator: umask -> dirs -> config -> validate -> run
  env.js          # single source of truth for every env var (env.bool/int)
  validation.js   # fail-fast checks before side effects
  directories.js  # create + chown the /opt/containers/* tree (best-effort)
  config.js       # env -> config file (config.build / yaml.build / FileProvision)
  runtime.js      # the supervised node(s) + argument matrix
  api.js          # routes + composite health on the shared health server
```

Some containers add extra modules: kafka has `kraft.js` + `util.js`; the
database images split `database.js`/`backup.js`; wordpress has `wpconfig.js`,
`phpini.js`, `apache.js`.

`main.js` contract:

```js
const { fs, log } = require("ezx");
const { SLEEP_MODE } = require("./env");
// ...
function main() {
    fs.umask(0o027);
    setupDirectories();
    provisionConfig();          // may be generateConfig() or seedDefaultConfig()
    if (!validateEnvironment()) throw new Error("Environment validation failed");
    if (SLEEP_MODE) { startSleep(); return; }
    registerOpsRoutes();       // MUST be before chain.run
    startApp();
}
main();
```

## ezx Rules

- **ezx stays PID 1 and supervises.** Nodes are never exec'd away; ezx forwards
  signals (`forwardSignals`), reaps zombies, rotates logs and probes readiness.
- **Register `api` routes before `chain.run`.** `chain.run` blocks the script, so
  routes registered after it never exist. When `EZX_HEALTH_ADDR` is unset the
  registration throws — wrap it in try/catch and log a warning so the app still
  starts.
- **An empty `value` is still an argument.** `argOperations` entries with
  `value: ""` emit `--flag=`; apps reject it. Guard every optional flag with an
  `if`.
- **Chowning must be best-effort.** `fs.ensureDir(dir, {owner})` and
  `fs.chownRecursive` recurse, so a `:ro` config mount would abort the whole
  container. Use guarded `chmodBestEffort`/`chownBestEffort` helpers.
- **Durations are nanoseconds.** `interval: 1e9` is 1s, `timeout: 5e9` is 5s.
- **Filter consumed secrets at spawn time.** `filterEnvPattern` strips variables
  from the child environment (e.g. etcd strips `^ETCD_` so its own env
  configuration cannot conflict with the explicit flags).
- **`env.get(name, default)` applies the default when the var is empty too.**
- **Scheduling** uses `scheduler.every(...)`/`scheduler.build(...)` as a node
  property for recurring jobs (mariadb, kafka, postgresql pgBackRest).

## CI

- `.github/workflows/build-and-publish-<name>.yml` builds and pushes on tags.
  The `build-args` in each workflow must match the Dockerfile `ARG`s.
- `.github/workflows/pr-test-<name>.yml` runs the compose suites in
  `docker/<name>/tests/` for exactly one container, filtered by `paths:` so a PR
  only builds and tests what it touched.

Every container has one. Each suite is a real compose scenario
(`tests/compose/<case>.yaml`) plus a `tests/scripts/run-<case>.sh`; the workflow
runs **every** `run-*.sh` it finds, so adding a case only means adding a script.
The image is built with the Dockerfile `ARG` defaults (no `build-args` to drift).
Each script asserts the contract: the app answers on its own protocol/API, the
composite health endpoint is healthy, the app runs as its dedicated non-root
user, and `ezx` is PID 1. Shell is fine here — these run on a CI runner, not
inside the image.

Builds cache in GHCR, not the Actions cache: `type=gha` is capped at 10 GB for
the whole repository and these images do not fit, so a cold build of one
evicted several others. Each workflow owns one tag,
`ghcr.io/supanadit/containers:buildcache-<name>` (release builds use
`buildcache-release-<name>[-<version>]`), written with `mode=max,ignore-error=true`
so a failed export never fails the build. That needs `packages: write` plus a
`docker/login-action` step in every workflow that builds.

---

## Self-Hosted Source Catalog (`packages/`)

This repository is transitioning from Debian `apt` builds to a **100% source-built,
zero-`apt`, zero-raw-shell catalog** powered by **forge 1.5.0+** and **ezx 0.10.0+**.

### Core Philosophy

1. **Own the supply chain from source.** Do not rely on distro package managers
   (`apt`, `dnf`, `apk`) for tools or libraries (`curl`, `git`, `python`, `perl`,
   `cmake`, `meson`, `ninja`, `bison`, `flex`, `m4`, `pkgconf`, `gettext`,
   `autoconf`, `automake`, `libtool`, `ca-certificates`, `tzdata`, etc.). Only
   the minimal bootstrap image (`adam`) touches `debian:bookworm` for
   `gcc`, `g++`, `make`, and `libc6-dev` (and long-term even `adam` will move to
   self-hosted `FROM scratch`).
2. **Eliminate shell scripts completely.** New manifests under `packages/` must
   have **zero `raw` ops** and pass declarative forge validation. Shell is only
   allowed when shipped by an upstream application.
3. **Every package is a reusable `FROM scratch` OCI image** split into:
   - `runtime` (versioned `.so.*`, binaries, `/var/lib/forge/installed/<name>.json`)
   - `dev` (headers, `.a`, `.la`, `.pc`, unversioned `.so` symlinks, recipe receipt)
4. **Transparency and provenance.** Every packed artifact carries a
   receipt-backed CycloneDX 1.5 SBOM (`forge sbom`) with `abi`, `arch`, `libc`,
   `min_glibc`, `min_glibcxx`, `min_cxxabi`, `provides`, `needed`, and SHA-256
   digests.
5. **Multi-ABI by design.** Every ABI profile is immutable and namespaced —
   never overwrite an older glibc ABI with a newer one.

### Image & Tag Naming Scheme

Every base and package image is namespaced by `<abi>` (matching `^[a-z0-9]+$`):

| Kind | Git Tag | GHCR Image |
| --- | --- | --- |
| Minimal bootstrap (`gcc`/`g++`/`make`/`libc6-dev` + `forge` + `cacert.pem`) | `base-<abi>-adam-r<rev>` | `ghcr.io/<owner>/containers/base/<abi>/adam:r<rev>` |
| Minimal `FROM scratch` runtime (`glibc` + `libstdc++` + CA + tz + locale) | `base-<abi>-runtime-r<rev>` | `ghcr.io/<owner>/containers/base/<abi>/runtime:r<rev>` |
| Supervised runtime (`runtime` + `ezx`) | `base-<abi>-ezx-<ver>-r<rev>` | `ghcr.io/<owner>/containers/base/<abi>/ezx:<ver>-r<rev>` |
| Self-hosted build image (`adam` + 26 self-built `pkg/*` tools/libs) | `base-<abi>-forge-<ver>-r<rev>` | `ghcr.io/<owner>/containers/base/<abi>/forge:<ver>-r<rev>` |
| Package (runtime + `-dev`) | `pkg-<abi>-<name>-<ver>-r<rev>` | `ghcr.io/<owner>/containers/pkg/<abi>/<name>:<ver>-r<rev>` & `:<ver>-dev-r<rev>` |

`packages/base/abis.toml` is the source of truth for per-ABI metadata (`libc`,
`libc_version`, `max_glibcxx`, `max_cxxabi`, `compiler`, `compat_abis`,
`platforms`, `system_sonames`). `base/<abi>/{adam,runtime}` stamps this profile
at `/var/lib/forge/abi.json`.

### Multi-ABI, `glibc`, `musl`, and `static` Rules

- **One process = one `libc`.** Never mix two `glibc` versions or `musl` + `glibc`
  in the same process rootfs.
- **`static` binaries** (Go `CGO_ENABLED=0`, Rust-musl, Zig `-static`) have no
  `PT_INTERP` / libc dependency and run safely on `glibc`, `musl`, or `scratch`
  whenever `arch` matches.
- **Backward compatibility (same libc family only):** an older-`glibc` package
  may run on a newer-`glibc` runtime only when `compat = "compatible"` and the
  older ABI is listed in `compat_abis`. A newer-`glibc` library on an older
  runtime is **always rejected**.
- **Incompatible services** (e.g. modern Apache `glibc 2.36` + legacy PHP
  `glibc 2.28`) must be split into **separate containers** talking over a
  protocol (e.g. `mod_proxy_fcgi` + `php-fpm` over TCP `:9000` or Unix socket
  sharing the app volume) — never combined via `mod_php`.
- **`forge verify`** (`forge 1.5.0+`) enforces `libc`, `ABI`, `arch`,
  `min_glibc`, `min_glibcxx`, `min_cxxabi`, `version_conflict`, and
  `missing_soname` checks on any rootfs (including multi-stage `COPY --from=`
  builds).

### Packaging Conventions & Known Gotchas

- **Zero `apt` outside `packages/base/Dockerfile.adam`.**
- **Pure-CLI packages** with no headers/libs must append `&& mkdir -p /pkg/dev`
  after `forge pack` so the CI `[runtime, dev]` matrix always succeeds.
- **Hardlinked multi-call binaries** (like Git's `libexec/git-core/*`) get
  flattened into full copies by tar/pack unless instructed to use symlinks
  (e.g. `INSTALL_SYMLINKS=YesPlease` shrank `pkg-git` from `660 MB` to `26.2 MB`).
- **Archive formats:** `forge` extracts `.tar.gz`, `.tgz`, `.tar`, and `.zip`
  (not `.tar.xz`). Prefer upstream GitHub/GitLab `.tar.gz` URLs.
- **Git `2.98.0+`** enables Rust (`cargo`) by default; pass `NO_RUST=1` to build
  pure C.
- **Python packages via `pip`:** pass `./<dir>` (not bare `<dir>`) so `pip`
  treats it as a local path instead of a PyPI package name.
- **Push git tags ONE per `git push`!** GitHub Actions suppresses
  `on: push: tags:` triggers when more than 3 tags are pushed in a single command.
- **Do NOT touch or commit `docker/`** unless the user explicitly asks — keep
  base/package releases isolated from in-progress `docker/` migrations.
- **Never run `podman run` or `docker run`.** Test containers via real
  `compose.yaml` scenarios in `container-examples`, or inspect images with
  `podman create` + `podman cp`/`podman export` + `podman rm`.
- **Keep multi-arch (`linux/amd64,linux/arm64`) enabled** for `v1` (controlled
  per ABI in `packages/base/abis.toml`).
- **Release repos (`forge`, `ezx`)** use bare version tags (no `v` prefix),
  release title `Version X.Y.Z`, and the required emoji-section changelog format
  (plain end-user language, 8–12 word bullets, compare link).
- **BuildKit cache scope in `build-and-publish-pkg.yml`** must always include
  `${ABI}` (`scope=pkg-${ABI}-${NAME}-${VERSION}`) to avoid cross-ABI cache
  poisoning.
