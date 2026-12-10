
(function () {
  const root = document.getElementById('tools-root');
  if (!root || !window.zontas) return;


  const T = {
    uk: {
      sys: 'Стан комп’ютера', sysRam: 'Оперативна пам’ять', sysCpu: 'Процесори', ramRec: 'Рекомендовано для цього профілю з {n} модами: {mb} МБ',
      apply: 'Застосувати', java: 'Java', javaNeed: 'Потрібна Java {v}', javaHave: 'Знайдено: {list}', javaNone: 'Java {v} не знайдена — встанови JDK {v} або вибери вручну',
      pick: 'Вибрати', opt: 'Оптимізація запуску', jvm: 'Аргументи JVM', jvmHint: 'Готові набори параметрів запуску',
      jvmDefault: 'Стандартні', jvmAikar: 'Aikar — менше фризів', jvmLow: 'Низька затримка GC', jvmCustom: 'Свої аргументи',
      jvmCustomPh: '-XX:+UseG1GC -XX:MaxGCPauseMillis=50', jvmDesc: {
        default: 'Нічого зайвого — як у звичайному лаунчері.',
        aikar: 'Класичний набір Aikar: рідші й коротші фризи під час збору сміття. Рекомендовано.',
        lowlatency: 'Максимально короткі паузи GC — краще для слабких ПК, трохи більше CPU.',
        custom: 'Власні аргументи через пробіл.'
      },
      priority: 'Високий пріоритет гри', priorityHint: 'Windows дає процесу Minecraft більше часу CPU',
      safe: 'Безпечний запуск', safeHint: 'Тимчасово вимикає шейдери й ресурспаки для діагностики',
      autoBackup: 'Автобекап світів перед запуском', autoBackupHint: 'Копія кожного світу в папку backups',
      mods: 'Перевірка модів', check: 'Перевірити', checking: 'Перевіряю…', modsOk: 'Конфліктів не знайдено',
      dup: 'Дублікат мода', missing: 'Не вистачає бібліотеки', mismatch: 'Не та версія гри', conflict: 'Конфлікт між модами',
      clean: 'Очищення файлів', scan: 'Сканувати', cleaning: 'Очищаю…', doClean: 'Очистити вибране',
      logs: 'Логи', crashes: 'Звіти про краші', temp: 'Часткові завантаження', disabled: 'Вимкнені моди', dups: 'Дублікати модів',
      nothing: 'Нема що очищати', freed: 'Звільнено {mb} МБ ({n} файлів)', confirmClean: 'Видалити вибрані файли?',
      worlds: 'Світи й бекапи', refresh: 'Оновити', backupAll: 'Бекап усіх', noWorlds: 'Світів ще немає', backup: 'Бекап',
      backups: 'Бекапи', noBackups: 'Бекапів ще немає', restore: 'Відновити', restoring: 'Відновлюю…',
      pack: 'Експорт / імпорт збірки', export: 'Експортувати ZIP', import: 'Імпортувати ZIP',
      packHint: 'Архів містить моди, конфіги, options.txt і шейдерпаки. Імпорт розпаковує їх у поточний профіль.',
      exported: 'Експортовано {n} файлів', imported: 'Імпортовано {n} файлів', options: 'Синхронізація options.txt',
      optionsHint: 'Перенести керування, чутливість і графіку між профілями', from: 'З профілю', to: 'У профіль',
      keys: 'Керування', mouse: 'Миша', video: 'Графіка', sound: 'Звук', copy: 'Перенести', copied: 'Перенесено {n} налаштувань',
      noOptions: 'У профілі немає options.txt', shots: 'Скріншоти', noShots: 'Скріншотів ще немає', copyImg: 'Копіювати',
      copiedImg: 'Скріншот у буфері обміну', del: 'Видалити', crash: 'Аналіз крашу', analyze: 'Аналізувати',
      noCrash: 'Звітів про краші немає', crashIn: 'Звіт', deps: 'Не вистачає', nether: 'Калькулятор Незеру',
      netherHint: '1 блок у Незері = 8 блоків у Верхньому світі', over: 'Верхній світ', netherW: 'Незер', x: 'X', z: 'Z',
      time: 'Час у грі', total: 'Усього', empty: 'Порожньо', rp: 'Конвертер ресурспаків',
      rpHint: 'Оновлює pack.mcmeta старого паку під вибрану версію гри', convert: 'Оновити', converted: 'pack.mcmeta оновлено (format {n})',
      noPacks: 'Ресурспаків у профілі немає', reason: {
        oom: 'Не вистачило оперативної пам’яті — збільш RAM у налаштуваннях.',
        java_ver: 'Неправильна версія Java — для цієї версії гри потрібна інша.',
        missing_dep: 'Бракує обов’язкової бібліотеки (мод-залежність).',
        duplicate: 'Один мод встановлено двічі — прибери стару версію.',
        mod_conflict: 'Моди несумісні між собою.',
        gpu: 'Проблема з відеодрайвером або OpenGL — онови драйвери відеокарти.',
        on_exit: 'Гра впала вже під час закриття (після збереження) — нічого не втрачено.',
        mod_crash: 'Помилка всередині мода — спробуй безпечний запуск.',
        port_busy: 'Порт уже зайнятий іншою програмою.',
        unknown: 'Точну причину не визначено — відкрий повний звіт нижче.'
      }
    },
    ru: {
      sys: 'Состояние компьютера', sysRam: 'Оперативная память', sysCpu: 'Процессоры',
      ramRec: 'Рекомендовано для этого профиля с {n} модами: {mb} МБ', apply: 'Применить', java: 'Java',
      javaNeed: 'Требуется Java {v}', javaHave: 'Найдено: {list}', javaNone: 'Java {v} не найдена — установи JDK {v} или выбери вручную',
      pick: 'Выбрать', opt: 'Оптимизация запуска', jvm: 'Аргументы JVM', jvmHint: 'Готовые наборы параметров запуска',
      jvmDefault: 'Стандартные', jvmAikar: 'Aikar — меньше фризов', jvmLow: 'Низкая задержка GC', jvmCustom: 'Свои аргументы',
      jvmCustomPh: '-XX:+UseG1GC -XX:MaxGCPauseMillis=50', jvmDesc: {
        default: 'Ничего лишнего — как в обычном лаунчере.', aikar: 'Классический набор Aikar: реже и короче фризы. Рекомендуется.',
        lowlatency: 'Короткие паузы GC — лучше для слабых ПК.', custom: 'Свои аргументы через пробел.'
      },
      priority: 'Высокий приоритет игры', priorityHint: 'Windows даёт Minecraft больше времени CPU',
      safe: 'Безопасный запуск', safeHint: 'Временно отключает шейдеры и ресурспаки',
      autoBackup: 'Автобэкап миров перед запуском', autoBackupHint: 'Копия каждого мира в папку backups',
      mods: 'Проверка модов', check: 'Проверить', checking: 'Проверяю…', modsOk: 'Конфликтов не найдено',
      dup: 'Дубликат мода', missing: 'Не хватает библиотеки', mismatch: 'Не та версия игры', conflict: 'Конфликт модов',
      clean: 'Очистка файлов', scan: 'Сканировать', cleaning: 'Очищаю…', doClean: 'Очистить выбранное',
      logs: 'Логи', crashes: 'Отчёты о крашах', temp: 'Частичные загрузки', disabled: 'Отключённые моды', dups: 'Дубликаты модов',
      nothing: 'Нечего очищать', freed: 'Освобождено {mb} МБ ({n} файлов)', confirmClean: 'Удалить выбранные файлы?',
      worlds: 'Миры и бэкапы', refresh: 'Обновить', backupAll: 'Бэкап всех', noWorlds: 'Миров пока нет', backup: 'Бэкап',
      backups: 'Бэкапы', noBackups: 'Бэкапов пока нет', restore: 'Восстановить', restoring: 'Восстанавливаю…',
      pack: 'Экспорт / импорт сборки', export: 'Экспортировать ZIP', import: 'Импортировать ZIP',
      packHint: 'Архив содержит моды, конфиги, options.txt и шейдерпаки.',
      exported: 'Экспортировано {n} файлов', imported: 'Импортировано {n} файлов', options: 'Синхронизация options.txt',
      optionsHint: 'Перенести управление, чувствительность и графику между профилями', from: 'Из профиля', to: 'В профиль',
      keys: 'Управление', mouse: 'Мышь', video: 'Графика', sound: 'Звук', copy: 'Перенести', copied: 'Перенесено {n} настроек',
      noOptions: 'В профиле нет options.txt', shots: 'Скриншоты', noShots: 'Скриншотов пока нет', copyImg: 'Копировать',
      copiedImg: 'Скриншот в буфере обмена', del: 'Удалить', crash: 'Анализ краша', analyze: 'Анализировать',
      noCrash: 'Отчётов о крашах нет', crashIn: 'Отчёт', deps: 'Не хватает', nether: 'Калькулятор Нижнего мира',
      netherHint: '1 блок в Нижнем мире = 8 блоков в Верхнем', over: 'Верхний мир', netherW: 'Нижний мир', x: 'X', z: 'Z',
      time: 'Время в игре', total: 'Всего', empty: 'Пусто', rp: 'Конвертер ресурспаков',
      rpHint: 'Обновляет pack.mcmeta старого пака под выбранную версию игры', convert: 'Обновить', converted: 'pack.mcmeta обновлён (format {n})',
      noPacks: 'Ресурспаков в профиле нет', reason: {
        oom: 'Не хватило оперативной памяти — увеличь RAM в настройках.',
        java_ver: 'Неправильная версия Java для этой версии игры.',
        missing_dep: 'Не хватает обязательной библиотеки (зависимости мода).',
        duplicate: 'Один мод установлен дважды — убери старую версию.',
        mod_conflict: 'Моды несовместимы между собой.',
        gpu: 'Проблема с видеодрайвером или OpenGL — обнови драйверы.',
        on_exit: 'Игра упала уже при закрытии (после сохранения) — ничего не потеряно.',
        mod_crash: 'Ошибка внутри мода — попробуй безопасный запуск.',
        port_busy: 'Порт занят другой программой.', unknown: 'Точную причину не определено — открой полный отчёт.'
      }
    },
    en: {
      sys: 'System', sysRam: 'Memory', sysCpu: 'CPU cores',
      ramRec: 'Recommended for this profile with {n} mods: {mb} MB', apply: 'Apply', java: 'Java',
      javaNeed: 'Java {v} required', javaHave: 'Found: {list}', javaNone: 'Java {v} not found — install JDK {v} or pick manually',
      pick: 'Pick', opt: 'Launch optimization', jvm: 'JVM arguments', jvmHint: 'Ready-made launch presets',
      jvmDefault: 'Default', jvmAikar: 'Aikar — fewer stutters', jvmLow: 'Low GC latency', jvmCustom: 'Custom',
      jvmCustomPh: '-XX:+UseG1GC -XX:MaxGCPauseMillis=50', jvmDesc: {
        default: 'Nothing extra — like a vanilla launcher.', aikar: 'Classic Aikar flags: shorter, rarer GC pauses. Recommended.',
        lowlatency: 'Shortest GC pauses — good for weak PCs.', custom: 'Custom arguments, space separated.'
      },
      priority: 'High game priority', priorityHint: 'Windows gives Minecraft more CPU time',
      safe: 'Safe mode launch', safeHint: 'Temporarily disables shaders and resource packs',
      autoBackup: 'Auto-backup worlds before launch', autoBackupHint: 'Copies every world into the backups folder',
      mods: 'Mod check', check: 'Check', checking: 'Checking…', modsOk: 'No conflicts found',
      dup: 'Duplicate mod', missing: 'Missing library', mismatch: 'Wrong game version', conflict: 'Mod conflict',
      clean: 'File cleanup', scan: 'Scan', cleaning: 'Cleaning…', doClean: 'Clean selected',
      logs: 'Logs', crashes: 'Crash reports', temp: 'Partial downloads', disabled: 'Disabled mods', dups: 'Duplicate mods',
      nothing: 'Nothing to clean', freed: 'Freed {mb} MB ({n} files)', confirmClean: 'Delete selected files?',
      worlds: 'Worlds & backups', refresh: 'Refresh', backupAll: 'Backup all', noWorlds: 'No worlds yet', backup: 'Backup',
      backups: 'Backups', noBackups: 'No backups yet', restore: 'Restore', restoring: 'Restoring…',
      pack: 'Pack export / import', export: 'Export ZIP', import: 'Import ZIP',
      packHint: 'Archive contains mods, configs, options.txt and shader packs.',
      exported: 'Exported {n} files', imported: 'Imported {n} files', options: 'options.txt sync',
      optionsHint: 'Move keybinds, sensitivity and graphics between profiles', from: 'From profile', to: 'To profile',
      keys: 'Keybinds', mouse: 'Mouse', video: 'Graphics', sound: 'Sound', copy: 'Copy', copied: 'Copied {n} settings',
      noOptions: 'No options.txt in that profile', shots: 'Screenshots', noShots: 'No screenshots yet', copyImg: 'Copy',
      copiedImg: 'Screenshot copied', del: 'Delete', crash: 'Crash analyzer', analyze: 'Analyze',
      noCrash: 'No crash reports', crashIn: 'Report', deps: 'Missing', nether: 'Nether calculator',
      netherHint: '1 block in the Nether = 8 blocks in the Overworld', over: 'Overworld', netherW: 'Nether', x: 'X', z: 'Z',
      time: 'Playtime', total: 'Total', empty: 'Empty', rp: 'Resource pack converter',
      rpHint: 'Updates old pack.mcmeta to the selected game version', convert: 'Update', converted: 'pack.mcmeta updated (format {n})',
      noPacks: 'No resource packs in this profile', reason: {
        oom: 'Out of memory — increase RAM in settings.', java_ver: 'Wrong Java version for this game version.',
        missing_dep: 'A required library (mod dependency) is missing.', duplicate: 'The same mod is installed twice — remove the old one.',
        mod_conflict: 'Mods are incompatible with each other.', gpu: 'GPU driver / OpenGL issue — update your video drivers.', on_exit: 'The game crashed while closing (after saving) — nothing was lost.',
        mod_crash: 'Crash inside a mod — try safe mode launch.', port_busy: 'Port is already in use.', unknown: 'Unknown cause — open the full report below.'
      }
    },
    pl: {
      sys: 'Komputer', sysRam: 'Pamięć RAM', sysCpu: 'Rdzenie CPU',
      ramRec: 'Zalecane dla tego profilu z {n} modami: {mb} MB', apply: 'Zastosuj', java: 'Java',
      javaNeed: 'Wymagana Java {v}', javaHave: 'Znaleziono: {list}', javaNone: 'Nie znaleziono Javy {v} — zainstaluj JDK {v} lub wskaż ręcznie',
      pick: 'Wybierz', opt: 'Optymalizacja uruchamiania', jvm: 'Argumenty JVM', jvmHint: 'Gotowe zestawy parametrów',
      jvmDefault: 'Domyślne', jvmAikar: 'Aikar — mniej zacięć', jvmLow: 'Niska latencja GC', jvmCustom: 'Własne',
      jvmCustomPh: '-XX:+UseG1GC -XX:MaxGCPauseMillis=50', jvmDesc: {
        default: 'Bez dodatków — jak w zwykłym launcherze.', aikar: 'Klasyczne flagi Aikara: krótsze i rzadsze pauzy GC.',
        lowlatency: 'Najkrótsze pauzy GC — dobre dla słabych PC.', custom: 'Własne argumenty, oddzielone spacją.'
      },
      priority: 'Wysoki priorytet gry', priorityHint: 'Windows daje Minecraftowi więcej czasu CPU',
      safe: 'Tryb bezpieczny', safeHint: 'Tymczasowo wyłącza shadery i paczki zasobów',
      autoBackup: 'Auto-backup światów przed startem', autoBackupHint: 'Kopia każdego świata do folderu backups',
      mods: 'Sprawdzanie modów', check: 'Sprawdź', checking: 'Sprawdzam…', modsOk: 'Brak konfliktów',
      dup: 'Duplikat moda', missing: 'Brak biblioteki', mismatch: 'Zła wersja gry', conflict: 'Konflikt modów',
      clean: 'Czyszczenie plików', scan: 'Skanuj', cleaning: 'Czyszczę…', doClean: 'Wyczyść wybrane',
      logs: 'Logi', crashes: 'Raporty awarii', temp: 'Częściowe pobrania', disabled: 'Wyłączone mody', dups: 'Duplikaty modów',
      nothing: 'Nic do czyszczenia', freed: 'Zwolniono {mb} MB ({n} plików)', confirmClean: 'Usunąć wybrane pliki?',
      worlds: 'Światy i backupy', refresh: 'Odśwież', backupAll: 'Backup wszystkich', noWorlds: 'Brak światów', backup: 'Backup',
      backups: 'Backupy', noBackups: 'Brak backupów', restore: 'Przywróć', restoring: 'Przywracam…',
      pack: 'Eksport / import paczki', export: 'Eksportuj ZIP', import: 'Importuj ZIP',
      packHint: 'Archiwum zawiera mody, konfigi, options.txt i shadery.',
      exported: 'Wyeksportowano {n} plików', imported: 'Zaimportowano {n} plików', options: 'Synchronizacja options.txt',
      optionsHint: 'Przenieś sterowanie, czułość i grafikę między profilami', from: 'Z profilu', to: 'Do profilu',
      keys: 'Sterowanie', mouse: 'Mysz', video: 'Grafika', sound: 'Dźwięk', copy: 'Przenieś', copied: 'Przeniesiono {n} ustawień',
      noOptions: 'Brak options.txt w profilu', shots: 'Zrzuty ekranu', noShots: 'Brak zrzutów', copyImg: 'Kopiuj',
      copiedImg: 'Zrzut w schowku', del: 'Usuń', crash: 'Analiza awarii', analyze: 'Analizuj',
      noCrash: 'Brak raportów awarii', crashIn: 'Raport', deps: 'Brakuje', nether: 'Kalkulator Netheru',
      netherHint: '1 blok w Netherze = 8 bloków w Overworldzie', over: 'Overworld', netherW: 'Nether', x: 'X', z: 'Z',
      time: 'Czas gry', total: 'Razem', empty: 'Pusto', rp: 'Konwerter paczek zasobów',
      rpHint: 'Aktualizuje pack.mcmeta do wybranej wersji gry', convert: 'Aktualizuj', converted: 'pack.mcmeta zaktualizowany (format {n})',
      noPacks: 'Brak paczek zasobów', reason: {
        oom: 'Zabrakło pamięci RAM — zwiększ RAM w ustawieniach.', java_ver: 'Zła wersja Javy dla tej wersji gry.',
        missing_dep: 'Brak wymaganej biblioteki (zależności moda).', duplicate: 'Ten sam mod jest zainstalowany dwa razy.',
        mod_conflict: 'Mody są niezgodne.', gpu: 'Problem ze sterownikiem GPU / OpenGL.', on_exit: 'Gra padła dopiero przy zamykaniu (po zapisie) — nic nie stracono.', mod_crash: 'Błąd w modzie — spróbuj trybu bezpiecznego.',
        port_busy: 'Port jest zajęty.', unknown: 'Nieznana przyczyna — otwórz pełny raport.'
      }
    }
  };

  const tr = (k) => {
    const dict = T[state.lang] || T.uk;
    return (dict && dict[k] != null) ? dict[k] : (T.uk[k] != null ? T.uk[k] : k);
  };
  const fmt = (s, p) => String(s).replace(/\{(\w+)\}/g, (m, k) => (p && p[k] != null ? p[k] : m));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mb = (b) => (b / 1048576).toFixed(b > 10485760 ? 0 : 1);
  const profName = (id) => {
    const p = PROFILES.find((x) => x.id === id);
    return p ? `${p.modded ? 'Zontas' : 'Fabric'} ${p.mc}` : id;
  };

  let settings = {};


  const row = (title, hint, right) =>
    `<div class="set-row"><div><div class="set-title">${title}</div>${hint ? `<div class="hint">${hint}</div>` : ''}</div><div class="inline">${right}</div></div>`;
  const group = (label, html) => `<div class="group-label">${label}</div><div class="group glass">${html}</div>`;
  const sw = (id, on) => `<input id="${id}" type="checkbox" class="switch" ${on ? 'checked' : ''}>`;
  const btn = (id, text, cls = 'btn-ghost btn sm') => `<button id="${id}" class="${cls}">${text}</button>`;

  root.innerHTML = [
    group(tr('sys'), `
      ${row(tr('sysRam'), `<span id="it-sys-ram">…</span>`, btn('it-ram-apply', tr('apply')))}
      ${row(tr('sysCpu'), '<span id="it-sys-cpu">…</span>', '')}
      ${row(tr('java'), '<span id="it-java">…</span>', btn('it-java-pick', tr('pick')))}`),
    group(tr('opt'), `
      ${row(tr('jvm'), `<span id="it-jvm-desc" class="hint">${esc(tr('jvmHint'))}</span>`,
        `<select id="it-jvm" class="input small">
           <option value="default">${tr('jvmDefault')}</option>
           <option value="aikar">${tr('jvmAikar')}</option>
           <option value="lowlatency">${tr('jvmLow')}</option>
           <option value="custom">${tr('jvmCustom')}</option>
         </select>`)}
      <div class="set-row hidden" id="it-jvm-custom-row">
        <input id="it-jvm-custom" class="input mono small" placeholder="${esc(tr('jvmCustomPh'))}" spellcheck="false">
      </div>
      ${row(state.lang === 'ru' ? 'Ядра процессора' : 'Ядра процесора', `<span id="it-cores-desc" class="hint"></span>`,
        `<select id="it-cores" class="input small">
           <option value="auto">${state.lang === 'ru' ? 'Авто' : 'Авто'}</option>
           <option value="2">2</option>
           <option value="3">3</option>
           <option value="4">4</option>
           <option value="off">${state.lang === 'ru' ? 'Выкл' : 'Вимк.'}</option>
         </select>`)}
      ${row(tr('priority'), tr('priorityHint'), sw('it-priority', true))}
      ${row(tr('safe'), tr('safeHint'), sw('it-safe', false))}
      ${row(tr('autoBackup'), tr('autoBackupHint'), sw('it-autobackup', false))}`),
    group(tr('mods'), `
      <div class="set-row"><div class="hint" id="it-modsum"></div>${btn('it-check-mods', tr('check'))}</div>
      <div class="tool-out" id="it-conflicts"></div>`),
    group(tr('clean'), `
      <div class="set-row"><div class="hint" id="it-cleansum"></div>${btn('it-scan', tr('scan'))}</div>
      <div class="tool-out" id="it-clean"></div>
      <div class="set-row hidden" id="it-clean-act"><span></span>${btn('it-clean-run', tr('doClean'), 'btn-accent btn sm')}</div>`),
    group(tr('worlds'), `
      <div class="set-row"><span></span><div class="inline">${btn('it-worlds-refresh', tr('refresh'))}${btn('it-backup-all', tr('backupAll'))}</div></div>
      <div class="tool-out" id="it-worlds"></div>
      <div class="side-title mt">${tr('backups')}</div>
      <div class="tool-out" id="it-backups"></div>`),
    group(tr('pack'), `
      <div class="set-row"><div class="hint">${esc(tr('packHint'))}</div>
        <div class="inline">${btn('it-export', tr('export'))}${btn('it-import', tr('import'))}</div></div>`),
    group(tr('options'), `
      <div class="set-row"><div><div class="set-title">${tr('optionsHint')}</div></div>
        <div class="inline">${btn('it-opt-copy', tr('copy'), 'btn-accent btn sm')}</div></div>
      <div class="set-row">
        <div class="inline opt-src">
          <label class="hint">${tr('from')} <select id="it-opt-from" class="input small"></select></label>
          <label class="hint">${tr('to')} <select id="it-opt-to" class="input small"></select></label>
        </div>
      </div>
      <div class="set-row">
        <div class="inline opt-flags">
          <label class="chk"><input type="checkbox" id="it-g-keys" checked> ${tr('keys')}</label>
          <label class="chk"><input type="checkbox" id="it-g-mouse" checked> ${tr('mouse')}</label>
          <label class="chk"><input type="checkbox" id="it-g-video" checked> ${tr('video')}</label>
          <label class="chk"><input type="checkbox" id="it-g-sound"> ${tr('sound')}</label>
        </div>
      </div>`),
    group(tr('shots'), `<div id="it-shots" class="shot-grid"></div>`),
    group(tr('crash'), `
      <div class="set-row"><div class="hint" id="it-crashsum"></div>${btn('it-crash', tr('analyze'))}</div>
      <div class="tool-out" id="it-crash-out"></div>`),
    group(tr('nether'), `
      <div class="hint mb6">${esc(tr('netherHint'))}</div>
      <div class="nether-grid">
        <label>${tr('over')} ${tr('x')}<input id="it-ow-x" class="input small" type="number" value="0"></label>
        <label>${tr('over')} ${tr('z')}<input id="it-ow-z" class="input small" type="number" value="0"></label>
        <div class="hint nether-out" id="it-nether-out"></div>
        <label>${tr('netherW')} ${tr('x')}<input id="it-nw-x" class="input small" type="number" value="0"></label>
        <label>${tr('netherW')} ${tr('z')}<input id="it-nw-z" class="input small" type="number" value="0"></label>
        <div class="hint nether-out" id="it-over-out"></div>
      </div>`),
    group(tr('time'), `<div class="tool-out" id="it-time"></div>`),
    group(tr('rp'), `
      <div class="set-row"><div class="hint">${esc(tr('rpHint'))}</div>
        <div class="inline"><select id="it-rp" class="input small"></select><select id="it-rp-v" class="input small"></select>${btn('it-rp-go', tr('convert'))}</div></div>`)
  ].join('');


  const setBusy = (el, text) => {
    if (!el) return null;
    const prev = el.textContent;
    el.textContent = text;
    el.disabled = true;
    return () => { el.textContent = prev; el.disabled = false; };
  };
  const ok = () => { toast(tr('done')); };


  async function loadSystem() {
    const r = await z.tools.sysinfo(state.profile_id);
    const ram = $('#it-sys-ram');
    if (ram && r) ram.textContent = `${r.totalMB} MB · ${tr('sysRam')} · ${r.freeMB} MB free — ${fmt(tr('ramRec'), { n: r.modCount, mb: r.suggestedMB })}`;
    const cpu = $('#it-sys-cpu');
    if (cpu && r) cpu.textContent = `${r.cpus}`;
    state._sys = r;
    loadJava();
  }
  async function loadJava() {
    const j = await z.tools.java(state.profile_id);
    const el = $('#it-java');
    if (!el || !j) return;
    const list = (j.found || []).map((x) => `${x.version}`).join(', ');
    el.textContent = j.found.length
      ? `${fmt(tr('javaNeed'), { v: j.required })} · ${fmt(tr('javaHave'), { list: list.slice(0, 80) })}`
      : fmt(tr('javaNone'), { v: j.required });
    el.classList.toggle('msg', !j.ok);
  }

  $('#it-ram-apply').onclick = async () => {
    const n = state._sys && state._sys.suggestedMB;
    if (!n) return;
    await z.settings.set({ ram: n });
    const range = $('#ram-range');
    if (range) { range.value = n; }
    const label = $('#ram-value');
    if (label) label.textContent = n;
    const meta = $('#meta-ram');
    if (meta) meta.textContent = String(n / 1024);
    state.ram = n;
    toast(`${n} MB`);
  };
  $('#it-java-pick').onclick = async () => {
    const p = await z.settings.pickJava();
    if (!p) return;
    await z.settings.set({ javaPath: p });
    const input = $('#java-path');
    if (input) input.value = p;
    loadJava();
  };


  function applySettings(s) {
    settings = s;
    $('#it-jvm').value = s.jvmPreset || 'default';
    $('#it-jvm-custom').value = s.jvmCustom || '';
    $('#it-jvm-custom-row').classList.toggle('hidden', s.jvmPreset !== 'custom');
    $('#it-priority').checked = s.processPriority !== false;
    $('#it-cores').value = s.multiCore === false ? 'off' : (s.cpuWorkers ? String(s.cpuWorkers) : 'auto');
    coresDesc(s);
    $('#it-safe').checked = !!s.safeMode;
    $('#it-autobackup').checked = !!s.autoBackup;
    const desc = T[state.lang] && T[state.lang].jvmDesc && T[state.lang].jvmDesc[s.jvmPreset || 'default'];
    $('#it-jvm-desc').textContent = desc || tr('jvmHint');
  }
  $('#it-jvm').onchange = async (e) => {
    const v = e.target.value;
    $('#it-jvm-custom-row').classList.toggle('hidden', v !== 'custom');
    const desc = (T[state.lang] || T.uk).jvmDesc[v];
    $('#it-jvm-desc').textContent = desc || '';
    await z.settings.set({ jvmPreset: v });
  };
  $('#it-jvm-custom').onchange = (e) => z.settings.set({ jvmCustom: e.target.value.trim() });
  $('#it-priority').onchange = (e) => z.settings.set({ processPriority: e.target.checked });

  function coresDesc(s) {
    const ru = state.lang === 'ru';
    const v = $('#it-cores').value;
    const n = s && s.cpuLogical ? s.cpuLogical : 0;
    const auto = Math.max(2, Math.min(4, Math.floor(n / 2) || 2));
    $('#it-cores-desc').textContent = v === 'off'
      ? (ru ? 'Как в обычном Minecraft — фоновые задачи сами решают, сколько ядер брать.' : 'Як у звичайному Minecraft — фонові задачі самі вирішують, скільки ядер брати.')
      : (ru ? `Чанки, загрузка мира и сборщик мусора идут на ${v === 'auto' ? auto : v} ядрах${n ? ` (у тебя ${n} потоков)` : ''}. Рендер кадра всегда один поток — так устроен Minecraft.`
            : `Чанки, завантаження світу і збирач сміття йдуть на ${v === 'auto' ? auto : v} ядрах${n ? ` (у тебе ${n} потоків)` : ''}. Рендер кадру завжди один потік — так влаштований Minecraft.`);
  }
  $('#it-cores').onchange = async (e) => {
    const v = e.target.value;
    if (v === 'off') await z.settings.set({ multiCore: false });
    else await z.settings.set({ multiCore: true, cpuWorkers: v === 'auto' ? 0 : Number(v) });
    coresDesc(settings);
  };
  $('#it-safe').onchange = (e) => z.settings.set({ safeMode: e.target.checked });
  $('#it-autobackup').onchange = (e) => z.settings.set({ autoBackup: e.target.checked });


  $('#it-check-mods').onclick = async (e) => {
    const done = setBusy(e.target, tr('checking'));
    const r = await z.tools.conflicts(state.profile_id);
    done();
    const list = $('#it-conflicts');
    const sum = $('#it-modsum');
    if (!r || !r.mods) { list.innerHTML = ''; if (sum) sum.textContent = ''; return; }
    if (sum) sum.textContent = `${r.mods.length} · ${state.profile_id}`;
    if (!r.issues.length) {
      list.innerHTML = `<div class="ok-line">✓ ${tr('modsOk')}</div>`;
      return;
    }
    list.innerHTML = r.issues.map((i) => {
      if (i.type === 'duplicate') return `<div class="issue bad"><b>${tr('dup')}</b> — ${esc(i.mod)}<div class="hint">${i.files.map(esc).join('<br>')}</div></div>`;
      if (i.type === 'missing_dep') return `<div class="issue bad"><b>${tr('missing')}</b> — «${esc(i.mod)}» → <code>${esc(i.dep)}</code></div>`;
      if (i.type === 'mc_mismatch') return `<div class="issue warn"><b>${tr('mismatch')}</b> — ${esc(i.mod)}: ${esc(i.need)} ≠ ${esc(i.have)}</div>`;
      return `<div class="issue warn"><b>${tr('conflict')}</b> — ${esc(i.mod)} ✕ ${esc(i.with)}</div>`;
    }).join('');
  };


  let cleanScan = null;
  const CLEAN_KEYS = ['logs', 'crashes', 'temp', 'disabled', 'duplicates'];
  $('#it-scan').onclick = async (e) => {
    const done = setBusy(e.target, '…');
    cleanScan = await z.tools.scan(state.profile_id);
    done();
    const box = $('#it-clean');
    const totalItems = CLEAN_KEYS.reduce((n, k) => n + (cleanScan[k] ? cleanScan[k].count : 0), 0);
    if (!totalItems) {
      box.innerHTML = `<div class="hint">${tr('nothing')}</div>`;
      $('#it-clean-act').classList.add('hidden');
      return;
    }
    box.innerHTML = CLEAN_KEYS.map((k) => {
      const v = cleanScan[k] || { bytes: 0, count: 0 };
      const label = { logs: 'logs', crashes: 'crashes', temp: 'temp', disabled: 'disabled', duplicates: 'dups' }[k];
      return `<label class="chk-row"><input type="checkbox" data-ck="${k}" ${v.count ? 'checked' : ''} ${v.count ? '' : 'disabled'}>
        <span>${tr(label)}</span><span class="hint">${v.count} · ${mb(v.bytes)} MB</span></label>`;
    }).join('');
    $('#it-clean-act').classList.remove('hidden');
  };
  $('#it-clean-run').onclick = async (e) => {
    if (!cleanScan) return;
    if (!confirm(tr('confirmClean'))) return;
    const cats = {};
    $$('#it-clean input[data-ck]').forEach((c) => { if (c.checked) cats[c.dataset.ck === 'dups' ? 'duplicates' : c.dataset.ck] = true; });
    const done = setBusy(e.target, tr('cleaning'));
    const r = await z.tools.clean(state.profile_id, cats);
    done();
    toast(fmt(tr('freed'), { mb: mb(r.freed || 0), n: r.removed || 0 }));
    $('#it-scan').click();
    refreshModCount();
  };


  const fmtDate = (ms) => new Date(ms).toLocaleString(window.LOCALES[state.lang] || 'uk-UA');
  async function loadWorlds() {
    const [worlds, backups] = await Promise.all([z.tools.worlds(state.profile_id), z.tools.backups(state.profile_id)]);
    const w = $('#it-worlds');
    w.innerHTML = worlds.length
      ? worlds.map((x) => `<div class="row-line"><div><b>${esc(x.name)}</b><div class="hint">${mb(x.bytes)} MB · ${fmtDate(x.mtime)}</div></div>
          <button class="btn-ghost btn sm" data-bk="${esc(x.name)}">${tr('backup')}</button></div>`).join('')
      : `<div class="hint">${tr('noWorlds')}</div>`;
    $$('#it-worlds [data-bk]').forEach((b) => (b.onclick = async () => {
      const done = setBusy(b, '…');
      await z.tools.backupWorld(state.profile_id, b.dataset.bk);
      done();
      loadWorlds();
    }));

    const bk = $('#it-backups');
    bk.innerHTML = backups.length
      ? backups.map((x) => `<div class="row-line"><div><b>${esc(x.file.replace(/\.zip$/i, ''))}</b><div class="hint">${mb(x.bytes)} MB · ${fmtDate(x.mtime)}</div></div>
          <button class="btn-ghost btn sm" data-rs="${esc(x.file)}">${tr('restore')}</button></div>`).join('')
      : `<div class="hint">${tr('noBackups')}</div>`;
    $$('#it-backups [data-rs]').forEach((b) => (b.onclick = async () => {
      if (!confirm(`${tr('restore')}: ${b.dataset.rs}?`)) return;
      const done = setBusy(b, tr('restoring'));
      await z.tools.restoreBackup(state.profile_id, b.dataset.rs);
      done();
      loadWorlds();
      toast(tr('restore'));
    }));
  }
  $('#it-worlds-refresh').onclick = loadWorlds;
  $('#it-backup-all').onclick = async (e) => {
    const done = setBusy(e.target, '…');
    const r = await z.tools.backupAll(state.profile_id);
    done();
    toast(`${r.count}`);
    loadWorlds();
  };


  $('#it-export').onclick = async (e) => {
    const done = setBusy(e.target, '…');
    const r = await z.tools.exportPack(state.profile_id);
    done();
    if (r.done) toast(fmt(tr('exported'), { n: r.count }));
  };
  $('#it-import').onclick = async (e) => {
    const done = setBusy(e.target, '…');
    const r = await z.tools.importPack(state.profile_id);
    done();
    if (r.done) { toast(fmt(tr('imported'), { n: r.count })); refreshModCount(); loadWorlds(); }
  };


  function fillProfileSelects() {
    const opts = PROFILES.map((p) => `<option value="${p.id}">${esc(profName(p.id))}</option>`).join('');
    const from = $('#it-opt-from'), to = $('#it-opt-to');
    if (from) { from.innerHTML = opts; from.value = 'zontas'; }
    if (to) { to.innerHTML = opts; to.value = state.profile_id; }
  }
  $('#it-opt-copy').onclick = async (e) => {
    const groups = {
      keys: $('#it-g-keys').checked,
      mouse: $('#it-g-mouse').checked,
      video: $('#it-g-video').checked,
      sound: $('#it-g-sound').checked
    };
    const done = setBusy(e.target, '…');
    const r = await z.tools.copyOptions($('#it-opt-from').value, $('#it-opt-to').value, groups);
    done();
    if (r && r.ok === false) return toast(tr('noOptions'), true);
    toast(fmt(tr('copied'), { n: (r && r.copied) || 0 }));
  };


  async function loadShots() {
    const shots = await z.tools.shots(state.profile_id);
    const box = $('#it-shots');
    if (!shots.length) { box.innerHTML = `<div class="hint">${tr('noShots')}</div>`; return; }
    box.innerHTML = shots.map((s) => `<figure class="shot" data-f="${esc(s.name)}">
        ${s.thumb ? `<img src="${s.thumb}" alt="">` : '<div class="shot-ph"></div>'}
        <figcaption><span class="hint">${new Date(s.mtime).toLocaleDateString()}</span>
          <button class="mini" data-copy="${esc(s.name)}">${tr('copyImg')}</button>
          <button class="mini danger" data-del="${esc(s.name)}">✕</button>
        </figcaption></figure>`).join('');
    $$('#it-shots [data-copy]').forEach((b) => (b.onclick = async (ev) => {
      ev.stopPropagation();
      await z.tools.copyShot(state.profile_id, b.dataset.copy);
      toast(tr('copiedImg'));
    }));
    $$('#it-shots [data-del]').forEach((b) => (b.onclick = async (ev) => {
      ev.stopPropagation();
      await z.tools.deleteShot(state.profile_id, b.dataset.del);
      loadShots();
    }));
    $$('#it-shots .shot').forEach((f) => (f.onclick = () => {
      const s = shots.find((x) => x.name === f.dataset.f);
      if (s) z.tools.openPath(s.path);
    }));
  }


  $('#it-crash').onclick = async (e) => {
    const done = setBusy(e.target, '…');
    const r = await z.tools.crash(state.profile_id);
    done();
    const out = $('#it-crash-out');
    const sum = $('#it-crashsum');
    if (!r || !r.found) { out.innerHTML = ''; if (sum) sum.textContent = tr('noCrash'); return; }
    if (sum) sum.textContent = `${tr('crashIn')}: ${r.file}`;
    const reason = ((T[state.lang] || T.uk).reason || T.uk.reason)[r.reason] || T.uk.reason.unknown;
    out.innerHTML = `<div class="issue ${r.reason === 'unknown' ? 'warn' : 'bad'}">
      <b>${esc(reason)}</b>
      <div class="hint mono brk">${esc(r.excerpt || '')}</div>
      ${r.deps && r.deps.length ? `<div class="hint">${tr('deps')}: ${r.deps.map(esc).join(', ')}</div>` : ''}
    </div>`;
  };


  function netherCalc() {
    const owX = Number($('#it-ow-x').value) || 0, owZ = Number($('#it-ow-z').value) || 0;
    const nwX = Number($('#it-nw-x').value) || 0, nwZ = Number($('#it-nw-z').value) || 0;
    $('#it-nether-out').textContent = `${tr('netherW')}: X ${Math.floor(owX / 8)}  Z ${Math.floor(owZ / 8)}`;
    $('#it-over-out').textContent = `${tr('over')}: X ${nwX * 8}  Z ${nwZ * 8}`;
  }
  ['it-ow-x', 'it-ow-z', 'it-nw-x', 'it-nw-z'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.oninput = netherCalc;
  });


  async function loadTime() {
    const pt = await z.tools.playtime();
    const box = $('#it-time');
    const rows = Object.keys(pt).filter((k) => !k.startsWith('__')).map((k) => {
      const h = pt[k] / 3600000;
      return `<div class="row-line"><b>${esc(profName(k))}</b><span class="hint">${h < 1 ? Math.round(pt[k] / 60000) + ' min' : h.toFixed(1) + ' h'}</span></div>`;
    });
    const total = (pt.__total || 0) / 3600000;
    box.innerHTML = rows.length
      ? `<div class="row-line accent-line"><b>${tr('total')}</b><b>${total.toFixed(1)} h</b></div>${rows.join('')}`
      : `<div class="hint">${tr('empty')}</div>`;
  }


  async function loadRp() {
    const packs = await z.tools.rps(state.profile_id);
    const sel = $('#it-rp');
    const ver = $('#it-rp-v');
    const versions = PROFILES.map((p) => p.mc).filter((v, i, a) => a.indexOf(v) === i).concat(['1.20.4']);
    if (ver) {
      ver.innerHTML = versions.map((v) => `<option value="${v}">${v}</option>`).join('');
      const cur = PROFILES.find((p) => p.id === state.profile_id);
      if (cur) ver.value = cur.mc;
    }
    if (!packs.length) {
      sel.innerHTML = `<option value="">${tr('noPacks')}</option>`;
      sel.disabled = true;
      $('#it-rp-go').disabled = true;
    } else {
      sel.innerHTML = packs.map((f) => `<option value="${esc(f)}">${esc(f)}</option>`).join('');
      sel.disabled = false;
      $('#it-rp-go').disabled = false;
    }
  }
  $('#it-rp-go').onclick = async (e) => {
    const done = setBusy(e.target, '…');
    const r = await z.tools.convertRp(state.profile_id, $('#it-rp').value, $('#it-rp-v').value || '1.21.4');
    done();
    if (r && r.format) toast(fmt(tr('converted'), { n: r.format }));
  };


  let inited = false;
  window.zontasTools = {
    async open() {
      if (!inited) {
        inited = true;
        fillProfileSelects();
      }
      const s = await z.settings.get();
      applySettings(s);
      loadSystem();
      loadWorlds();
      loadShots();
      loadTime();
      loadRp();
      netherCalc();
    }
  };
})();
