# Third-party components

This repository contains the following third-party binaries. They are not covered by
the project license and are included only because the build needs them at runtime.

| File | Origin | License |
| --- | --- | --- |
| `mod/src/main/resources/win32-x86/discord-rpc.dll` | Discord Game SDK (RPC) | Discord SDK license |
| `mod/src/main/resources/win32-x86-64/discord-rpc.dll` | Discord Game SDK (RPC) | Discord SDK license |
| `mod/src/main/resources/assets/zontasvisuals/bin/zv-browser.exe` | Prebuilt WebView2 helper (Rust) | distributed with the project |
| `mod/src/main/resources/META-INF/zk.dat` | Binary data file used by the client | distributed with the project |

All Java/Kotlin/JavaScript sources in this repository are provided as-is and are
sufficient to compile the mod and the launcher.

Minecraft, Fabric, GeckoLib, MixinExtras, NightConfig, JNA and other libraries are
resolved from their public Maven repositories during the build and are not vendored
here.
