
(function () {
  const extra = {
    uk: {
      tabHome: 'Головна', metaRam: "Пам'ять", gb: 'ГБ',
      newsTitle: 'Що нового', newsEmpty: 'Тут з’являться зміни нової версії.',
      outfitTitle: 'Мій наряд', outfitOpen: 'Гардероб →', outfitEmpty: 'Наряд порожній. Вдягни косметику в гардеробі, і її побачать інші гравці.',
      outfitNoLogin: 'Увійди в акаунт, щоб бачити свій наряд.',
      setSub: "Пам'ять, папка гри, оформлення і поведінка лаунчера.",
      secLicense: 'Ключ', secGame: 'Гра', secLook: 'Оформлення', secBehavior: 'Поведінка',
      setRamHint: 'Більше пам’яті — стабільніший FPS на важких збірках.',
      setLang: 'Мова', setAccent: 'Колір акценту',
      setReduceMotion: 'Менше анімацій', setReduceMotionHint: 'Без руху фону та переходів, лише плавні затухання.',
      accOnline: 'Microsoft', accOffline: 'Гра за ніком', accGuest: 'Не увійшов',
    },
    ru: {
      tabHome: 'Главная', metaRam: 'Память', gb: 'ГБ',
      newsTitle: 'Что нового', newsEmpty: 'Здесь появятся изменения новой версии.',
      outfitTitle: 'Мой наряд', outfitOpen: 'Гардероб →', outfitEmpty: 'Наряд пуст. Надень косметику в гардеробе, и её увидят другие игроки.',
      outfitNoLogin: 'Войди в аккаунт, чтобы видеть свой наряд.',
      setSub: 'Память, папка игры, оформление и поведение лаунчера.',
      secLicense: 'Ключ', secGame: 'Игра', secLook: 'Оформление', secBehavior: 'Поведение',
      setRamHint: 'Больше памяти — стабильнее FPS на тяжёлых сборках.',
      setLang: 'Язык', setAccent: 'Цвет акцента',
      setReduceMotion: 'Меньше анимаций', setReduceMotionHint: 'Без движения фона и переходов, только плавные затухания.',
      accOnline: 'Microsoft', accOffline: 'Игра по нику', accGuest: 'Не вошёл',
    },
    en: {
      tabHome: 'Home', metaRam: 'RAM', gb: 'GB',
      newsTitle: "What's new", newsEmpty: 'Changes of the next version will appear here.',
      outfitTitle: 'My outfit', outfitOpen: 'Wardrobe →', outfitEmpty: 'Your outfit is empty. Equip cosmetics in the wardrobe and other players will see them.',
      outfitNoLogin: 'Sign in to see your outfit.',
      setSub: 'Memory, game folder, appearance and launcher behaviour.',
      secLicense: 'Key', secGame: 'Game', secLook: 'Appearance', secBehavior: 'Behaviour',
      setRamHint: 'More memory means steadier FPS on heavy builds.',
      setLang: 'Language', setAccent: 'Accent colour',
      setReduceMotion: 'Reduce motion', setReduceMotionHint: 'No moving background or transitions, only soft fades.',
      accOnline: 'Microsoft', accOffline: 'Playing by nick', accGuest: 'Not signed in',
    },
    pl: {
      tabHome: 'Start', metaRam: 'Pamięć', gb: 'GB',
      newsTitle: 'Co nowego', newsEmpty: 'Tu pojawią się zmiany nowej wersji.',
      outfitTitle: 'Mój strój', outfitOpen: 'Garderoba →', outfitEmpty: 'Strój jest pusty. Załóż kosmetyki w garderobie, a inni gracze je zobaczą.',
      outfitNoLogin: 'Zaloguj się, aby zobaczyć swój strój.',
      setSub: 'Pamięć, folder gry, wygląd i zachowanie launchera.',
      secLicense: 'Klucz', secGame: 'Gra', secLook: 'Wygląd', secBehavior: 'Zachowanie',
      setRamHint: 'Więcej pamięci to stabilniejsze FPS na ciężkich paczkach.',
      setLang: 'Język', setAccent: 'Kolor akcentu',
      setReduceMotion: 'Mniej animacji', setReduceMotionHint: 'Bez ruchu tła i przejść, tylko łagodne zanikanie.',
      accOnline: 'Microsoft', accOffline: 'Gra po nicku', accGuest: 'Niezalogowany',
    },
  };
  for (const [lang, dict] of Object.entries(extra)) window.I18N[lang] = Object.assign(window.I18N[lang] || {}, dict);
})();
