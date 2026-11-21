const TOKEN_KEY = 'adminToken';
let currentSection = 'dashboard';
let editingId = null;

function getToken() { return sessionStorage.getItem(TOKEN_KEY); }

async function api(url, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(url, { ...options, headers });
  if (res.status === 401) { sessionStorage.removeItem(TOKEN_KEY); window.location.href = '/admin/index.html'; return; }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

function showToast(msg, type = 'success') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = `toast ${type}`;
  setTimeout(() => t.classList.add('show'), 10);
  setTimeout(() => t.classList.remove('show'), 3000);
}

function openModal(title, bodyHtml, footerHtml = '') {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = bodyHtml;
  document.getElementById('modal-footer').innerHTML = footerHtml;
  document.getElementById('modal-overlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
  editingId = null;
}

document.getElementById('modal-overlay').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

if (!getToken()) { window.location.href = '/admin/index.html'; }

const SECTIONS = {
  dashboard: { title: 'Dashboard', render: renderDashboard },
  team: { title: 'Team Members', api: '/api/team', columns: ['Name','Role','Bio','Order','Actions'], render: renderTable, form: teamForm, getData: teamData },
  events: { title: 'Events', api: '/api/events', columns: ['Title','Type','Date','Category','Actions'], render: renderTable, form: eventForm, getData: eventData },
  blog: { title: 'Blog Posts', api: '/api/blog', columns: ['Title','Category','Date','Tags','Actions'], render: renderTable, form: blogForm, getData: blogData },
  research: { title: 'Research Papers', api: '/api/research', columns: ['Title','Venue','Authors','Actions'], render: renderTable, form: researchForm, getData: researchData },
  books: { title: 'Books', api: '/api/books', columns: ['Title','Author','Actions'], render: renderTable, form: bookForm, getData: bookData },
  apps: { title: 'Apps', api: '/api/apps', columns: ['Title','URL','Actions'], render: renderTable, form: appForm, getData: appData },
  stats: { title: 'Impact Stats', api: '/api/stats', columns: ['Value','Label','Order','Actions'], render: renderTable, form: statForm, getData: statData },
  positions: { title: 'Open Positions', api: '/api/positions', columns: ['Title','Description','Order','Actions'], render: renderTable, form: positionForm, getData: positionData },
  values: { title: 'Core Values', api: '/api/values', columns: ['Title','Description','Order','Actions'], render: renderTable, form: valueForm, getData: valueData },
  contacts: { title: 'Contact Messages', api: '/api/contact', columns: ['Name','Email','Message','Date','Actions'], render: renderTable, readOnly: true },
  newsletter: { title: 'Newsletter Subscribers', api: '/api/newsletter', columns: ['Email','Date Subscribed','Actions'], render: renderTable, readOnly: true },
  people: { title: 'People', render: renderPeople, readOnly: true },
  settings: { title: 'Settings', render: renderSettings }
};

document.getElementById('sidebar-nav').addEventListener('click', (e) => {
  const link = e.target.closest('a[data-section]');
  if (!link) return;
  e.preventDefault();
  if (link.id === 'logout-link') return;
  switchSection(link.dataset.section);
});

document.getElementById('logout-link')?.addEventListener('click', (e) => {
  e.preventDefault();
  sessionStorage.removeItem(TOKEN_KEY);
  window.location.href = '/admin/index.html';
});

function switchSection(section) {
  currentSection = section;
  document.querySelectorAll('.sidebar-nav a').forEach(a => a.classList.remove('active'));
  const link = document.querySelector(`[data-section="${section}"]`);
  if (link) link.classList.add('active');
  const config = SECTIONS[section];
  if (!config) return;
  document.getElementById('section-title').textContent = config.title;
  const actions = document.getElementById('section-actions');
  actions.innerHTML = '';
  if (!config.readOnly && config.form) {
    const btn = document.createElement('button');
    btn.className = 'btn btn-primary btn-sm';
    btn.innerHTML = '+ Add New';
    btn.onclick = () => showAddForm(section);
    actions.appendChild(btn);
  }
  config.render(section);
}

document.addEventListener('DOMContentLoaded', () => switchSection('dashboard'));

function tableFromData(data, columns, section, readOnly) {
  if (!data || data.length === 0) {
    return '<div class="empty-state"><strong>No entries yet</strong><p>Click "+ Add New" to create one.</p></div>';
  }
  let html = '<div class="card"><div class="card-body"><table><thead><tr>';
  columns.forEach(c => { html += `<th>${c}</th>`; });
  html += '</tr></thead><tbody>';
  data.forEach(item => {
    html += '<tr>';
    columns.forEach((c, i) => {
      if (c === 'Actions') {
        html += '<td class="actions">';
        if (!readOnly) html += `<button class="btn btn-sm btn-secondary" onclick="showEditForm('${section}',${item.id})">Edit</button>`;
        html += `<button class="btn btn-sm btn-danger" onclick="deleteItem('${section}',${item.id})">Delete</button>`;
        html += '</td>';
      } else {
        const key = mapColumnToKey(c, section);
        let val = item[key] || '';
        if (key === 'type') val = `<span class="badge badge-${val}">${val}</span>`;
        if (val.length > 80) val = val.substring(0, 80) + '&hellip;';
        html += `<td>${val}</td>`;
      }
    });
    html += '</tr>';
  });
  html += '</tbody></table></div></div>';
  return html;
}

function mapColumnToKey(col, section) {
  const map = {
    'Name': 'name', 'Role': 'role', 'Bio': 'bio', 'Order': 'displayOrder',
    'Title': 'title', 'Type': 'type', 'Date': 'date', 'Category': 'category',
    'Tags': 'tags', 'Venue': 'venue', 'Authors': 'authors', 'Author': 'author',
    'URL': 'url', 'Value': 'value', 'Label': 'label', 'Description': 'description',
    'Email': 'email', 'Date Subscribed': 'createdAt', 'Message': 'message',
    'Name(combined)': 'firstName'
  };
  if (col === 'Name' && section === 'contacts') return 'firstName';
  return map[col] || col.toLowerCase();
}

async function renderTable(section) {
  const config = SECTIONS[section];
  try {
    const data = await api(config.api);
    const content = document.getElementById('section-content');
    content.innerHTML = tableFromData(data, config.columns, section, config.readOnly);
  } catch (err) {
    document.getElementById('section-content').innerHTML = `<div class="empty-state"><p style="color:#ea4335">Error: ${err.message}</p></div>`;
  }
}

/* --- People (consolidated view of everyone registered anywhere on the site) --- */
const PEOPLE_SOURCES = [
  {
    source: 'contacts', api: '/api/contact', label: 'Contact Form',
    name: c => `${c.firstName || ''} ${c.lastName || ''}`.trim(),
    email: c => c.email, detail: c => c.message || '', date: c => c.createdAt
  },
  {
    source: 'newsletter', api: '/api/newsletter', label: 'Newsletter',
    name: () => '—',
    email: n => n.email, detail: () => 'Subscribed to newsletter', date: n => n.createdAt
  }
];

async function renderPeople() {
  const content = document.getElementById('section-content');
  content.innerHTML = '<div class="empty-state"><p>Loading…</p></div>';
  try {
    const results = await Promise.all(PEOPLE_SOURCES.map(src => api(src.api)));
    const people = [];
    results.forEach((rows, i) => {
      const src = PEOPLE_SOURCES[i];
      rows.forEach(row => people.push({
        id: row.id, source: src.source, label: src.label,
        name: src.name(row), email: src.email(row), detail: src.detail(row), date: src.date(row)
      }));
    });
    people.sort((a, b) => new Date(b.date) - new Date(a.date));

    let html = `
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:16px;margin-bottom:24px">
        ${PEOPLE_SOURCES.map((src, i) => `
          <div class="card"><div class="card-body" style="text-align:center;padding:20px">
            <div style="font-size:28px;font-weight:700;color:var(--primary)">${results[i].length}</div>
            <div style="font-size:13px;color:var(--text-muted);margin-top:4px">${src.label}</div>
          </div></div>
        `).join('')}
        <div class="card"><div class="card-body" style="text-align:center;padding:20px">
          <div style="font-size:28px;font-weight:700;color:var(--primary)">${people.length}</div>
          <div style="font-size:13px;color:var(--text-muted);margin-top:4px">Total People</div>
        </div></div>
      </div>
    `;

    if (!people.length) {
      html += '<div class="empty-state"><strong>No registrations yet</strong><p>Contact form and newsletter sign-ups will appear here.</p></div>';
    } else {
      html += '<div class="card"><div class="card-body"><table><thead><tr><th>Source</th><th>Name</th><th>Email</th><th>Detail</th><th>Date</th><th>Actions</th></tr></thead><tbody>';
      people.forEach(p => {
        let detail = escapeHtml(p.detail);
        if (detail.length > 80) detail = detail.substring(0, 80) + '&hellip;';
        html += `<tr>
          <td><span class="badge">${escapeHtml(p.label)}</span></td>
          <td>${escapeHtml(p.name)}</td>
          <td>${escapeHtml(p.email || '')}</td>
          <td>${detail}</td>
          <td>${escapeHtml(p.date || '')}</td>
          <td class="actions"><button class="btn btn-sm btn-danger" onclick="deletePerson('${p.source}','${p.id}')">Delete</button></td>
        </tr>`;
      });
      html += '</tbody></table></div></div>';
    }
    content.innerHTML = html;
  } catch (err) {
    content.innerHTML = `<div class="empty-state"><p style="color:#ea4335">Error: ${err.message}</p></div>`;
  }
}

async function deletePerson(source, id) {
  if (!confirm('Delete this entry?')) return;
  const src = PEOPLE_SOURCES.find(s => s.source === source);
  try {
    await api(`${src.api}/${id}`, { method: 'DELETE' });
    showToast('Deleted successfully');
    renderPeople();
  } catch (err) { showToast(err.message, 'error'); }
}

async function showAddForm(section) {
  editingId = null;
  const config = SECTIONS[section];
  openModal(`Add ${config.title.slice(0,-1)}`, config.form(null), `
    <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
    <button class="btn btn-primary" onclick="saveItem('${section}')">Save</button>
  `);
}

async function showEditForm(section, id) {
  editingId = id;
  const config = SECTIONS[section];
  try {
    const item = await api(`${config.api}/${id}`);
    openModal(`Edit ${config.title.slice(0,-1)}`, config.form(item), `
      <button class="btn btn-secondary" onclick="closeModal()">Cancel</button>
      <button class="btn btn-primary" onclick="saveItem('${section}')">Update</button>
    `);
  } catch (err) { showToast(err.message, 'error'); }
}

async function saveItem(section) {
  const config = SECTIONS[section];
  const data = config.getData();
  if (!data) return;
  try {
    if (editingId) {
      await api(`${config.api}/${editingId}`, { method: 'PUT', body: JSON.stringify(data) });
      showToast('Updated successfully');
    } else {
      await api(config.api, { method: 'POST', body: JSON.stringify(data) });
      showToast('Created successfully');
    }
    closeModal();
    config.render(section);
  } catch (err) { showToast(err.message, 'error'); }
}

async function deleteItem(section, id) {
  if (!confirm('Delete this item?')) return;
  const config = SECTIONS[section];
  try {
    await api(`${config.api}/${id}`, { method: 'DELETE' });
    showToast('Deleted successfully');
    config.render(section);
  } catch (err) { showToast(err.message, 'error'); }
}

function makeFormField(id, label, type, value = '', opts = {}) {
  let input = '';
  if (type === 'textarea') {
    input = `<textarea id="${id}" rows="${opts.rows || 3}">${escapeHtml(value)}</textarea>`;
  } else if (type === 'select') {
    input = `<select id="${id}">`;
    (opts.options || []).forEach(o => {
      input += `<option value="${o}"${value === o ? ' selected' : ''}>${o}</option>`;
    });
    input += '</select>';
  } else {
    input = `<input type="${type}" id="${id}" value="${escapeHtml(value)}" ${opts.required ? 'required' : ''}>`;
  }
  return `<div class="form-group"><label for="${id}">${label}</label>${input}</div>`;
}

function escapeHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

/* --- Team Form --- */
function teamForm(data) {
  const d = data || {};
  return makeFormField('team-name', 'Name', 'text', d.name, {required:true}) +
    makeFormField('team-role', 'Role', 'text', d.role, {required:true}) +
    makeFormField('team-bio', 'Bio', 'textarea', d.bio, {rows:4}) +
    makeFormField('team-image', 'Image filename', 'text', d.image) +
    makeFormField('team-order', 'Display Order', 'number', d.displayOrder);
}
function teamData() {
  return {
    name: document.getElementById('team-name').value,
    role: document.getElementById('team-role').value,
    bio: document.getElementById('team-bio').value,
    image: document.getElementById('team-image').value,
    displayOrder: parseInt(document.getElementById('team-order').value) || 0
  };
}

/* --- Event Form --- */
function eventForm(data) {
  const d = data || {};
  return makeFormField('ev-title', 'Title', 'text', d.title, {required:true}) +
    makeFormField('ev-category', 'Category', 'text', d.category, {required:true}) +
    makeFormField('ev-type', 'Type', 'select', d.type, {options:['upcoming','ongoing','past']}) +
    makeFormField('ev-date', 'Date', 'text', d.date, {required:true}) +
    makeFormField('ev-desc', 'Description', 'textarea', d.description, {rows:4}) +
    makeFormField('ev-image', 'Image filename', 'text', d.image) +
    makeFormField('ev-bullets', 'Bullets (one per line)', 'textarea', d.bullets) +
    makeFormField('ev-cta', 'CTA Text', 'text', d.ctaText) +
    makeFormField('ev-link', 'CTA Link', 'text', d.ctaLink) +
    makeFormField('ev-order', 'Display Order', 'number', d.displayOrder);
}
function eventData() {
  return {
    title: document.getElementById('ev-title').value,
    category: document.getElementById('ev-category').value,
    type: document.getElementById('ev-type').value,
    date: document.getElementById('ev-date').value,
    description: document.getElementById('ev-desc').value,
    image: document.getElementById('ev-image').value,
    bullets: document.getElementById('ev-bullets').value,
    ctaText: document.getElementById('ev-cta').value,
    ctaLink: document.getElementById('ev-link').value,
    displayOrder: parseInt(document.getElementById('ev-order').value) || 0
  };
}

/* --- Blog Form --- */
function blogForm(data) {
  const d = data || {};
  return makeFormField('blog-title', 'Title', 'text', d.title, {required:true}) +
    makeFormField('blog-category', 'Category', 'select', d.category, {options:['AI World','Quantum Computing']}) +
    makeFormField('blog-date', 'Date', 'text', d.date, {required:true}) +
    makeFormField('blog-excerpt', 'Excerpt', 'textarea', d.excerpt, {rows:4}) +
    makeFormField('blog-image', 'Image filename', 'text', d.image) +
    makeFormField('blog-tags', 'Tags (comma-separated)', 'text', d.tags) +
    makeFormField('blog-order', 'Display Order', 'number', d.displayOrder);
}
function blogData() {
  return {
    title: document.getElementById('blog-title').value,
    category: document.getElementById('blog-category').value,
    date: document.getElementById('blog-date').value,
    excerpt: document.getElementById('blog-excerpt').value,
    image: document.getElementById('blog-image').value,
    tags: document.getElementById('blog-tags').value,
    displayOrder: parseInt(document.getElementById('blog-order').value) || 0
  };
}

/* --- Research Form --- */
function researchForm(data) {
  const d = data || {};
  return makeFormField('res-title', 'Title', 'text', d.title, {required:true}) +
    makeFormField('res-authors', 'Authors', 'text', d.authors, {required:true}) +
    makeFormField('res-venue', 'Venue', 'text', d.venue, {required:true}) +
    makeFormField('res-desc', 'Description', 'textarea', d.description, {rows:4}) +
    makeFormField('res-link', 'Link', 'text', d.link) +
    makeFormField('res-order', 'Display Order', 'number', d.displayOrder);
}
function researchData() {
  return {
    title: document.getElementById('res-title').value,
    authors: document.getElementById('res-authors').value,
    venue: document.getElementById('res-venue').value,
    description: document.getElementById('res-desc').value,
    link: document.getElementById('res-link').value,
    displayOrder: parseInt(document.getElementById('res-order').value) || 0
  };
}

/* --- Book Form --- */
function bookForm(data) {
  const d = data || {};
  return makeFormField('book-title', 'Title', 'text', d.title, {required:true}) +
    makeFormField('book-author', 'Author', 'text', d.author, {required:true}) +
    makeFormField('book-desc', 'Description', 'textarea', d.description, {rows:4}) +
    makeFormField('book-image', 'Image filename', 'text', d.image) +
    makeFormField('book-link', 'Amazon Link', 'text', d.amazonLink) +
    makeFormField('book-order', 'Display Order', 'number', d.displayOrder);
}
function bookData() {
  return {
    title: document.getElementById('book-title').value,
    author: document.getElementById('book-author').value,
    description: document.getElementById('book-desc').value,
    image: document.getElementById('book-image').value,
    amazonLink: document.getElementById('book-link').value,
    displayOrder: parseInt(document.getElementById('book-order').value) || 0
  };
}

/* --- App Form --- */
function appForm(data) {
  const d = data || {};
  return makeFormField('app-title', 'Title', 'text', d.title, {required:true}) +
    makeFormField('app-url', 'URL', 'text', d.url, {required:true}) +
    makeFormField('app-desc', 'Description', 'textarea', d.description, {rows:4}) +
    makeFormField('app-icon', 'Icon filename', 'text', d.icon) +
    makeFormField('app-bullets', 'Bullets (one per line)', 'textarea', d.bullets) +
    makeFormField('app-stats', 'Stats (JSON)', 'text', d.stats) +
    makeFormField('app-order', 'Display Order', 'number', d.displayOrder);
}
function appData() {
  return {
    title: document.getElementById('app-title').value,
    url: document.getElementById('app-url').value,
    description: document.getElementById('app-desc').value,
    icon: document.getElementById('app-icon').value,
    bullets: document.getElementById('app-bullets').value,
    stats: document.getElementById('app-stats').value,
    displayOrder: parseInt(document.getElementById('app-order').value) || 0
  };
}

/* --- Stat Form --- */
function statForm(data) {
  const d = data || {};
  return makeFormField('stat-value', 'Value', 'text', d.value, {required:true}) +
    makeFormField('stat-label', 'Label', 'text', d.label, {required:true}) +
    makeFormField('stat-order', 'Display Order', 'number', d.displayOrder);
}
function statData() {
  return {
    value: document.getElementById('stat-value').value,
    label: document.getElementById('stat-label').value,
    displayOrder: parseInt(document.getElementById('stat-order').value) || 0
  };
}

/* --- Position Form --- */
function positionForm(data) {
  const d = data || {};
  return makeFormField('pos-title', 'Title', 'text', d.title, {required:true}) +
    makeFormField('pos-desc', 'Description', 'textarea', d.description, {rows:3}) +
    makeFormField('pos-order', 'Display Order', 'number', d.displayOrder);
}
function positionData() {
  return {
    title: document.getElementById('pos-title').value,
    description: document.getElementById('pos-desc').value,
    displayOrder: parseInt(document.getElementById('pos-order').value) || 0
  };
}

/* --- Value Form --- */
function valueForm(data) {
  const d = data || {};
  return makeFormField('val-title', 'Title', 'text', d.title, {required:true}) +
    makeFormField('val-desc', 'Description', 'textarea', d.description, {rows:3}) +
    makeFormField('val-order', 'Display Order', 'number', d.displayOrder);
}
function valueData() {
  return {
    title: document.getElementById('val-title').value,
    description: document.getElementById('val-desc').value,
    displayOrder: parseInt(document.getElementById('val-order').value) || 0
  };
}

/* --- Dashboard Overview --- */
async function renderDashboard() {
  const html = `
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:16px;margin-bottom:24px" id="stat-cards"></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px" id="quick-links"></div>
  `;
  document.getElementById('section-content').innerHTML = html;
  const sections = ['team','events','blog','research','books','apps','stats','positions','values','contacts','newsletter'];
  const counts = {};
  await Promise.all(sections.map(async (s) => {
    try { const d = await api(SECTIONS[s].api); counts[s] = d.length; }
    catch { counts[s] = '?'; }
  }));
  const cards = document.getElementById('stat-cards');
  sections.forEach(s => {
    cards.innerHTML += `
      <div class="card" style="cursor:pointer" onclick="switchSection('${s}')">
        <div class="card-body" style="text-align:center;padding:24px">
          <div style="font-size:32px;font-weight:700;color:var(--primary)">${counts[s]}</div>
          <div style="font-size:13px;color:var(--text-muted);margin-top:4px">${SECTIONS[s].title}</div>
        </div>
      </div>
    `;
  });
}

/* --- Settings --- */
function renderSettings() {
  const html = `
    <div class="card" style="max-width:480px">
      <div class="card-header">Change Password</div>
      <div class="card-body">
        <div class="form-group">
          <label for="set-username">Username</label>
          <input type="text" id="set-username" value="admin">
        </div>
        <div class="form-group">
          <label for="set-current">Current Password</label>
          <input type="password" id="set-current">
        </div>
        <div class="form-group">
          <label for="set-new">New Password</label>
          <input type="password" id="set-new">
        </div>
        <button class="btn btn-primary" onclick="changePassword()">Update Password</button>
      </div>
    </div>
  `;
  document.getElementById('section-content').innerHTML = html;
}

async function changePassword() {
  const username = document.getElementById('set-username').value;
  const currentPassword = document.getElementById('set-current').value;
  const newPassword = document.getElementById('set-new').value;
  if (!currentPassword || !newPassword) { showToast('Fill all fields', 'error'); return; }
  try {
    await api('/api/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ username, currentPassword, newPassword })
    });
    showToast('Password updated');
    document.getElementById('set-current').value = '';
    document.getElementById('set-new').value = '';
  } catch (err) { showToast(err.message, 'error'); }
}
