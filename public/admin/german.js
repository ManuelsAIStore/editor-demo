// The editor speaks German from the first visit, whatever language the browser has. A later choice in its settings stays.
try {
  if (!localStorage.getItem('sveltia-cms.prefs')) localStorage.setItem('sveltia-cms.prefs', JSON.stringify({ locale: 'de' }));
} catch {
  // Storage is blocked: the editor then takes the language of the browser
}
