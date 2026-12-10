
(function () {
  const v2 = {
    uk: {
      tabWorkshop: 'Майстерня', tabNews: 'Новини', setTheme: 'Тема', downloads: 'Завантаження', maximize: 'Розгорнути',
      readyTitle: 'Готовий до гри', allNews: 'Усі новини →', recentServers: 'Недавні сервери',
      noServers: 'Зайди на сервер у грі — він зʼявиться тут.', srvOnline: '{n} у грі', srvOffline: 'Офлайн', srvPinging: 'Перевірка…',
      wsTitle: 'Майстерня', wsSub: 'Моди з Modrinth для версії, яка зараз вибрана.', wsBrowse: 'Каталог', wsInstalled: 'Встановлені',
      wsSearch: 'Пошук модів', wsFolder: 'Папка модів', sRel: 'За запитом', sDl: 'Завантаження', sFol: 'Підписники', sNew: 'Нові', sUpd: 'Оновлені',
      wsCount: 'Знайдено {n}', wsMore: 'Показати ще', wsTarget: 'Ставити в профіль', wsCategory: 'Категорія',
      cat_all: 'Усі', cat_optimization: 'Оптимізація', cat_utility: 'Утиліти', cat_library: 'Бібліотеки', cat_decoration: 'Декор',
      cat_adventure: 'Пригоди', cat_social: 'Соціальне', cat_equipment: 'Спорядження', cat_magic: 'Магія',
      install: 'Встановити', installing: 'Встановлення…', installed: 'Встановлено', remove: 'Видалити',
      wsEmptyInstalled: 'Сторонніх модів поки немає. Знайди щось у каталозі.', wsNoResults: 'Нічого не знайдено.', wsInstalledOk: '{name} встановлено ✓', wsRemoved: 'Мод видалено',
      newsSub: 'Оновлення Zontas Visuals, події та акції.', readMore: 'Детальніше →', modsCount: '{n} модів',
      profZontas: 'Zontas', profVanilla: 'Vanilla', profFabric: 'Fabric', fabricSub: 'Fabric · Minecraft {v} · свої моди',
      th_violet: 'Фіолетова', th_violet_d: 'Фірмова, фіолет + рожевий', th_aurora: 'Аврора', th_aurora_d: 'Фіолетовий + зелений',
      th_mint: 'Зелена', th_mint_d: 'Мʼятна з лаймом', th_amber: 'Жовто-чорна', th_amber_d: 'Контрастна, як сигнал',
      th_ocean: 'Океан', th_ocean_d: 'Синя з бірюзою', th_rose: 'Рожева', th_rose_d: 'Тепла з бузком',
      err_no_version: 'У цього мода немає версії для вибраної версії Fabric', err_bad_file: 'Цей файл не можна змінити'
    },
    ru: {
      tabWorkshop: 'Мастерская', tabNews: 'Новости', setTheme: 'Тема', downloads: 'Загрузки', maximize: 'Развернуть',
      readyTitle: 'Готов к игре', allNews: 'Все новости →', recentServers: 'Недавние сервера',
      noServers: 'Зайди на сервер в игре — он появится здесь.', srvOnline: '{n} в игре', srvOffline: 'Офлайн', srvPinging: 'Проверка…',
      wsTitle: 'Мастерская', wsSub: 'Моды из Modrinth для версии, которая сейчас выбрана.', wsBrowse: 'Каталог', wsInstalled: 'Установленные',
      wsSearch: 'Поиск модов', wsFolder: 'Папка модов', sRel: 'По запросу', sDl: 'Загрузки', sFol: 'Подписчики', sNew: 'Новые', sUpd: 'Обновлённые',
      wsCount: 'Найдено {n}', wsMore: 'Показать ещё', wsTarget: 'Ставить в профиль', wsCategory: 'Категория',
      cat_all: 'Все', cat_optimization: 'Оптимизация', cat_utility: 'Утилиты', cat_library: 'Библиотеки', cat_decoration: 'Декор',
      cat_adventure: 'Приключения', cat_social: 'Социальное', cat_equipment: 'Снаряжение', cat_magic: 'Магия',
      install: 'Установить', installing: 'Установка…', installed: 'Установлено', remove: 'Удалить',
      wsEmptyInstalled: 'Сторонних модов пока нет. Найди что-нибудь в каталоге.', wsNoResults: 'Ничего не найдено.', wsInstalledOk: '{name} установлен ✓', wsRemoved: 'Мод удалён',
      newsSub: 'Обновления Zontas Visuals, события и акции.', readMore: 'Подробнее →', modsCount: '{n} модов',
      profZontas: 'Zontas', profVanilla: 'Vanilla', profFabric: 'Fabric', fabricSub: 'Fabric · Minecraft {v} · свои моды',
      th_violet: 'Фиолетовая', th_violet_d: 'Фирменная, фиолет + розовый', th_aurora: 'Аврора', th_aurora_d: 'Фиолетовый + зелёный',
      th_mint: 'Зелёная', th_mint_d: 'Мятная с лаймом', th_amber: 'Жёлто-чёрная', th_amber_d: 'Контрастная, как сигнал',
      th_ocean: 'Океан', th_ocean_d: 'Синяя с бирюзой', th_rose: 'Розовая', th_rose_d: 'Тёплая с сиренью',
      err_no_version: 'У этого мода нет версии для выбранной версии Fabric', err_bad_file: 'Этот файл нельзя изменить'
    },
    en: {
      tabWorkshop: 'Workshop', tabNews: 'News', setTheme: 'Theme', downloads: 'Downloads', maximize: 'Maximize',
      readyTitle: 'Ready to play', allNews: 'All news →', recentServers: 'Recent servers',
      noServers: 'Join a server in game and it will show up here.', srvOnline: '{n} playing', srvOffline: 'Offline', srvPinging: 'Checking…',
      wsTitle: 'Workshop', wsSub: 'Mods from Modrinth for the version you have selected.', wsBrowse: 'Browse', wsInstalled: 'Installed',
      wsSearch: 'Search mods', wsFolder: 'Mods folder', sRel: 'Relevance', sDl: 'Downloads', sFol: 'Followers', sNew: 'Newest', sUpd: 'Updated',
      wsCount: '{n} found', wsMore: 'Show more', wsTarget: 'Install into', wsCategory: 'Category',
      cat_all: 'All', cat_optimization: 'Optimization', cat_utility: 'Utility', cat_library: 'Library', cat_decoration: 'Decoration',
      cat_adventure: 'Adventure', cat_social: 'Social', cat_equipment: 'Equipment', cat_magic: 'Magic',
      install: 'Install', installing: 'Installing…', installed: 'Installed', remove: 'Remove',
      wsEmptyInstalled: 'No third-party mods yet. Find something in Browse.', wsNoResults: 'Nothing found.', wsInstalledOk: '{name} installed ✓', wsRemoved: 'Mod removed',
      newsSub: 'Zontas Visuals updates, events and deals.', readMore: 'Read more →', modsCount: '{n} mods',
      profZontas: 'Zontas', profVanilla: 'Vanilla', profFabric: 'Fabric', fabricSub: 'Fabric · Minecraft {v} · your mods',
      th_violet: 'Violet', th_violet_d: 'Signature violet + pink', th_aurora: 'Aurora', th_aurora_d: 'Violet + green',
      th_mint: 'Green', th_mint_d: 'Mint with lime', th_amber: 'Yellow & black', th_amber_d: 'High-contrast signal',
      th_ocean: 'Ocean', th_ocean_d: 'Blue with teal', th_rose: 'Rose', th_rose_d: 'Warm with lilac',
      err_no_version: 'This mod has no version for the selected Fabric version', err_bad_file: 'This file can’t be changed'
    }
  };
  v2.pl = Object.assign({}, v2.en, {
    tabWorkshop: 'Warsztat', tabNews: 'Aktualności', setTheme: 'Motyw', readyTitle: 'Gotowy do gry', allNews: 'Wszystkie →',
    recentServers: 'Ostatnie serwery', wsTitle: 'Warsztat', wsSearch: 'Szukaj modów', install: 'Zainstaluj', installed: 'Zainstalowano', remove: 'Usuń'
  });
  for (const l of Object.keys(v2)) window.I18N[l] = Object.assign(window.I18N[l] || {}, v2[l]);
})();
