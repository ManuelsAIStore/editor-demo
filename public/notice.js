// Shows the notice bar from its first to its last day, by the date in Germany, also when nobody has published in between
(function () {
  var bar = document.getElementById('hinweis');
  function check() {
    var today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin' }).format(new Date());
    bar.hidden = today < bar.dataset.von || today > bar.dataset.bis;
  }
  check();
  document.addEventListener('visibilitychange', check);
})();
