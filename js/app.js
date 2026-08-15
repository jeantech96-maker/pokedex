const API_BASE = 'https://pokeapi.co/api/v2';
const IMG_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork';
const MAX_POKEMON = 1025;
const ITEMS_PER_PAGE = 40;

const ULTRA_BEAST_IDS = [793, 794, 795, 796, 797, 798, 799, 803, 804, 805, 806];

const NATURES = {
  adamant:  { boost: 'attack', lower: 'special-attack', name: 'Adamant',  pt: 'Adamante', color: '#F08030' },
  modest:   { boost: 'special-attack', lower: 'attack', name: 'Modest',   pt: 'Modesto', color: '#6890F0' },
  jolly:    { boost: 'speed', lower: 'special-attack', name: 'Jolly',    pt: 'Alegre', color: '#F8D030' },
  timid:    { boost: 'speed', lower: 'attack', name: 'Timid',    pt: 'Tímido', color: '#F85888' },
  brave:    { boost: 'attack', lower: 'speed', name: 'Brave',    pt: 'Valente', color: '#C03028' },
  quiet:    { boost: 'special-attack', lower: 'speed', name: 'Quiet',    pt: 'Quieto', color: '#7038F8' },
  bold:     { boost: 'defense', lower: 'attack', name: 'Bold',     pt: 'Ousado', color: '#78C850' },
  impish:   { boost: 'defense', lower: 'special-attack', name: 'Impish',   pt: 'Malicioso', color: '#A8B820' },
  relaxed:  { boost: 'defense', lower: 'speed', name: 'Relaxed',  pt: 'Relaxado', color: '#98D8D8' },
  calm:     { boost: 'special-defense', lower: 'attack', name: 'Calm',     pt: 'Calmo', color: '#A890F0' },
  careful:  { boost: 'special-defense', lower: 'special-attack', name: 'Careful',  pt: 'Cuidadoso', color: '#B8A038' },
  sassy:    { boost: 'special-defense', lower: 'speed', name: 'Sassy',    pt: 'Atrevido', color: '#EE99AC' },
  lonely:   { boost: 'attack', lower: 'defense', name: 'Lonely',   pt: 'Solitário', color: '#E0C068' },
  mild:     { boost: 'special-attack', lower: 'defense', name: 'Mild',     pt: 'Brando', color: '#A040A0' },
  hasty:    { boost: 'speed', lower: 'defense', name: 'Hasty',    pt: 'Apressado', color: '#705898' },
  gentle:   { boost: 'special-defense', lower: 'defense', name: 'Gentle',   pt: 'Gentil', color: '#705848' },
  naughty:  { boost: 'attack', lower: 'special-defense', name: 'Naughty',  pt: 'Malvado', color: '#B8B8D0' },
  rash:     { boost: 'special-attack', lower: 'special-defense', name: 'Rash',     pt: 'Rude', color: '#F08030' },
  naive:    { boost: 'speed', lower: 'special-defense', name: 'Naive',    pt: 'Ingênuo', color: '#78C850' },
  lax:      { boost: 'defense', lower: 'special-defense', name: 'Lax',      pt: 'Nelegente', color: '#A8A77A' },
  hardy:    { boost: null, lower: null, name: 'Hardy',    pt: 'Corajoso', color: '#A8A77A' },
  docile:   { boost: null, lower: null, name: 'Docile',   pt: 'Dócil', color: '#A8A77A' },
  serious:  { boost: null, lower: null, name: 'Serious',  pt: 'Sério', color: '#A8A77A' },
  bashful:  { boost: null, lower: null, name: 'Bashful',  pt: 'Reservado', color: '#A8A77A' },
  quirky:   { boost: null, lower: null, name: 'Quirky',   pt: 'Estranho', color: '#A8A77A' }
};

const STAT_LABELS_PT = {
  'hp': 'HP',
  'attack': 'Ataque',
  'defense': 'Defesa',
  'special-attack': 'Sp. Ataque',
  'special-defense': 'Sp. Defesa',
  'speed': 'Velocidade'
};

let allPokemon = [];
let filteredPokemon = [];
let currentPage = 1;
let favorites = JSON.parse(localStorage.getItem('pokedex_favorites') || '[]');
let megaMode = false;
let shinyMode = false;
let currentSort = 'id';
let loadAll = false;
let ultraBeastMode = false;

let compareSlot = [null, null];
let currentCompareSelection = null;

// ==================== CACHE ====================
function getCache(key) {
  try {
    const item = localStorage.getItem('pk_cache_' + key);
    if (!item) return null;
    const parsed = JSON.parse(item);
    if (Date.now() - parsed.time > 7 * 24 * 60 * 60 * 1000) {
      localStorage.removeItem('pk_cache_' + key);
      return null;
    }
    return parsed.data;
  } catch (e) { return null; }
}

function setCache(key, data) {
  try {
    localStorage.setItem('pk_cache_' + key, JSON.stringify({ time: Date.now(), data }));
  } catch (e) { clearOldCache(); }
}

function clearOldCache() {
  const keys = Object.keys(localStorage).filter(k => k.startsWith('pk_cache_'));
  keys.sort((a, b) => {
    try {
      const ta = JSON.parse(localStorage.getItem(a)).time;
      const tb = JSON.parse(localStorage.getItem(b)).time;
      return ta - tb;
    } catch (e) { return 0; }
  });
  keys.slice(0, Math.floor(keys.length / 2)).forEach(k => localStorage.removeItem(k));
}

function clearCache() {
  Object.keys(localStorage).filter(k => k.startsWith('pk_cache_')).forEach(k => localStorage.removeItem(k));
  localStorage.removeItem('pokedex_all_basic');
  allPokemon = [];
  loadAllPokemon();
}

// ==================== INIT ====================
document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  initScrollEffects();
  loadBasicList().then(() => {
    hideLoading();
    renderPage();
    renderNaturesTable();
  });
  updateFavCount();
  initCompareSlots();
});

function initEventListeners() {
  document.getElementById('search-input').addEventListener('input', debounce(() => {
    currentPage = 1; applyFilters();
  }, 300));
  document.getElementById('type-filter').addEventListener('change', () => { currentPage = 1; applyFilters(); });
  document.getElementById('gen-filter').addEventListener('change', () => { currentPage = 1; applyFilters(); });
}

function initScrollEffects() {
  const scrollProgress = document.getElementById('scroll-progress');
  const backToTop = document.getElementById('back-to-top');
  const navbar = document.getElementById('main-navbar');

  window.addEventListener('scroll', () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    scrollProgress.style.width = pct + '%';

    if (scrollTop > 400) {
      backToTop.classList.add('visible');
    } else {
      backToTop.classList.remove('visible');
    }

    if (scrollTop > 50) {
      navbar.style.padding = '0.5rem 0';
      navbar.style.boxShadow = '0 4px 20px rgba(0,0,0,0.3)';
    } else {
      navbar.style.padding = '0.75rem 0';
      navbar.style.boxShadow = 'none';
    }
  });
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), ms); };
}

// ==================== LOADING ====================
function hideLoading() {
  const screen = document.getElementById('loading-screen');
  if (screen) screen.classList.add('hidden');
}

function setLoadingProgress(pct) {
  const bar = document.getElementById('loading-bar-fill');
  if (bar) bar.style.width = pct + '%';
}

// ==================== DATA LOADING ====================
async function loadBasicList() {
  const cached = localStorage.getItem('pokedex_all_basic');
  if (cached) {
    allPokemon = JSON.parse(cached);
    document.getElementById('total-count').textContent = allPokemon.length;
    document.getElementById('loaded-count').textContent = allPokemon.filter(p => p.loaded).length;
    applyFilters();
    return;
  }
  const res = await fetch(`${API_BASE}/pokemon?limit=${MAX_POKEMON}`);
  const data = await res.json();
  allPokemon = data.results.map((r, i) => ({
    id: i + 1,
    name: r.name,
    ptName: null,
    types: [],
    sprite: `${IMG_BASE}/${i + 1}.png`,
    shinySprite: `${IMG_BASE}/shiny/${i + 1}.png`,
    loaded: false,
    gen: getGen(i + 1),
    cries: null,
    stats: null,
    abilities: [],
    height: null,
    weight: null,
    description: null,
    evolution: null,
    mega: false,
    megaData: null,
    ultraBeast: ULTRA_BEAST_IDS.includes(i + 1)
  }));
  localStorage.setItem('pokedex_all_basic', JSON.stringify(allPokemon));
  document.getElementById('total-count').textContent = allPokemon.length;
  applyFilters();
  loadBatch(0, 50);
}

function getGen(id) {
  if (id <= 151) return 1;
  if (id <= 251) return 2;
  if (id <= 386) return 3;
  if (id <= 493) return 4;
  if (id <= 649) return 5;
  if (id <= 721) return 6;
  if (id <= 809) return 7;
  if (id <= 905) return 8;
  return 9;
}

async function loadBatch(start, count) {
  const end = Math.min(start + count, MAX_POKEMON);
  const batch = allPokemon.slice(start, end);
  let loaded = 0;
  for (const p of batch) {
    await loadPokemonDetail(p);
    loaded++;
    setLoadingProgress(Math.round(((start + loaded) / MAX_POKEMON) * 100));
  }
  document.getElementById('loaded-count').textContent = allPokemon.filter(p => p.loaded).length;
  if (currentSection() === 'pokedex') renderPage();
  if (end < MAX_POKEMON && loadAll) {
    setTimeout(() => loadBatch(end, 50), 500);
  } else if (end >= MAX_POKEMON) {
    document.getElementById('bottom-loader').classList.add('d-none');
  }
}

async function loadPokemonDetail(p) {
  if (p.loaded) return;
  const cached = getCache('pkm_' + p.id);
  if (cached) {
    Object.assign(p, cached);
    p.loaded = true;
    return;
  }
  try {
    const [res, speciesRes] = await Promise.all([
      fetch(`${API_BASE}/pokemon/${p.id}`).then(r => r.ok ? r.json() : null),
      fetch(`${API_BASE}/pokemon-species/${p.id}`).then(r => r.ok ? r.json() : null)
    ]);
    if (!res) return;
    p.types = res.types.map(t => t.type.name);
    p.abilities = res.abilities.map(a => a.ability.name);
    p.height = res.height / 10;
    p.weight = res.weight / 10;
    p.stats = res.stats.map(s => ({ name: s.stat.name, value: s.base_stat }));
    p.cries = res.cries ? (res.cries.latest || res.cries.legacy) : null;
    if (speciesRes) {
      const ptName = speciesRes.names.find(n => n.language.name === 'pt-BR');
      p.ptName = ptName ? ptName.name : null;
      const flavor = speciesRes.flavor_text_entries.find(f => f.language.name === 'pt-BR') ||
                     speciesRes.flavor_text_entries.find(f => f.language.name === 'en');
      p.description = flavor ? flavor.flavor_text.replace(/\n|\f/g, ' ') : '';
      p.evolution = await loadEvolution(speciesRes.evolution_chain?.url);
      const hasMega = speciesRes.varieties?.some(v => v.pokemon.name.includes('-mega'));
      if (hasMega) {
        p.mega = true;
        p.megaData = await loadMegaData(p.id, speciesRes.varieties);
      }
    }
    p.loaded = true;
    setCache('pkm_' + p.id, { ...p });
  } catch (e) { console.error('Error loading', p.id, e); }
}

async function loadEvolution(url) {
  if (!url) return null;
  try {
    const res = await fetch(url).then(r => r.json());
    const chain = [];
    function traverse(node) {
      const id = node.species.url.split('/').slice(-2, -1)[0];
      chain.push({ id: parseInt(id), name: node.species.name });
      if (node.evolves_to.length) traverse(node.evolves_to[0]);
    }
    traverse(res.chain);
    return chain;
  } catch (e) { return null; }
}

async function loadMegaData(id, varieties) {
  const megaVar = varieties.find(v => v.pokemon.name.includes('-mega'));
  if (!megaVar) return null;
  try {
    const res = await fetch(megaVar.pokemon.url).then(r => r.json());
    return {
      name: res.name,
      sprite: res.sprites.other['official-artwork']?.front_default || res.sprites.front_default,
      shinySprite: res.sprites.other['official-artwork']?.front_shiny || res.sprites.front_shiny,
      types: res.types.map(t => t.type.name),
      stats: res.stats.map(s => ({ name: s.stat.name, value: s.base_stat }))
    };
  } catch (e) { return null; }
}

function loadAllPokemon() {
  loadAll = true;
  document.getElementById('bottom-loader').classList.remove('d-none');
  const loadedCount = allPokemon.filter(p => p.loaded).length;
  if (loadedCount < MAX_POKEMON) loadBatch(loadedCount, 50);
}

// ==================== FILTERING ====================
function applyFilters() {
  const search = document.getElementById('search-input').value.toLowerCase().trim();
  const type = document.getElementById('type-filter').value;
  const gen = document.getElementById('gen-filter').value;

  filteredPokemon = allPokemon.filter(p => {
    if (!megaMode && p.mega && p.name.includes('-mega')) return false;
    if (ultraBeastMode && !p.ultraBeast) return false;
    const matchesSearch = !search || p.name.toLowerCase().includes(search) ||
      (p.ptName && p.ptName.toLowerCase().includes(search)) ||
      String(p.id).includes(search);
    const matchesType = !type || p.types.includes(type) || (p.megaData && p.megaData.types.includes(type));
    const matchesGen = !gen || String(p.gen) === gen;
    return matchesSearch && matchesType && matchesGen;
  });

  if (currentSort === 'name') {
    filteredPokemon.sort((a, b) => (a.ptName || a.name).localeCompare(b.ptName || b.name, 'pt-BR'));
  } else {
    filteredPokemon.sort((a, b) => a.id - b.id);
  }
  currentPage = 1;
  renderPage();
}

function sortBy(field) {
  currentSort = field;
  document.getElementById('sort-id').classList.toggle('active', field === 'id');
  document.getElementById('sort-name').classList.toggle('active', field === 'name');
  applyFilters();
}

function toggleMegas() {
  megaMode = !megaMode;
  const btn = document.getElementById('mega-btn');
  btn.classList.toggle('active', megaMode);
  applyFilters();
}

function toggleUltraBeasts() {
  ultraBeastMode = !ultraBeastMode;
  const btn = document.getElementById('ultra-btn');
  btn.classList.toggle('active', ultraBeastMode);
  btn.setAttribute('aria-pressed', ultraBeastMode);
  applyFilters();
}

function toggleShiny() {
  shinyMode = !shinyMode;
  const btn = document.getElementById('shiny-btn');
  btn.classList.toggle('active', shinyMode);
  renderPage();
  if (currentSection() === 'favorites') renderFavorites();
}

function currentSection() {
  if (document.getElementById('pokedex-section').classList.contains('active')) return 'pokedex';
  if (document.getElementById('compare-section').classList.contains('active')) return 'compare';
  if (document.getElementById('natures-section').classList.contains('active')) return 'natures';
  if (document.getElementById('quiz-section').classList.contains('active')) return 'quiz';
  return 'favorites';
}

// ==================== RENDERING ====================
function renderPage() {
  const grid = document.getElementById('pokemon-grid');
  const start = (currentPage - 1) * ITEMS_PER_PAGE;
  const pageItems = filteredPokemon.slice(start, start + ITEMS_PER_PAGE);

  grid.innerHTML = pageItems.map((p, i) => renderCard(p, i)).join('');
  renderPagination();
}

function renderCard(p, index) {
  const isFav = favorites.includes(p.id);
  const sprite = shinyMode ? (p.shinySprite || p.sprite) : p.sprite;
  const primaryType = p.types[0] || 'normal';
  const typeBadges = p.types.map(t => `<span class="type-badge type-${t}">${t}</span>`).join('');
  const displayName = p.ptName || p.name;
  const megaBadge = p.mega ? `<div class="mega-ribbon">MEGA</div>` : '';
  const ultraBadge = p.ultraBeast ? `<div class="ultra-beast-ribbon">ULTRA</div>` : '';
  const cardClass = p.mega ? 'pokemon-card mega-card' : (p.ultraBeast ? 'pokemon-card ultra-beast-card' : 'pokemon-card');

  return `
    <div class="${cardClass}" data-type="${primaryType}" onclick="openPokemon(${p.id})" style="--card-accent:var(--type-${primaryType});--card-glow:rgba(var(--rgb-${primaryType}),0.12);animation-delay:${(index % 10) * 0.05}s">
      <div class="card-bg-glow"></div>
      ${megaBadge}
      ${ultraBadge}
      <button class="pokemon-fav-btn ${isFav ? 'active' : ''}" onclick="event.stopPropagation();toggleFav(${p.id})" title="${isFav ? 'Remover' : 'Adicionar'} favorito" aria-label="${isFav ? 'Remover' : 'Adicionar'} favorito">
        <i class="fas fa-heart"></i>
      </button>
      <span class="pokemon-id-top">#${String(p.id).padStart(4, '0')}</span>
      <div class="pokemon-sprite-container">
        <img class="pokemon-sprite" src="${sprite}" alt="${p.name}" loading="lazy" onerror="this.src='${IMG_BASE}/0.png'">
      </div>
      <div class="pokemon-name">${displayName}</div>
      <div class="pokemon-types">${typeBadges}</div>
      <span class="gen-badge">Gen ${p.gen}</span>
    </div>
  `;
}

function renderPagination() {
  const total = Math.ceil(filteredPokemon.length / ITEMS_PER_PAGE);
  if (total <= 1) {
    document.getElementById('pagination').innerHTML = '';
    return;
  }
  let html = '';
  if (currentPage > 1) html += `<button class="page-btn" onclick="changePage(${currentPage - 1})" aria-label="Página anterior"><i class="fas fa-chevron-left"></i></button>`;
  const startPage = Math.max(1, currentPage - 2);
  const endPage = Math.min(total, startPage + 4);
  for (let i = startPage; i <= endPage; i++) {
    html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="changePage(${i})" aria-label="Página ${i}" ${i === currentPage ? 'aria-current="page"' : ''}>${i}</button>`;
  }
  if (currentPage < total) html += `<button class="page-btn" onclick="changePage(${currentPage + 1})" aria-label="Próxima página"><i class="fas fa-chevron-right"></i></button>`;
  document.getElementById('pagination').innerHTML = html;
}

function changePage(p) {
  currentPage = p;
  renderPage();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==================== NATURES TABLE ====================
function renderNaturesTable() {
  const tbody = document.getElementById('natures-tbody');
  if (!tbody) return;

  const rows = Object.entries(NATURES).map(([key, n]) => {
    const boostText = n.boost ? `<span class="nature-stat-boost">+ ${STAT_LABELS_PT[n.boost] || n.boost}</span>` : '<span class="nature-stat-neutral">—</span>';
    const lowerText = n.lower ? `<span class="nature-stat-lower">− ${STAT_LABELS_PT[n.lower] || n.lower}</span>` : '<span class="nature-stat-neutral">—</span>';
    return `
      <tr data-boost="${n.boost || 'neutral'}" data-lower="${n.lower || 'neutral'}" data-name="${n.name.toLowerCase()} ${n.pt.toLowerCase()}">
        <td><strong>${n.name}</strong></td>
        <td>${n.pt}</td>
        <td>${boostText}</td>
        <td>${lowerText}</td>
        <td><span class="nature-color-dot" style="background:${n.color};color:${n.color}"></span></td>
      </tr>
    `;
  }).join('');

  tbody.innerHTML = rows;
}

function filterNatures(query) {
  const q = query.toLowerCase().trim();
  const rows = document.querySelectorAll('#natures-tbody tr');
  rows.forEach(row => {
    const name = row.dataset.name;
    if (!q || name.includes(q)) {
      row.classList.remove('hidden-row');
    } else {
      row.classList.add('hidden-row');
    }
  });
}

function filterNaturesByStat(stat) {
  document.querySelectorAll('.nature-pill').forEach(p => p.classList.remove('active'));
  document.querySelector(`.nature-pill[data-filter="${stat}"]`)?.classList.add('active');

  const rows = document.querySelectorAll('#natures-tbody tr');
  rows.forEach(row => {
    if (stat === 'all') {
      row.classList.remove('hidden-row');
    } else if (stat === 'neutral') {
      row.classList.toggle('hidden-row', row.dataset.boost !== 'neutral');
    } else {
      row.classList.toggle('hidden-row', row.dataset.boost !== stat);
    }
  });
}

// ==================== MODAL ====================
function openPokemon(id) {
  const p = allPokemon.find(x => x.id === id);
  if (!p) return;
  if (!p.loaded) {
    loadPokemonDetail(p).then(() => showModal(p));
  } else {
    showModal(p);
  }
}

function showModal(p) {
  const sprite = shinyMode ? (p.shinySprite || p.sprite) : p.sprite;
  const typeBadges = p.types.map(t => `<span class="type-badge type-${t}">${t}</span>`).join('');
  const statsHtml = p.stats ? p.stats.map(s => `
    <div class="stat-row">
      <span class="stat-label">${statLabel(s.name)}</span>
      <div class="stat-bar-bg"><div class="stat-bar-fill" style="width:0%;background:${statColor(s.name)}" data-width="${Math.min(s.value / 1.5, 100)}"></div></div>
      <span class="stat-value">${s.value}</span>
    </div>
  `).join('') : '';

  const evoHtml = p.evolution ? `
    <div class="mt-4">
      <h6 style="color:var(--text-secondary);font-size:0.75rem;text-transform:uppercase;letter-spacing:1px;margin-bottom:0.75rem">Evolução</h6>
      <div class="evolution-chain">
        ${p.evolution.map((e, i) => `
          ${i > 0 ? '<span class="evolution-arrow"><i class="fas fa-chevron-right"></i></span>' : ''}
          <div class="evolution-item" onclick="openPokemon(${e.id});closeModalDirect()">
            <img src="${IMG_BASE}/${e.id}.png" alt="${e.name}" loading="lazy">
            <small>${e.name}</small>
          </div>
        `).join('')}
      </div>
    </div>
  ` : '';

  const megaHtml = p.mega && p.megaData ? `
    <div class="mt-4">
      <h6 style="color:var(--text-secondary);font-size:0.75rem;text-transform:uppercase;letter-spacing:1px;margin-bottom:0.75rem">Mega Evolução</h6>
      <div class="d-flex align-items-center gap-3 flex-wrap">
        <img src="${shinyMode ? (p.megaData.shinySprite || p.megaData.sprite) : p.megaData.sprite}" style="width:180px;height:180px;object-fit:contain" onerror="this.style.display='none'" alt="Mega ${p.name}">
        <div>
          <div class="pokemon-name" style="text-transform:capitalize">${p.megaData.name.replace(/-/g, ' ')}</div>
          <div class="pokemon-types">${p.megaData.types.map(t => `<span class="type-badge type-${t}">${t}</span>`).join('')}</div>
        </div>
      </div>
    </div>
  ` : '';

  const natureHtml = p.stats ? generateNatureTips(p.stats) : '';
  const ultraBadge = p.ultraBeast ? `<span class="info-pill" style="background:linear-gradient(135deg,#FF0055,#cc0044);color:#fff;border:none"><i class="fas fa-biohazard"></i> <strong>Ultra Beast</strong></span>` : '';

  const isFav = favorites.includes(p.id);

  document.getElementById('modal-title').innerHTML = `
    <span style="color:var(--text-muted);font-weight:400">#${String(p.id).padStart(4, '0')}</span> ${p.ptName || p.name}
    <button class="pokemon-fav-btn ${isFav ? 'active' : ''}" style="position:static;display:inline-flex;margin-left:0.5rem" onclick="toggleFav(${p.id});this.classList.toggle('active')" aria-label="${isFav ? 'Remover' : 'Adicionar'} favorito">
      <i class="fas fa-heart"></i>
    </button>
  `;
  document.getElementById('modal-body').innerHTML = `
    <div class="text-center mb-4">
      <img class="pokemon-detail-img animate-bounce" src="${sprite}" alt="${p.name}">
      <div class="pokemon-types mt-2">${typeBadges}</div>
    </div>
    <div class="d-flex gap-2 mb-3 flex-wrap">
      <span class="info-pill"><i class="fas fa-ruler-vertical"></i> <strong>${p.height} m</strong></span>
      <span class="info-pill"><i class="fas fa-weight-hanging"></i> <strong>${p.weight} kg</strong></span>
      <span class="info-pill"><i class="fas fa-bolt"></i> <strong>${p.abilities.map(a => a.replace(/-/g, ' ')).join(', ')}</strong></span>
      <span class="info-pill"><i class="fas fa-globe"></i> <strong>Gen ${p.gen}</strong></span>
      ${ultraBadge}
    </div>
    <p style="color:var(--text-secondary);font-size:0.9rem;line-height:1.6">${p.description || 'Descrição não disponível.'}</p>
    <div class="mt-3">
      <h6 style="color:var(--text-secondary);font-size:0.75rem;text-transform:uppercase;letter-spacing:1px;margin-bottom:0.75rem">Status Base</h6>
      ${statsHtml}
    </div>
    <div class="text-center mt-4">
      <button class="cry-btn" onclick="playCry(${p.id})">
        <i class="fas fa-play"></i> Tocar Som
      </button>
    </div>
    ${natureHtml}
    ${evoHtml}
    ${megaHtml}
  `;

  const modal = document.getElementById('pokemon-modal');
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';

  setTimeout(() => {
    modal.querySelectorAll('[data-width]').forEach(bar => {
      bar.style.width = bar.dataset.width + '%';
    });
  }, 150);
}

function closeModal(e) {
  if (e.target === e.currentTarget) closeModalDirect();
}

function closeModalDirect() {
  document.getElementById('pokemon-modal').classList.remove('active');
  document.body.style.overflow = '';
}

function statLabel(name) {
  const labels = {
    'hp': 'HP', 'attack': 'ATK', 'defense': 'DEF',
    'special-attack': 'SPA', 'special-defense': 'SPD', 'speed': 'SPE'
  };
  return labels[name] || name;
}

function statColor(name) {
  const colors = {
    'hp': '#2ecc71', 'attack': '#e74c3c', 'defense': '#e67e22',
    'special-attack': '#3498db', 'special-defense': '#9b59b6', 'speed': '#f1c40f'
  };
  return colors[name] || '#ccc';
}

function generateNatureTips(stats) {
  const sorted = [...stats].sort((a, b) => b.value - a.value);
  const top = sorted.slice(0, 2).map(s => s.name);
  const recommendations = Object.entries(NATURES).filter(([_, n]) => {
    return n.boost && top.includes(n.boost) && (!n.lower || !top.includes(n.lower));
  }).slice(0, 4);

  if (!recommendations.length) return '';

  return `
    <div class="nature-tips-container">
      <div class="nature-tips-title"><i class="fas fa-seedling"></i> Natures Recomendadas</div>
      <div>
        ${recommendations.map(([key, n]) => `
          <span class="nature-tag">
            <strong>${n.pt}</strong>
            ${n.boost ? `<span class="nature-boost">+${statLabel(n.boost)}</span>` : ''}
            ${n.lower ? `<span class="nature-lower">−${statLabel(n.lower)}</span>` : '<span class="nature-neutral">Neutra</span>'}
          </span>
        `).join('')}
      </div>
    </div>
  `;
}

// ==================== FAVORITES ====================
function toggleFav(id) {
  const idx = favorites.indexOf(id);
  if (idx >= 0) {
    favorites.splice(idx, 1);
    showToast('Removido dos favoritos', 'info');
  } else {
    favorites.push(id);
    showToast('Adicionado aos favoritos!', 'success');
  }
  localStorage.setItem('pokedex_favorites', JSON.stringify(favorites));
  updateFavCount();
  if (currentSection() === 'pokedex') renderPage();
  if (currentSection() === 'favorites') renderFavorites();
}

function updateFavCount() {
  const count = favorites.length;
  document.getElementById('fav-count').textContent = count;
  document.getElementById('fav-total').textContent = count;
  const badge = document.getElementById('fav-badge');
  if (badge) badge.style.display = count > 0 ? 'inline-flex' : 'none';
}

function renderFavorites() {
  const grid = document.getElementById('favorites-grid');
  const empty = document.getElementById('favorites-empty');
  const favs = allPokemon.filter(p => favorites.includes(p.id));

  if (!favs.length) {
    grid.innerHTML = '';
    empty.classList.remove('d-none');
    return;
  }
  empty.classList.add('d-none');
  grid.innerHTML = favs.map((p, i) => renderCard(p, i)).join('');
}

function exportFavoritesJSON() {
  const data = favorites.map(id => {
    const p = allPokemon.find(x => x.id === id);
    return p ? { id: p.id, name: p.name, ptName: p.ptName } : { id };
  });
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'pokedex-favoritos.json'; a.click();
  URL.revokeObjectURL(url);
  showToast('Favoritos exportados em JSON!', 'success');
}

function exportFavoritesCSV() {
  const data = favorites.map(id => {
    const p = allPokemon.find(x => x.id === id);
    return p ? `${p.id},${p.name},${p.ptName || ''}` : `${id},,`;
  });
  const csv = 'ID,Nome,Nome PT-BR\n' + data.join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'pokedex-favoritos.csv'; a.click();
  URL.revokeObjectURL(url);
  showToast('Favoritos exportados em CSV!', 'success');
}

function importFavorites() {
  document.getElementById('import-file').click();
}

function handleImportFile(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      let imported = [];
      if (file.name.endsWith('.json')) {
        imported = JSON.parse(e.target.result).map(x => x.id || x);
      } else {
        imported = e.target.result.split('\n').slice(1).map(l => parseInt(l.split(',')[0])).filter(x => !isNaN(x));
      }
      const valid = imported.filter(id => id >= 1 && id <= MAX_POKEMON);
      favorites = [...new Set([...favorites, ...valid])];
      localStorage.setItem('pokedex_favorites', JSON.stringify(favorites));
      updateFavCount();
      showToast(`${valid.length} favoritos importados!`, 'success');
      if (currentSection() === 'favorites') renderFavorites();
    } catch (err) {
      showToast('Erro ao importar arquivo', 'error');
    }
  };
  reader.readAsText(file);
  input.value = '';
}

// ==================== COMPARE ====================
function initCompareSlots() {
  document.getElementById('compare-slot-1').addEventListener('click', () => openCompareSelect(0));
  document.getElementById('compare-slot-2').addEventListener('click', () => openCompareSelect(1));
}

function openCompareSelect(slotIdx) {
  currentCompareSelection = slotIdx;
  const modal = document.getElementById('compare-select-modal');
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
  document.getElementById('compare-modal-search').value = '';
  renderCompareModalSearch('');
}

function closeCompareSelectModal(e) {
  if (e.target === e.currentTarget) closeCompareSelectModalDirect();
}

function closeCompareSelectModalDirect() {
  document.getElementById('compare-select-modal').classList.remove('active');
  document.body.style.overflow = '';
}

function renderCompareModalSearch(query) {
  const grid = document.getElementById('compare-modal-grid');
  const q = query.toLowerCase().trim();
  const items = allPokemon.filter(p => {
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || (p.ptName && p.ptName.toLowerCase().includes(q)) || String(p.id).includes(q);
  }).slice(0, 30);

  grid.innerHTML = items.map(p => `
    <div class="compare-modal-item" onclick="selectComparePokemon(${p.id})">
      <img src="${p.sprite}" alt="${p.name}" loading="lazy" onerror="this.src='${IMG_BASE}/0.png'">
      <div class="name">${p.ptName || p.name}</div>
      <div style="font-size:0.65rem;color:var(--text-muted);margin-top:0.2rem">#${String(p.id).padStart(4,'0')}</div>
    </div>
  `).join('');
}

async function selectComparePokemon(id) {
  const p = allPokemon.find(x => x.id === id);
  if (!p) return;
  if (!p.loaded) await loadPokemonDetail(p);
  compareSlot[currentCompareSelection] = p;
  closeCompareSelectModalDirect();
  updateCompareUI();
}

function updateCompareUI() {
  [0, 1].forEach(idx => {
    const slot = document.getElementById(`compare-slot-${idx + 1}`);
    const placeholder = slot.querySelector('.compare-placeholder');
    const result = slot.querySelector('.compare-result');
    const p = compareSlot[idx];

    if (p) {
      placeholder.classList.add('d-none');
      result.classList.remove('d-none');
      slot.classList.add('filled');
      const sprite = shinyMode ? (p.shinySprite || p.sprite) : p.sprite;
      const typeBadges = p.types.map(t => `<span class="type-badge type-${t}">${t}</span>`).join('');
      const totalStats = p.stats ? p.stats.reduce((sum, s) => sum + s.value, 0) : 0;
      result.innerHTML = `
        <div class="compare-result-pokemon">
          <button class="remove-btn" onclick="event.stopPropagation();clearCompareSlot(${idx})" title="Remover" aria-label="Remover Pokémon">
            <i class="fas fa-times"></i>
          </button>
          <img src="${sprite}" alt="${p.name}">
          <div class="name">${p.ptName || p.name}</div>
          <div class="types">${typeBadges}</div>
          <div style="font-size:0.75rem;color:var(--text-muted);margin-top:0.25rem">
            <strong style="color:var(--text-primary)">Total: ${totalStats}</strong>
          </div>
        </div>
      `;
    } else {
      placeholder.classList.remove('d-none');
      result.classList.add('d-none');
      slot.classList.remove('filled');
    }
  });

  if (compareSlot[0] && compareSlot[1]) {
    runCompare();
  } else {
    document.getElementById('compare-chart').classList.add('d-none');
  }
}

function clearCompareSlot(idx) {
  compareSlot[idx] = null;
  updateCompareUI();
}

function runCompare() {
  const [p1, p2] = compareSlot;
  if (!p1 || !p2) return;
  if (!p1.stats || !p2.stats) {
    showToast('Carregando dados... aguarde!', 'info');
    Promise.all([
      !p1.stats ? loadPokemonDetail(p1) : Promise.resolve(),
      !p2.stats ? loadPokemonDetail(p2) : Promise.resolve()
    ]).then(() => runCompareInternal());
    return;
  }
  runCompareInternal();
}

function runCompareInternal() {
  const [p1, p2] = compareSlot;
  const chart = document.getElementById('compare-chart');
  const statsContainer = document.getElementById('compare-stats');
  const winnerDiv = document.getElementById('compare-winner');

  const statNames = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];
  const labels = { hp: 'HP', attack: 'ATK', defense: 'DEF', 'special-attack': 'SPA', 'special-defense': 'SPD', speed: 'SPE' };

  let p1Wins = 0;
  let p2Wins = 0;

  const rowsHtml = statNames.map(stat => {
    const v1 = p1.stats.find(s => s.name === stat)?.value || 0;
    const v2 = p2.stats.find(s => s.name === stat)?.value || 0;
    const maxVal = Math.max(v1, v2, 1);
    const w1 = Math.round((v1 / maxVal) * 100);
    const w2 = Math.round((v2 / maxVal) * 100);

    if (v1 > v2) p1Wins++;
    else if (v2 > v1) p2Wins++;

    const v1Class = v1 > v2 ? 'compare-stat-winner' : (v1 < v2 ? 'compare-stat-loser' : '');
    const v2Class = v2 > v1 ? 'compare-stat-winner' : (v2 < v1 ? 'compare-stat-loser' : '');

    return `
      <div class="compare-stat-row">
        <div class="compare-stat-value ${v1Class}">${v1}</div>
        <div class="compare-stat-bar-wrapper left">
          <div class="compare-stat-bar"><div class="compare-stat-bar-fill left" style="width:0%" data-width="${w1}"></div></div>
        </div>
        <div class="compare-stat-name">${labels[stat]}</div>
        <div class="compare-stat-bar-wrapper right">
          <div class="compare-stat-bar"><div class="compare-stat-bar-fill right" style="width:0%" data-width="${w2}"></div></div>
        </div>
        <div class="compare-stat-value ${v2Class}">${v2}</div>
      </div>
    `;
  }).join('');

  const total1 = p1.stats.reduce((s, x) => s + x.value, 0);
  const total2 = p2.stats.reduce((s, x) => s + x.value, 0);

  let winnerText = '';
  if (p1Wins > p2Wins) {
    winnerText = `<div class="compare-winner-text"><i class="fas fa-trophy"></i> ${p1.ptName || p1.name} vence!</div>`;
  } else if (p2Wins > p1Wins) {
    winnerText = `<div class="compare-winner-text"><i class="fas fa-trophy"></i> ${p2.ptName || p2.name} vence!</div>`;
  } else {
    winnerText = `<div class="compare-winner-text"><i class="fas fa-handshake"></i> Empate!</div>`;
  }

  statsContainer.innerHTML = rowsHtml;
  winnerDiv.innerHTML = `
    ${winnerText}
    <div class="compare-winner-sub">
      ${p1.ptName || p1.name}: ${total1} total · ${p1Wins} stats vencedores<br>
      ${p2.ptName || p2.name}: ${total2} total · ${p2Wins} stats vencedores
    </div>
  `;

  chart.classList.remove('d-none');

  setTimeout(() => {
    chart.querySelectorAll('[data-width]').forEach(bar => {
      bar.style.width = bar.dataset.width + '%';
    });
  }, 100);

  window.scrollTo({ top: chart.offsetTop - 120, behavior: 'smooth' });
}

// ==================== TOAST ====================
function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  const colors = { success: '#2ecc71', error: '#e74c3c', warning: '#f39c12', info: '#3498db' };
  const toast = document.createElement('div');
  toast.className = 'toast-item';
  toast.style.borderColor = colors[type] || colors.info;
  const icons = { success: 'fa-check-circle', error: 'fa-times-circle', warning: 'fa-exclamation-circle', info: 'fa-info-circle' };
  toast.innerHTML = `<i class="fas ${icons[type]}" style="color:${colors[type]}"></i> ${message}`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// ==================== AUDIO ====================
function playCry(id) {
  const p = allPokemon.find(x => x.id === id);
  if (!p) return;
  if (p.cries) {
    const audio = new Audio(p.cries);
    audio.play().catch(() => fallbackCry(p));
  } else {
    fallbackCry(p);
  }
}

function fallbackCry(p) {
  const name = p.name || p.id;
  const audio = new Audio(`https://play.pokemonshowdown.com/audio/cries/${name}.mp3`);
  audio.play().catch(() => {
    const a2 = new Audio(`https://play.pokemonshowdown.com/audio/cries/${p.id}.mp3`);
    a2.play().catch(() => showToast('Som não disponível', 'warning'));
  });
}

// ==================== NAVIGATION ====================
function showSection(section) {
  document.querySelectorAll('.section-content').forEach(s => s.classList.remove('active'));
  document.getElementById(section + '-section').classList.add('active');
  document.querySelectorAll('.nav-link-custom').forEach(a => a.classList.remove('active'));
  const activeLink = document.querySelector(`a[onclick="showSection('${section}')"]`);
  if (activeLink) activeLink.classList.add('active');

  if (section === 'favorites') renderFavorites();
  if (section === 'pokedex') renderPage();
  if (section === 'compare') updateCompareUI();
  if (section === 'natures') renderNaturesTable();

  // Update URL hash
  window.history.replaceState(null, null, '#' + section);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ==================== QUIZ ====================
let quizState = { mode: null, score: 0, current: 0, questions: [], answer: null };

function startQuiz(mode) {
  quizState = { mode, score: 0, current: 0, questions: [], answer: null };
  const loaded = allPokemon.filter(p => p.loaded);
  if (loaded.length < 20) {
    showToast('Carregue mais Pokémon primeiro! Clique em "Carregar Tudo"', 'warning');
    return;
  }
  const shuffled = [...loaded].sort(() => 0.5 - Math.random());
  quizState.questions = shuffled.slice(0, 10);
  document.getElementById('quiz-start').classList.add('d-none');
  document.getElementById('quiz-game').classList.remove('d-none');
  document.getElementById('quiz-end').classList.add('d-none');
  nextQuestion();
}

function nextQuestion() {
  quizState.current++;
  if (quizState.current > 10) { endQuiz(); return; }
  const q = quizState.questions[quizState.current - 1];
  quizState.answer = q.id;
  document.getElementById('quiz-score').textContent = quizState.score;
  document.getElementById('quiz-current').textContent = quizState.current;
  document.getElementById('quiz-result').innerHTML = '';
  document.getElementById('quiz-next').classList.add('d-none');

  const content = document.getElementById('quiz-content');
  const options = document.getElementById('quiz-options');

  if (quizState.mode === 'name') {
    content.innerHTML = `<img src="${q.sprite}" class="pokemon-detail-img animate-bounce" style="width:200px;height:200px" alt="Quiz">`;
  } else if (quizState.mode === 'shadow') {
    content.innerHTML = `<img src="${q.sprite}" class="pokemon-detail-img quiz-shadow" style="width:200px;height:200px" alt="Sombra">`;
  } else if (quizState.mode === 'cry') {
    content.innerHTML = `
      <button class="cry-btn" onclick="playCry(${q.id})">
        <i class="fas fa-play"></i> Tocar Som
      </button>
      <div class="audio-wave justify-content-center" style="display:flex;margin-top:0.5rem">
        <span></span><span></span><span></span><span></span><span></span>
      </div>`;
    setTimeout(() => playCry(q.id), 500);
  }

  const wrong = allPokemon.filter(p => p.loaded && p.id !== q.id).sort(() => 0.5 - Math.random()).slice(0, 3);
  const opts = [...wrong, q].sort(() => 0.5 - Math.random());
  options.innerHTML = opts.map(o => `
    <button class="quiz-option" onclick="answerQuiz(${o.id}, this)">
      ${o.ptName || o.name}
    </button>
  `).join('');
}

function answerQuiz(id, btn) {
  const buttons = document.querySelectorAll('.quiz-option');
  buttons.forEach(b => {
    b.disabled = true;
    const name = b.textContent.trim();
    const pokemon = allPokemon.find(p => (p.ptName || p.name) === name);
    if (pokemon && pokemon.id === quizState.answer) {
      b.classList.add('correct');
      b.innerHTML += ' <i class="fas fa-check"></i>';
    }
  });

  const isCorrect = id === quizState.answer;
  if (isCorrect) {
    quizState.score++;
    document.getElementById('quiz-result').innerHTML = '<span style="color:#2ecc71;font-weight:700"><i class="fas fa-check-circle"></i> Correto!</span>';
  } else {
    btn.classList.add('wrong');
    btn.innerHTML += ' <i class="fas fa-times"></i>';
    document.getElementById('quiz-result').innerHTML = '<span style="color:#e74c3c;font-weight:700"><i class="fas fa-times-circle"></i> Errado!</span>';
  }
  document.getElementById('quiz-score').textContent = quizState.score;
  document.getElementById('quiz-next').classList.remove('d-none');
}

function endQuiz() {
  document.getElementById('quiz-game').classList.add('d-none');
  document.getElementById('quiz-end').classList.remove('d-none');
  document.getElementById('final-score').textContent = quizState.score;
}

function resetQuiz() {
  document.getElementById('quiz-start').classList.remove('d-none');
  document.getElementById('quiz-game').classList.add('d-none');
  document.getElementById('quiz-end').classList.add('d-none');
}

// ==================== KEYBOARD NAVIGATION ====================
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    closeModalDirect();
    closeCompareSelectModalDirect();
  }
});
