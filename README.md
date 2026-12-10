# Zontas Visuals

Source code of the Zontas Visuals Minecraft mod (Fabric, 1.21.11) and the Zontas launcher.

This repository is published for transparency and server-operator review. It contains no
obfuscation, no packed/encrypted code and no hidden binaries beyond the third-party files
listed in `NOTICE.md`.

## Layout

```
mod/        Fabric mod (Java 21, Gradle)
launcher/   Electron launcher (Node.js)
.github/    CI workflows that build both projects
```

## Requirements

- JDK 21 (Temurin recommended)
- Node.js 20+ and npm
- Windows only for packaging the launcher installer; the mod builds on any OS

## Build the mod

```bash
cd mod
./gradlew build          # Windows: gradlew.bat build
```

Output: `mod/build/libs/zontasvisuals-1.2.jar`.

Archives are built reproducibly (`preserveFileTimestamps = false`,
`reproducibleFileOrder = true`), so two clean builds of the same commit produce the
same JAR. Use the Gradle wrapper and JDK 21 to match CI.

## Build the launcher

```bash
cd launcher
npm ci
npm start                # run in development
npx electron-builder --win --publish never
```

Output: `launcher/dist/ZontasLauncher.exe`.

## Reproducible builds in CI

- `.github/workflows/build-mod.yml` builds the mod on every push and uploads the JAR.
- `.github/workflows/build-launcher.yml` builds the Windows launcher on demand.

The artifacts attached to a release are produced by these workflows from the tagged
commit.

### Release hash

A clean build of the `mod` directory with JDK 21 and the bundled Gradle 9.5.1 wrapper
produces a JAR that is byte-identical to the distributed `zontasvisuals-runtime.jar`:

```
SHA-256  744607EBDCC65F1FA8047B5230BFC20C0725990BE59183A3841A041EA9F03E64
size     35 745 371 bytes
```

Comments are removed from Java and JavaScript sources; shader files keep their
comments because those bytes are part of the distributed JAR. Neither affects
compiled Java bytecode, so the source tree still builds the exact released file.

## Configuration and keys

- `launcher/src/config.js` contains the Supabase project URL and a **publishable** API key.
  This key is designed to be public; access is restricted by Row Level Security policies
  on the server. It is not a service-role key.
- No private keys, service-role keys, signing keys or user credentials are stored in this
  repository.
- Game launch tokens are HMAC-signed locally by the launcher and verified by the mod; the
  check is a compatibility guard, not a security boundary for third parties.

## Third-party binaries

See `NOTICE.md`. The repository includes the Discord RPC SDK DLLs and a prebuilt
`zv-browser.exe` (WebView2 helper). Their sources are not part of this project.

## License

CC0-1.0. See `LICENSE`.
