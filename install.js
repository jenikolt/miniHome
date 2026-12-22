// Safari устанавливает приложение только из системного меню «Поделиться».
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const dock = document.querySelector('.dock');
dock.insertAdjacentHTML('afterbegin', `
  <button type="button" class="install-link" aria-haspopup="dialog" aria-controls="installDialog">
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d="M12 15V2m-5 5 5-5 5 5M6 10H4v11h16V10h-2"/>
    </svg>
    <span></span>
  </button>`);
document.body.insertAdjacentHTML('beforeend', `
  <dialog id="installDialog" aria-labelledby="installTitle">
    <img src="icon-180.png" width="60" height="60" alt="">
    <h2 id="installTitle">Тёплый угол</h2>
    <div id="installHelp"></div>
    <p id="offlineStatus" role="status"></p>
    <form method="dialog"><button class="btn btn--primary">Понятно</button></form>
  </dialog>`);
const button = dock.querySelector('.install-link');
const label = button.querySelector('span');
const dialog = document.querySelector('#installDialog');
const help = dialog.querySelector('#installHelp');
const statusText = dialog.querySelector('#offlineStatus');
let installPrompt;

function instructions() {
  if (standalone) return;
  if (apple) {
    help.innerHTML = `<ol>
      <li>В Safari нажмите <b>«Поделиться»</b>, затем <b>«На экран „Домой“»</b>.</li>
      <li>Если есть переключатель «Открыть как веб-приложение», включите его. Нажмите <b>«Добавить»</b>.</li>
      <li>Откройте пекарню по значку с интернетом. Дождитесь надписи <b>«Готово без сети»</b>.</li>
    </ol>`;
  } else {
    help.textContent = 'В меню браузера выберите «Установить приложение» или «Добавить на главный экран». Первый раз откройте приложение с интернетом.';
  }
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
});
button.addEventListener('click', () => {
  if (installPrompt && button.dataset.state === 'ready') {
    installPrompt.prompt();
    installPrompt = null;
  } else {
    dialog.showModal();
  }
});

function status(state, caption, message) {
  button.dataset.state = state;
  label.textContent = standalone || state === 'error' ? caption : apple ? 'На экран «Домой»' : 'Установить';
  statusText.textContent = message;
}

function ready() {
  status('ready', 'Готово без сети', 'Готово без сети. Пекарня сохранена на этом устройстве.');
}

async function prepareOffline() {
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    status('error', 'Как установить', 'Для работы без сети откройте HTTPS-ссылку в браузере с поддержкой веб-приложений.');
    return;
  }
  instructions();
  const sw = navigator.serviceWorker;
  const script = new URL('./sw.js', location.href).href;
  // При повторном запуске не ждём сети: браузер проверяет обновления при навигации.
  if (sw.controller?.scriptURL === script && sw.controller.state === 'activated') {
    ready();
    return;
  }
  status('saving', 'Сохраняем…', 'Сохраняем пекарню для работы без сети…');
  try {
    const registration = await sw.register(script);
    const worker = registration.active || registration.waiting || registration.installing;
    function update() {
      if (worker.state === 'activated') {
        ready();
      } else if (worker.state === 'redundant' && !registration.active) {
        failed();
      }
    }
    worker.addEventListener('statechange', update);
    update();
  } catch (error) {
    console.warn('Офлайн-запуск недоступен:', error);
    failed();
  }
}
function failed() {
  status('error', 'Не сохранено', 'Не удалось сохранить пекарню. Проверьте подключение и свободное место, затем обновите страницу.');
}
prepareOffline();
