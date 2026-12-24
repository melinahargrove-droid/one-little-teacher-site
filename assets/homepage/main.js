'use strict';
const menu = document.querySelector('.menu');
const navigation = document.querySelector('#navigation');
menu.addEventListener('click', () => {
 const open = menu.getAttribute('aria-expanded') !== 'true';
 menu.setAttribute('aria-expanded', String(open)); navigation.classList.toggle('open', open);
});
navigation.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
 menu.setAttribute('aria-expanded', 'false'); navigation.classList.remove('open');
}));
const cards = [...document.querySelectorAll('.card')];
const grid = cards[0]?.parentElement;
const query = document.querySelector('#query');
const filters = [...document.querySelectorAll('[data-filter]')];
const facets = [...document.querySelectorAll('[data-facet]')];
const sort = document.querySelector('#sort-games');
const facetAttrs = {theme:'data-theme',season:'data-season',topic:'data-topic',skill:'data-learning-skill'};
const featuredHomepage = document.body.dataset.homeFeatured === 'true';
let filter = 'all';
const supplementBrowser = createSupplementBrowser(cards,document.querySelector('#catalog-filters'));
function normalize(s) { return s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘]/g,"'").toLowerCase(); }
function featuredLimit() {
 return window.matchMedia('(min-width:1100px)').matches ? 4 : window.matchMedia('(min-width:760px)').matches ? 3 : window.matchMedia('(min-width:480px)').matches ? 2 : 1;
}
// Default ordering follows the season; explicit sorts still win.
function featuredSeasonRank(card, month = new Date().getMonth(), day = new Date().getDate()) {
 const tokens = [...(card.dataset.season || '').split('|'), ...(card.dataset.theme || '').split('|')];
 const has = v => tokens.includes(v);
 const christmas = has('christmas');
 if (month === 11 && day <= 25 && christmas) return 0;
 const seasons = ['winter','winter','spring','spring','spring','summer','summer','summer','fall','fall','fall','winter'];
 const active = seasons[month];
 if (has(active) && !christmas) return 1;
 if (!christmas && !['fall','winter','spring','summer'].some(has)) return 2;
 return 3;
}
function updateResults() {
 const words = normalize(query.value).trim().split(/\s+/).filter(Boolean);
 const matches = cards.filter(card => (filter === 'all' || card.dataset.price === filter)
  && (supplementBrowser ? supplementBrowser.matches(card,words) : words.every(word => normalize(card.dataset.search).includes(word)))
  && facets.every(select => !select.value || (card.getAttribute(facetAttrs[select.dataset.facet]) || '').split('|').includes(select.value)));
 const ordered = [...cards];
 if (sort?.value === 'recommended') ordered.sort((a,b)=>featuredSeasonRank(a)-featuredSeasonRank(b));
 const byTitle = (a,b) => a.querySelector('h3').textContent.localeCompare(b.querySelector('h3').textContent);
 if (sort?.value === 'title') ordered.sort(byTitle);
 if (sort?.value === 'free') ordered.sort((a,b) => Number(a.dataset.price !== 'free') - Number(b.dataset.price !== 'free') || byTitle(a,b));
 const shown = featuredHomepage ? matches.slice(0,featuredLimit()) : matches;
 ordered.forEach(card => { card.hidden = !shown.includes(card); grid.appendChild(card); });
 document.documentElement.dataset.featuredReady = 'true';
 document.querySelector('#result-count').textContent = featuredHomepage
  ? (words.length ? 'Showing ' + shown.length + ' of ' + matches.length + ' matching games' : 'There’s more to explore! Browse all 17 games on our Games page.')
  : matches.length + (matches.length === 1 ? ' game' : ' games');
 document.querySelector('#no-results').hidden = matches.length !== 0;
 filters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === filter)));
}
if (featuredHomepage) window.addEventListener('resize', updateResults);
document.querySelector('.search').addEventListener('submit',event => { event.preventDefault(); updateResults(); document.querySelector('#games').scrollIntoView(); });
query.addEventListener('input',updateResults);
filters.forEach(button => button.addEventListener('click',() => { filter=button.dataset.filter; updateResults(); }));
facets.forEach(select => select.addEventListener('change',updateResults));
sort?.addEventListener('change',updateResults);
document.querySelector('#clear-search')?.addEventListener('click',() => {
 query.value=''; filter='all'; facets.forEach(select=>{select.value='';}); if(sort)sort.value='recommended'; supplementBrowser?.clear(); updateResults();
});
query.value = new URLSearchParams(location.search).get('q') || '';
updateResults();

// A group is a suggested connection, independent of the publisher.
// Add groups here for other programs, units or weeks. Reuse a title across
// groups if helpful. Match an existing product slug or its exact card heading.
// The registry never creates, prices, or publishes a product.
function createSupplementBrowser(cards, panel) {
 const groups = [
  {
   curriculum: 'Mississippi Beginnings', short: 'MB',
   unit: 4, week: 1, theme: 'The World of Color',
   games: [
    'Robby Forgot His Dance!',
    'The Scarf That Ate the School',
    'Tiptoe Past the Giant',
    'Cannonball, Hippos!',
    'The Dragon’s Hiccup Diner',
    'The Last Sound Bus',
    'Slime Time Rhymes',
    'The Sneaky Sign Painter',
    'Eddie’s Runaway Sandwich',
    'The Button Bandit',
    'Light Up the Dance Floor',
    'The Hamper That Says NO!',
    'The Case of the Mystery Shirt',
    'Wait! You Forgot to Wash It!',
    'Will It Stay or Wash Away?',
    'The Super Shirt Shop'
   ]
  }
 ];

 if (!panel) return null;
 const slug = text => normalize(text).replace(/'/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const links = new Map();
 const visible = new Set();
 const byGame = new Map();
 for (const group of groups) {
  group.id = slug(group.curriculum);
  group.label = group.curriculum + ' · Unit ' + group.unit + ' · Week ' + group.week;
  group.terms = normalize([group.label, group.theme, group.short, 'supplement supplements supplemental materials',
   'u'+group.unit+'w'+group.week, 'u'+group.unit, 'w'+group.week, 'unit'+group.unit, 'week'+group.week
  ].join(' '));
  for (const name of group.games) {
   const key = slug(name);
   if (!byGame.has(key)) byGame.set(key, new Set());
   byGame.get(key).add(group);
  }
 }
 for (const card of cards) {
  const heading = card.querySelector('h3');
  const anchor = card.querySelector('a[href]');
  if (!heading || !anchor) continue;
  const product = anchor.pathname.split('/').filter(Boolean).pop() || '';
  const matches = new Set([...(byGame.get(slug(product.replace(/\.html?$/i,''))) || []),
   ...(byGame.get(slug(heading.textContent)) || [])]);
  if (!matches.size) continue;
  const labels = document.createElement('span');
  labels.className = 'supplement-labels';
  for (const group of matches) {
   visible.add(group);
   const badge = document.createElement('span');
   badge.textContent = group.label;
   const note = document.createElement('small');
   note.textContent = 'Supplement';
   badge.prepend(note);
   labels.append(badge);
  }
  heading.after(labels);
  links.set(card,[...matches]);
 }
 // Keep the current experience if no matching cards have been published.
 if (!visible.size) return null;

 const box = document.createElement('div');
 box.className = 'supplement-panel';
 const intro = document.createElement('p');
 intro.textContent = 'Supplemental games by curriculum';
 const selects = document.createElement('div');
 selects.className = 'catalog-filter-grid';
 box.append(intro, selects);
 panel.append(box);

 const choices = {};
 for (const key of ['curriculum','unit','week']) {
  const label = document.createElement('label');
  const title = document.createElement('span');
  title.textContent = key[0].toUpperCase()+key.slice(1);
  const select = document.createElement('select');
  select.id = 'filter-'+key;
  select.setAttribute('aria-controls','catalog-grid');
  label.htmlFor = select.id;
  label.append(title,select);
  selects.append(label);
  choices[key] = select;
 }
 const {curriculum,unit,week} = choices;
 const unique = list => [...new Set(list)].sort((a,b)=>a-b);
 const programs = [...new Map([...visible].map(group=>[group.id,group.curriculum]))]
  .sort((a,b)=>a[1].localeCompare(b[1]));
 function setOptions(select,all,entries,value) {
  select.replaceChildren(new Option(all, ''));
  entries.forEach(([id,text])=>select.add(new Option(text,id)));
  select.value = value || '';
  if (select.selectedIndex < 0) select.selectedIndex = 0;
 }
 function updateUnits(value) {
  const list = [...visible].filter(group=>group.id===curriculum.value);
  setOptions(unit,'All units',unique(list.map(g=>g.unit)).map(n=>[n,'Unit '+n]),value);
  unit.disabled = !curriculum.value;
 }
 function updateWeeks(value) {
  const list = [...visible].filter(g=>g.id===curriculum.value && String(g.unit)===unit.value);
  setOptions(week,'All weeks',unique(list.map(g=>g.week)).map(n=>[n,'Week '+n]),value);
  week.disabled = !curriculum.value || !unit.value;
 }
 const initial = new URLSearchParams(location.search);
 setOptions(curriculum,'All curricula',programs,initial.get('curriculum'));
 updateUnits(initial.get('unit'));
 updateWeeks(initial.get('week'));
 function syncLocation() {
  const url = new URL(location.href);
  for (const [key,select] of Object.entries(choices)) {
   if (select.value) url.searchParams.set(key,select.value);
   else url.searchParams.delete(key);
  }
  if (query.value) url.searchParams.set('q',query.value);
  else url.searchParams.delete('q');
  if (/^https?:$/.test(url.protocol)) history.replaceState(history.state,'',url);
 }
 for (const item of Object.values(choices)) {
  item.addEventListener('change',()=>{
   if (item===curriculum) updateUnits();
   if (item!==week) updateWeeks();
   updateResults();
   syncLocation();
  });
 }
 function clear() {
  curriculum.value='';
  updateUnits();
  updateWeeks();
  syncLocation();
 }
 function matches(card,words) {
  const programs = links.get(card);
  const base = normalize(card.dataset.search || '');
  if (!programs) return !curriculum.value && words.every(word=>base.includes(word));
  const title = normalize(card.querySelector('h3').textContent);
  // Treat complete unit/week requests as numbers, so Week 1 excludes Week 10.
  const queryParts = words.join(' ').replace(/\b(u(?:nit)?\s*\d+)\s*[-/]?\s*(w(?:eek)?\s*\d+)\b/g,'$1 $2');
  const unitTerm = queryParts.match(/\bu(?:nit)?\s*(\d+)\b/);
  const weekTerm = queryParts.match(/\bw(?:eek)?\s*(\d+)\b/);
  const terms = queryParts.replace(/\b(?:u(?:nit)?|w(?:eek)?)\s*\d+\b/g,' ')
    .replace(/[·,./-]+/g,' ').split(/\s+/).filter(Boolean);
  // All fields must come from the SAME unit/week connection.
  return programs.some(g=>
   (!curriculum.value || curriculum.value===g.id)
   && (!unit.value || unit.value===String(g.unit))
   && (!week.value || week.value===String(g.week))
   && (!unitTerm || +unitTerm[1]===g.unit)
   && (!weekTerm || +weekTerm[1]===g.week)
   && terms.every(word=>base.includes(word) || title.includes(word) || g.terms.includes(word))
  );
 }
 return {clear,matches};
}
