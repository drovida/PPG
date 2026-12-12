'use strict';
// Plain browser script. All server data is written with textContent (never innerHTML).

const $ = (id) => document.getElementById(id);
let token = sessionStorage.getItem('ppg.token');
let me = null;
let currentOrg = null;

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

function show(viewId) {
  for (const id of ['login-view', 'orgs-view', 'units-view']) $(id).hidden = id !== viewId;
}

function say(text, isError = false) {
  const el = $('message');
  el.textContent = text;
  el.className = isError ? 'error' : 'ok';
}

function signOutLocally() {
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
    await showOrganizations();
  } catch {
    signOutLocally();
  }
}

async function showOrganizations() {
  currentOrg = null;
  const { organizations } = await api('GET', '/api/organizations');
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
    li.append(open, ' ', role);
    list.append(li);
  }
  $('org-empty').hidden = organizations.length > 0;
  $('org-form').hidden = !me.isPlatformAdmin;
  show('orgs-view');
}

async function showUnits(org) {
  currentOrg = org;
  $('units-title').textContent = `${org.name} — FCPs / branches`;
  const { units } = await api('GET', `/api/organizations/${encodeURIComponent(org.id)}/units`);
  const rows = $('unit-rows');
  rows.replaceChildren();
  for (const unit of units) {
    const tr = document.createElement('tr');
    for (const value of [unit.name, unit.code ?? '—', new Date(unit.createdAt).toLocaleString()]) {
      const td = document.createElement('td');
      td.textContent = value;
      tr.append(td);
    }
    rows.append(tr);
  }
  $('units-empty').hidden = units.length > 0;
  $('unit-form').hidden = org.myRole !== 'org_admin';
  show('units-view');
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
      message =
        e.code === 'logout_audit_failed'
          ? e.message
          : 'You are signed out on this device, but the server did not confirm it. Your session may stay open on the server until it expires.';
    }
  }
  signOutLocally();
  say(message, isError);
});

$('org-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  try {
    await api('POST', '/api/organizations', { name: form.get('name'), adminEmail: form.get('adminEmail') });
    event.target.reset();
    say('Organization created.');
    await showOrganizations();
  } catch (e) {
    say(e.message, true);
  }
});

$('unit-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = new FormData(event.target);
  const body = { name: form.get('name') };
  const code = String(form.get('code') ?? '').trim();
  if (code) body.code = code;
  try {
    await api('POST', `/api/organizations/${encodeURIComponent(currentOrg.id)}/units`, body);
    event.target.reset();
    say('FCP / branch added.');
    await showUnits(currentOrg);
  } catch (e) {
    say(e.message, true);
  }
});

$('back').addEventListener('click', () => showOrganizations().catch((e) => say(e.message, true)));

start();
