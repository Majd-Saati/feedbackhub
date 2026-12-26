// Applies the saved theme before the first paint, so the page does not flash.
// Keep the key and the values in line with theme.service.ts.
(function () {
  var theme;
  try {
    theme = localStorage.getItem('feedbackhub.theme');
  } catch {
    // Storage can be blocked. The system theme is used instead.
  }
  var prefersDark = matchMedia('(prefers-color-scheme: dark)').matches;
  var isDark = theme === 'DARK' || (theme !== 'LIGHT' && prefersDark);
  document.documentElement.classList.toggle('dark', isDark);
})();
