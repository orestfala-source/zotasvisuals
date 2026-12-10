
(function () {
  const v4 = {
    uk: {
      zaccRequired: 'Потрібен акаунт Zontas — увійдіть або зареєструйтесь',
      keyRequired: 'Без активного ключа грати не можна',
      kickNoKey: 'Ключ неактивний або його немає в базі — гру закрито. Введіть інший ключ.',
      noKeySub: 'Немає активного ключа — гру заблоковано',
      err_zacc_need_login: 'Увійдіть або зареєструйтесь у Zontas',
      err_key_other_account: 'Цей ключ привʼязаний до іншого акаунта Zontas'
    },
    ru: {
      zaccRequired: 'Нужен аккаунт Zontas — войдите или зарегистрируйтесь',
      keyRequired: 'Без активного ключа играть нельзя',
      kickNoKey: 'Ключ неактивен или его нет в базе — игра закрыта. Введите другой ключ.',
      noKeySub: 'Нет активного ключа — игра заблокирована',
      err_zacc_need_login: 'Войдите или зарегистрируйтесь в Zontas',
      err_key_other_account: 'Этот ключ привязан к другому аккаунту Zontas'
    },
    en: {
      zaccRequired: 'A Zontas account is required — sign in or sign up',
      keyRequired: 'You cannot play without an active key',
      kickNoKey: 'The key is inactive or missing from the database — the game was closed. Enter another key.',
      noKeySub: 'No active key — game is locked',
      err_zacc_need_login: 'Sign in or sign up to Zontas',
      err_key_other_account: 'This key is linked to another Zontas account'
    },
    pl: {
      zaccRequired: 'Wymagane konto Zontas — zaloguj się lub zarejestruj',
      keyRequired: 'Bez aktywnego klucza nie można grać',
      kickNoKey: 'Klucz jest nieaktywny lub nie ma go w bazie — gra została zamknięta. Wpisz inny klucz.',
      noKeySub: 'Brak aktywnego klucza — gra zablokowana',
      err_zacc_need_login: 'Zaloguj się lub zarejestruj w Zontas',
      err_key_other_account: 'Ten klucz jest powiązany z innym kontem Zontas'
    }
  };
  for (const lang of Object.keys(v4)) {
    window.I18N[lang] = Object.assign(window.I18N[lang] || {}, v4[lang]);
  }
})();
