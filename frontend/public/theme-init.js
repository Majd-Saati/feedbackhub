// Applies the saved theme, language and colors before the first paint, so the page does not flash.
// Keep the keys and the values in line with theme.service.ts, language.service.ts and
// color.service.ts.
(function () {
  var page = document.documentElement;

  function read(key) {
    try {
      return localStorage.getItem('feedbackhub.' + key);
    } catch {
      // Storage can be blocked. The defaults are used instead.
      return null;
    }
  }

  var theme = read('theme');
  var prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
  page.classList.toggle('dark', theme === 'DARK' || (theme !== 'LIGHT' && prefersDark));

  if (read('language') === 'ar') {
    page.lang = 'ar';
    page.dir = 'rtl';
  }

  var colors;
  try {
    colors = JSON.parse(read('colors')) || {};
  } catch {
    colors = {};
  }
  ['main', 'secondary'].forEach(function (name) {
    if (!/^#[0-9a-f]{6}$/i.test(colors[name])) return;
    page.toggleAttribute('data-' + name + '-color', true);
    page.style.setProperty('--chosen-' + name, colors[name]);
  });
})();
