
(function () {
  const v5 = {
    uk: {
      tabTools: 'Інструменти',
      toolsSub: 'Оптимізація, моди, світи, бекапи та сервісні функції',
      tabSkin: 'Скін',
      setBg: 'Своє тло лаунчера',      setBgHint: 'Власне зображення замість панорами Minecraft (jpg / png)',
      pickBg: 'Вибрати файл',
      bgReset: 'Скинути',
      setMini: 'Компактний міні-режим',
      setMiniHint: 'Вузька панель швидкого запуску — менше місця на екрані',
      skinTitle: 'Скін і плащ',
      skinSub: 'Прокрути мишкою або потягни, щоб обертати модель',
      skinLoading: 'Завантажую скін…',
      skinErr: 'Не вдалося завантажити скін — перевір нік або інтернет',
      skinNick: 'Нік',
      skinLoad: 'Завантажити',
      skinRun: 'Анімація бігу',
      skinSlim: 'Slim (3px руки)',
      skinCloak: 'Плащ'
    },
    ru: {
      tabTools: 'Инструменты',
      toolsSub: 'Оптимизация, моды, миры, бэкапы и сервисные функции',
      tabSkin: 'Скин',
      setBg: 'Свои обои лаунчера',
      setBgHint: 'Своё изображение вместо панорамы Minecraft (jpg / png)',
      pickBg: 'Выбрать файл',
      bgReset: 'Сбросить',
      setMini: 'Компактный мини-режим',
      setMiniHint: 'Узкая панель быстрого запуска — меньше места на экране',
      skinTitle: 'Скин и плащ',
      skinSub: 'Прокрути мышью или потяни, чтобы вращать модель',
      skinLoading: 'Загружаю скин…',
      skinErr: 'Не удалось загрузить скин — проверь ник или интернет',
      skinNick: 'Ник',
      skinLoad: 'Загрузить',
      skinRun: 'Анимация бега',
      skinSlim: 'Slim (3px руки)',
      skinCloak: 'Плащ'
    },
    en: {
      tabTools: 'Tools',
      toolsSub: 'Optimization, mods, worlds, backups and service tools',
      tabSkin: 'Skin',
      setBg: 'Custom launcher background',
      setBgHint: 'Your own image instead of the Minecraft panorama (jpg / png)',
      pickBg: 'Choose file',
      bgReset: 'Reset',
      setMini: 'Compact mini mode',
      setMiniHint: 'Narrow quick-launch bar — takes less screen space',
      skinTitle: 'Skin & cape',
      skinSub: 'Scroll with the mouse or drag to rotate the model',
      skinLoading: 'Loading skin…',
      skinErr: 'Could not load the skin — check the nick or your connection',
      skinNick: 'Nickname',
      skinLoad: 'Load',
      skinRun: 'Running animation',
      skinSlim: 'Slim (3px arms)',
      skinCloak: 'Cape'
    },
    pl: {
      tabTools: 'Narzędzia',
      toolsSub: 'Optymalizacja, mody, światy, backupy i narzędzia',
      tabSkin: 'Skin',
      setBg: 'Własne tło launchara',
      setBgHint: 'Własny obraz zamiast panoramy Minecrafta (jpg / png)',
      pickBg: 'Wybierz plik',
      bgReset: 'Resetuj',
      setMini: 'Kompaktowy mini-tryb',
      setMiniHint: 'Wąski pasek szybkiego startu — mniej miejsca na ekranie',
      skinTitle: 'Skin i peleryna',
      skinSub: 'Przewiń myszą lub przeciągnij, aby obrócić model',
      skinLoading: 'Ładuję skin…',
      skinErr: 'Nie udało się wczytać skina — sprawdź nick lub internet',
      skinNick: 'Nick',
      skinLoad: 'Wczytaj',
      skinRun: 'Animacja biegu',
      skinSlim: 'Slim (3px ręce)',
      skinCloak: 'Peleryna'
    }
  };
  for (const lang of Object.keys(v5)) {
    window.I18N[lang] = Object.assign(window.I18N[lang] || {}, v5[lang]);
  }
  const fonts = {
    uk: { setFont: 'Шрифт інтерфейсу', setFontHint: 'Зміни вигляд усього лаунчера' },
    ru: { setFont: 'Шрифт интерфейса', setFontHint: 'Измени вид всего лаунчера' },
    en: { setFont: 'Interface font', setFontHint: 'Change the look of the whole launcher' },
    pl: { setFont: 'Czcionka interfejsu', setFontHint: 'Zmień wygląd całego launchara' }
  };
  for (const lang of Object.keys(fonts)) {
    window.I18N[lang] = Object.assign(window.I18N[lang] || {}, fonts[lang]);
  }
})();
