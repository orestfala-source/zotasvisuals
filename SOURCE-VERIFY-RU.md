# Проверка исходников и сборки

Репозиторий содержит полный исходный код мода и лаунчера. Обфускации, упакованного
или зашифрованного кода нет. Все `.java` и `.js` файлы — обычный читаемый исходник.

## Структура

```
mod/        Fabric-мод (Java 21)
launcher/   Лаунчер (Electron / Node.js)
.github/    GitHub Actions: сборка мода и лаунчера
NOTICE.md   сторонние бинарные файлы
```

## Сборка мода

```bash
cd mod
./gradlew build          # Windows: gradlew.bat build
```

Требования: JDK 21 (Temurin), Gradle wrapper уже в репозитории (9.5.1).

Сборка воспроизводимая: `preserveFileTimestamps = false`,
`reproducibleFileOrder = true`. Чистая сборка этого коммита даёт файл,
побайтово совпадающий с релизным:

```
SHA-256  744607EBDCC65F1FA8047B5230BFC20C0725990BE59183A3841A041EA9F03E64
размер   35 745 371 байт
```

Проверка:

```powershell
Get-FileHash .\mod\build\libs\zontasvisuals-1.2.jar -Algorithm SHA256
```

Комментарии удалены из Java/JavaScript; в шейдерах комментарии оставлены, потому что
эти байты входят в релизный JAR. На скомпилированный байткод это не влияет.

## GitHub Actions

- `build-mod.yml` — собирает мод на каждый push, прикладывает JAR и печатает SHA-256.
- `build-launcher.yml` — собирает установщик лаунчера по кнопке (Windows runner).

## Ключи и конфигурация

`launcher/src/config.js` содержит URL проекта Supabase и **publishable**-ключ.
Такой ключ публичен по назначению, доступ ограничен RLS-политиками на сервере.
Приватных ключей, service-role ключей и паролей в репозитории нет.

## Сторонние файлы

`discord-rpc.dll` (Discord Game SDK) и `zv-browser.exe` (WebView2-хелпер) — готовые
бинарники, их исходников в проекте нет. Полный список — в `NOTICE.md`.

## Лицензия

CC0-1.0 (`LICENSE`).
