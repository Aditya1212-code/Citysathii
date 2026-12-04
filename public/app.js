let places = null;

const search = document.querySelector('#search');
const cards = document.querySelector('#places');
const empty = document.querySelector('#empty');
const filters = Array.from(document.querySelectorAll('[data-filter]'));
let saved = new Set();
try {
  const stored = JSON.parse(localStorage.getItem('citysaathi-places'));
  if (Array.isArray(stored)) saved = new Set(stored);
} catch {}
let category = 'All';

function renderPlaces() {
  if (!places) return;
  const query = search.value.trim().toLowerCase();
  const matches = places.filter(([name, type, description]) => {
    const categoryMatches = category === 'All' || type === category || (category === 'Saved' && saved.has(name));
    return categoryMatches && [name, type, description].join(' ').toLowerCase().includes(query);
  });
  cards.innerHTML = matches.map(([name, type, description]) => {
    const isSaved = saved.has(name);
    const mapQuery = encodeURIComponent(name + ', Pune');
    return `<article class="place"><div class="place-top"><span class="tag">${type}</span><button class="save" data-place="${name}" aria-label="Save ${name}" aria-pressed="${isSaved}">${isSaved ? '♥' : '♡'}</button></div><h3>${name}</h3><p>${description}</p><a href="https://www.google.com/maps/search/?api=1&query=${mapQuery}" target="_blank" rel="noopener">View on map</a></article>`;
  }).join('');
  empty.hidden = matches.length > 0;
  empty.textContent = category === 'Saved' && !query ? 'Tap the heart on a place to save it here.' : 'No matching places. Try a different search or category.';
}

search.addEventListener('input', renderPlaces);
filters.forEach(button => button.addEventListener('click', () => {
  category = button.dataset.filter;
  filters.forEach(filter => filter.setAttribute('aria-pressed', String(filter === button)));
  renderPlaces();
}));
cards.addEventListener('click', event => {
  const button = event.target.closest('[data-place]');
  if (!button) return;
  const name = button.dataset.place;
  if (saved.has(name)) saved.delete(name);
  else saved.add(name);
  try { localStorage.setItem('citysaathi-places', JSON.stringify([...saved])); } catch {}
  renderPlaces();
  const nextButton = [...cards.querySelectorAll('[data-place]')].find(item => item.dataset.place === name);
  (nextButton ?? filters.find(filter => filter.dataset.filter === category)).focus();
});
async function loadPlaces() {
  try {
    const response = await fetch('/api/places', {signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error('Directory unavailable');
    places = (await response.json()).places;
    renderPlaces();
  } catch {
    empty.textContent = 'Places are unavailable. Reload the page to try again.';
    empty.hidden = false;
  }
}
loadPlaces();

async function loadWeather() {
  const temperature = document.querySelector('#temperature');
  const conditions = document.querySelector('#conditions');
  try {
    const response = await fetch('/api/weather', {signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw new Error('Weather request failed');
    const {current} = await response.json();
    if (!Number.isFinite(current?.temperature_2m)) throw new Error('Temperature missing');
    const code = current.weather_code;
    const label = code === 0 ? 'Clear' : code < 4 ? 'Cloudy' : code < 50 ? 'Fog' : code < 80 ? 'Precipitation' : code < 95 ? 'Showers' : 'Thunderstorms';
    temperature.textContent = `${Math.round(current.temperature_2m)}°C`;
    conditions.textContent = `${label} · Feels like ${Math.round(current.apparent_temperature)}°C`;
  } catch {
    temperature.textContent = 'Weather unavailable';
    conditions.textContent = 'Check again by reloading the page.';
  }
}
loadWeather();
