'use strict';
// Plain browser script. All server data is written with textContent (never innerHTML).

const $ = (id) => document.getElementById(id);
let token = sessionStorage.getItem('ppg.token');
let me = null;
let currentOrg = null;
let currentUnit = null;
let approved = { countries: [], formats: [] }; // chosen from, never typed (D-068)
let visit = 0; // counts the user's moves between screens

async function api(method, path, body) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const res = await fetch(path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && path !== '/api/login') signOutLocally();
    const error = new Error(data?.error?.message ?? `Request failed (${res.status})`);
    error.status = res.status;
    error.code = data?.error?.code;
    throw error;
  }
  return data;
}

/**
 * Loads the data of the screen the user asked for. Returns null when the user has moved on
 * since, so a late answer never replaces a newer screen or shows records after signing out.
 */
async function load(path) {
  const mine = ++visit;
  try {
    const data = await api('GET', path);
    if (mine !== visit) return null;
    say(''); // a message belongs to the screen it was shown on
    return data;
  } catch (e) {
    // 401: the session ended, which itself moved the user to the sign-in screen.
    if (mine === visit || e.status === 401) throw e;
    return null;
  }
}

function show(viewId) {
  for (const id of ['login-view', 'orgs-view', 'country-view', 'units-view', 'unit-view']) $(id).hidden = id !== viewId;
}

function say(text, isError = false) {
  const el = $('message');
  el.textContent = text;
  el.className = isError ? 'error' : 'ok';
}

function signOutLocally() {
  visit++;
  token = null;
  me = null;
  sessionStorage.removeItem('ppg.token');
  $('session').hidden = true;
  show('login-view');
}

async function start() {
  if (!token) return show('login-view');
  try {
    me = (await api('GET', '/api/me')).user;
    $('who').textContent = `${me.displayName} <${me.email}>${me.isPlatformAdmin ? ' · platform admin' : ''}`;
    $('session').hidden = false;
    approved = await api('GET', '/api/code-formats');
    fillSelect('org-country', [{ value: '', text: 'Choose a country' }, ...countryOptions()]);
    offerFormats('org-country', 'org-format');
    await showOrganizations();
  } catch {
    signOutLocally();
  }
}

function fillSelect(id, options) {
  $(id).replaceChildren(
    ...options.map(({ value, text }) => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = text;
      return option;
    }),
  );
}

const countryOptions = () => approved.countries.map((c) => ({ value: c.code, text: c.name }));
const formatsFor = (country) => approved.formats.filter((f) => f.country === country);

/** Offers the formats approved for the chosen country. None is chosen automatically. */
function offerFormats(countryId, formatId) {
  const creating = formatId === 'org-format'; // a new organization without a format must be chosen on purpose
  fillSelect(formatId, [
    { value: '', text: creating ? 'Choose a code format' : 'Not set: FCPs cannot be added yet' },
    ...formatsFor($(countryId).value).map((f) => ({ value: f.id, text: `${f.name}: ${f.rule}` })),
    ...(creating ? [{ value: 'none', text: 'This organization does not use an approved format: FCPs cannot be added until one is set' }] : []),
  ]);
}

const countryName = (org) => approved.countries.find((c) => c.code === org.country)?.name ?? org.country ?? 'country not set';
const formatOf = (org) => approved.formats.find((f) => f.id === org.codeFormat);
// On PostgreSQL the server does not say when an FCP was created (D-098).
const createdText = (unit) => (unit.createdAt ? new Date(unit.createdAt).toLocaleString() : '—');

async function showOrganizations() {
  const data = await load('/api/organizations');
  if (!data) return;
  const { organizations } = data;
  const list = $('org-list');
  list.replaceChildren();
  for (const org of organizations) {
    const li = document.createElement('li');
    const open = document.createElement('button');
    open.type = 'button';
    open.textContent = org.name;
    open.disabled = org.myRole === null;
    if (org.myRole === null) open.title = 'Platform administrators see organization names only, not their records';
    open.addEventListener('click', () => showUnits(org).catch((e) => say(e.message, true)));
    const role = document.createElement('span');
    role.className = 'role';
    role.textContent = org.myRole === 'org_admin' ? 'organization admin' : org.myRole === 'member' ? 'member' : 'not a member';
    const country = document.createElement('span');
    country.className = 'role';
    country.textContent = `· ${countryName(org)} · ${formatOf(org)?.name ?? 'no FCP code format'}`;
    li.append(open, ' ', role, ' ', country);
    // Only for convenience: the server decides who may set the values, and only once.
    if (me.isPlatformAdmin && (!org.country || (!org.codeFormat && formatsFor(org.country).length > 0))) {
      const set = document.createElement('button');
      set.type = 'button';
      set.textContent = 'Set country and code format';
      set.addEventListener('click', () => showCountry(org));
      li.append(' ', set);
    }
    list.append(li);
  }
  $('org-empty').hidden = organizations.length > 0;
  $('org-form').hidden = !me.isPlatformAdmin;
  show('orgs-view');
}

function showCountry(org) {
  visit++;
  say('');
  currentOrg = org;
  $('country-title').textContent = `Country and code format: ${org.name}`;
  $('country-form').reset();
  // A country that is already set is the only choice left.
  fillSelect('set-country', org.country ? countryOptions().filter((c) => c.value === org.country) : [{ value: '', text: 'Choose a country' }, ...countryOptions()]);
  $('set-country').value = org.country ?? '';
  offerFormats('set-country', 'set-format');
  show('country-view');
}

async function showUnits(org) {
  const data = await load(`/api/organizations/${encodeURIComponent(org.id)}/units`);
  if (!data) return;
  const { units } = data;
  currentOrg = org;
  $('units-title').textContent = `${org.name} — FCPs / branches`;
  const rows = $('unit-rows');
  rows.replaceChildren();
  for (const unit of units) {
    const tr = document.createElement('tr');
    // A real button, so the keyboard works too. Its click also reaches the row.
    const open = document.createElement('button');
    open.type = 'button';
    open.textContent = unit.name;
    for (const value of [open, unit.code ?? '—', createdText(unit)]) {
      const td = document.createElement('td');
      if (value === open) td.append(open);
      else td.textContent = value;
      tr.append(td);
    }
    tr.addEventListener('click', () => showUnit(org, unit.id).catch((e) => say(e.message, true)));
    rows.append(tr);
  }
  $('units-empty').hidden = units.length > 0;
  const format = formatOf(org);
  $('units-format').textContent = format
    ? `${countryName(org)} · FCP code: ${format.rule}, for example ${format.example}`
    : `${countryName(org)} · New FCPs cannot be added until a platform administrator sets an approved FCP code format.`;
  // Only for convenience: the server checks the same rule.
  if (format) {
    $('unit-new-code').pattern = format.pattern;
    $('unit-new-code').title = `The FCP code is ${format.rule}, for example ${format.example}, with no spaces before or after it. Do not enter a child code.`;
  }
  $('unit-form').hidden = org.myRole !== 'org_admin' || !format;
  show('units-view');
}

async function showUnit(org, unitId) {
  const data = await load(`/api/organizations/${encodeURIComponent(org.id)}/units/${encodeURIComponent(unitId)}`);
  if (!data) return;
  const { unit } = data;
  currentUnit = unit;
  $('unit-title').textContent = unit.name;
  $('unit-organization').textContent = org.name;
  $('unit-code').textContent = unit.code ?? '—';
  $('unit-created').textContent = createdText(unit);
  // Only for convenience: the server decides who may correct a name.
  $('unit-name-form').hidden = org.myRole !== 'org_admin';
  $('unit-name-form').reset();
  $('unit-new-name').value = unit.name;
  show('unit-view');
}

$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    const result = await api('POST', '/api/login', { email: form.get('email'), password: form.get('password') });
    token = result.token;
    sessionStorage.setItem('ppg.token', token);
    event.target.reset();
    say('');
    await start();
  } catch (e) {
    say(e.message, true);
  }
});

// This device always forgets the session. The message says only what is known about the
// server: "Signed out." needs its confirmation (D-054).
$('logout').addEventListener('click', async () => {
  let message = 'Signed out.';
  let isError = false;
  try {
    await api('POST', '/api/logout');
  } catch (e) {
    if (e.status === 401) {
      message = 'Your session had already ended. You are signed out.';
    } else {
      isError = true;
      const thisDevice = 'You are signed out on this device, but the server did not confirm it.';
      message =
        e.code === 'logout_audit_failed'
          ? e.message
          : e.code === 'service_stopped' || e.message.startsWith('Your session may still be open')
            ? `${thisDevice} ${e.message} Error code: ${e.code}.`
            : `${thisDevice} Your session may stay open on the server until it expires.`;
    }
  }
  signOutLocally();
  say(message, isError);
});

$('org-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    await api('POST', '/api/organizations', {
      name: form.get('name'),
      adminEmail: form.get('adminEmail'),
      country: form.get('country'),
      codeFormat: form.get('codeFormat') === 'none' ? null : form.get('codeFormat'),
    });
    event.target.reset();
    offerFormats('org-country', 'org-format');
    await showOrganizations();
    say('Organization created.');
  } catch (e) {
    say(e.message, true);
  }
});

$('country-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const org = currentOrg;
  const mine = visit;
  try {
    await api('POST', `/api/organizations/${encodeURIComponent(org.id)}/country-and-format`, {
      country: form.get('country'),
      codeFormat: form.get('codeFormat'),
      reason: form.get('reason'),
      confirmName: form.get('confirmName'),
    });
    if (mine === visit) await showOrganizations();
    say('Country and code format saved.');
  } catch (e) {
    say(e.message, true);
  }
});

for (const [country, format] of [['org-country', 'org-format'], ['set-country', 'set-format']]) {
  $(country).addEventListener('change', () => offerFormats(country, format));
}

$('unit-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const org = currentOrg;
  const mine = visit;
  try {
    await api('POST', `/api/organizations/${encodeURIComponent(org.id)}/units`, { name: form.get('name'), code: form.get('code') });
    event.target.reset();
    if (mine === visit) await showUnits(org);
    say('FCP / branch added.');
  } catch (e) {
    say(e.message, true);
  }
});

$('unit-name-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const org = currentOrg;
  const unit = currentUnit;
  const mine = visit;
  try {
    const path = `/api/organizations/${encodeURIComponent(org.id)}/units/${encodeURIComponent(unit.id)}`;
    await api('PATCH', path, { name: form.get('name'), reason: form.get('reason') });
    if (mine === visit) await showUnit(org, unit.id);
    say('FCP name corrected.');
  } catch (e) {
    say(e.message, true);
  }
});

for (const id of ['back', 'country-back']) $(id).addEventListener('click', () => showOrganizations().catch((e) => say(e.message, true)));
$('unit-back').addEventListener('click', () => showUnits(currentOrg).catch((e) => say(e.message, true)));

start();
