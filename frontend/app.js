// ============================================================
// app.js — Google Business Scraper frontend logic
//
// Handles:
//   • Scraper form submission
//   • Lead table rendering (with live filtering)
//   • Status updates & deletion
//   • Email template management (CRUD)
//   • Email generation from templates per lead
//   • CSV export
//   • Toast notifications
// ============================================================

const API = '';

// ---- DOM refs ----
const scrapeForm       = document.getElementById('scrapeForm');
const scrapeBtn        = document.getElementById('scrapeBtn');
const scrapeResult     = document.getElementById('scrapeResult');
const leadsBody        = document.getElementById('leadsBody');
const leadCount        = document.getElementById('leadCount');
const headerStats      = document.getElementById('headerStats');
const searchInput      = document.getElementById('searchInput');
const statusFilter     = document.getElementById('statusFilter');
const missingFilter    = document.getElementById('missingWebsiteFilter');
const emptyState       = document.getElementById('emptyState');
const exportBtn        = document.getElementById('exportBtn');
const toastContainer   = document.getElementById('toastContainer');

// Template section refs
const templateList     = document.getElementById('templateList');
const templateCount    = document.getElementById('templateCount');
const addTemplateBtn   = document.getElementById('addTemplateBtn');

// Email modal refs
const emailModal          = document.getElementById('emailModal');
const emailModalClose     = document.getElementById('emailModalClose');
const modalLeadInfo       = document.getElementById('modalLeadInfo');
const templateSelect      = document.getElementById('templateSelect');
const emailSubjectPreview = document.getElementById('emailSubjectPreview');
const emailBodyPreview    = document.getElementById('emailBodyPreview');
const markEmailSentBtn    = document.getElementById('markEmailSentBtn');

// Template editor modal refs
const templateEditorModal  = document.getElementById('templateEditorModal');
const templateEditorTitle  = document.getElementById('templateEditorTitle');
const templateEditorClose  = document.getElementById('templateEditorClose');
const templateEditorCancel = document.getElementById('templateEditorCancel');
const templateEditorSave   = document.getElementById('templateEditorSave');
const tmplName             = document.getElementById('tmplName');
const tmplCategory         = document.getElementById('tmplCategory');
const tmplSubject          = document.getElementById('tmplSubject');
const tmplBody             = document.getElementById('tmplBody');

// ---- State ----
let allLeads = [];
let filteredLeads = [];
let allTemplates = [];
let activeTemplateTab = 'no-website';
let editingTemplateId = null;   // null = creating new, string = editing
let currentEmailLeadId = null;  // lead id for the open email modal

// ---- Status → CSS class mapping ----
const STATUS_CLASS = {
  'New':               'status-select--new',
  'Contacted':         'status-select--contacted',
  'Meeting Scheduled': 'status-select--meeting-scheduled',
  'Proposal Sent':     'status-select--proposal-sent',
  'Won':               'status-select--won',
  'Lost':              'status-select--lost',
};

// ==================================================================
// Boot
// ==================================================================
document.addEventListener('DOMContentLoaded', () => {
  fetchLeads();
  fetchTemplates();

  scrapeForm.addEventListener('submit', handleScrape);
  searchInput.addEventListener('input', applyFilters);
  statusFilter.addEventListener('change', applyFilters);
  missingFilter.addEventListener('change', applyFilters);
  exportBtn.addEventListener('click', exportCSV);

  // Template tab switching
  document.querySelectorAll('.template-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.template-tab').forEach((t) => t.classList.remove('active'));
      tab.classList.add('active');
      activeTemplateTab = tab.dataset.category;
      renderTemplateList();
    });
  });

  // Template editor
  addTemplateBtn.addEventListener('click', () => openTemplateEditor(null));
  templateEditorClose.addEventListener('click', closeTemplateEditor);
  templateEditorCancel.addEventListener('click', closeTemplateEditor);
  templateEditorSave.addEventListener('click', saveTemplate);

  // Email modal
  emailModalClose.addEventListener('click', closeEmailModal);
  emailModal.addEventListener('click', (e) => {
    if (e.target === emailModal) closeEmailModal();
  });
  templateSelect.addEventListener('change', renderEmailPreview);
  markEmailSentBtn.addEventListener('click', markEmailGenerated);

  // Copy buttons
  document.querySelectorAll('.copy-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.target);
      copyToClipboard(target.value, btn);
    });
  });
});

// ==================================================================
// API helpers — Leads
// ==================================================================

async function fetchLeads() {
  try {
    const res = await fetch(`${API}/api/leads`);
    allLeads = await res.json();
    applyFilters();
    renderStats();
  } catch (err) {
    console.error('Failed to load leads:', err);
    toast('Failed to load leads', 'error');
  }
}

async function handleScrape(e) {
  e.preventDefault();
  const businessType = document.getElementById('businessType').value.trim();
  const city         = document.getElementById('city').value.trim();
  const state        = document.getElementById('state').value.trim().toUpperCase();
  if (!businessType || !city || !state) return;

  scrapeBtn.disabled = true;
  scrapeBtn.querySelector('.btn__text').textContent = 'Searching…';
  scrapeBtn.querySelector('.btn__loader').hidden = false;
  scrapeResult.hidden = true;

  try {
    const res = await fetch(`${API}/api/scrape`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ businessType, city, state }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Scrape failed');

    scrapeResult.textContent = data.message;
    scrapeResult.className = 'scrape-result scrape-result--success';
    scrapeResult.hidden = false;
    toast(`${data.leadsAdded} new leads added!`, 'success');
    await fetchLeads();
  } catch (err) {
    scrapeResult.textContent = err.message;
    scrapeResult.className = 'scrape-result scrape-result--error';
    scrapeResult.hidden = false;
    toast(err.message, 'error');
  } finally {
    scrapeBtn.disabled = false;
    scrapeBtn.querySelector('.btn__text').textContent = 'Find Leads';
    scrapeBtn.querySelector('.btn__loader').hidden = true;
  }
}

async function updateStatus(id, newStatus) {
  try {
    const res = await fetch(`${API}/api/leads/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: newStatus }),
    });
    if (!res.ok) throw new Error('Update failed');
    const lead = allLeads.find((l) => l.id === id);
    if (lead) lead.status = newStatus;
    applyFilters();
    renderStats();
    toast(`Status → ${newStatus}`, 'info');
  } catch (err) {
    toast('Failed to update status', 'error');
  }
}

async function deleteLead(id) {
  if (!confirm('Delete this lead permanently?')) return;
  try {
    const res = await fetch(`${API}/api/leads/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    allLeads = allLeads.filter((l) => l.id !== id);
    applyFilters();
    renderStats();
    toast('Lead deleted', 'info');
  } catch (err) {
    toast('Failed to delete lead', 'error');
  }
}

// ==================================================================
// API helpers — Templates
// ==================================================================

async function fetchTemplates() {
  try {
    const res = await fetch(`${API}/api/templates`);
    allTemplates = await res.json();
    renderTemplateList();
  } catch (err) {
    console.error('Failed to load templates:', err);
    toast('Failed to load templates', 'error');
  }
}

async function saveTemplate() {
  const name     = tmplName.value.trim();
  const category = tmplCategory.value;
  const subject  = tmplSubject.value.trim();
  const body     = tmplBody.value.trim();

  if (!name || !subject || !body) {
    toast('Please fill in all template fields', 'error');
    return;
  }

  try {
    let res;
    if (editingTemplateId) {
      res = await fetch(`${API}/api/templates/${editingTemplateId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, category, subject, body }),
      });
    } else {
      res = await fetch(`${API}/api/templates`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, category, subject, body }),
      });
    }

    if (!res.ok) throw new Error('Save failed');
    toast(editingTemplateId ? 'Template updated' : 'Template created', 'success');
    closeTemplateEditor();
    await fetchTemplates();
  } catch (err) {
    toast('Failed to save template', 'error');
  }
}

async function deleteTemplate(id) {
  if (!confirm('Delete this template?')) return;
  try {
    const res = await fetch(`${API}/api/templates/${id}`, { method: 'DELETE' });
    if (!res.ok) throw new Error('Delete failed');
    toast('Template deleted', 'info');
    await fetchTemplates();
  } catch (err) {
    toast('Failed to delete template', 'error');
  }
}

// ==================================================================
// Template Editor Modal
// ==================================================================

function openTemplateEditor(template) {
  editingTemplateId = template ? template.id : null;
  templateEditorTitle.textContent = template ? 'Edit Template' : 'New Template';

  tmplName.value     = template ? template.name : '';
  tmplCategory.value = template ? template.category : activeTemplateTab;
  tmplSubject.value  = template ? template.subject : '';
  tmplBody.value     = template ? template.body : '';

  templateEditorModal.hidden = false;
  tmplName.focus();
}

function closeTemplateEditor() {
  templateEditorModal.hidden = true;
  editingTemplateId = null;
}

// ==================================================================
// Email Generation Modal
// ==================================================================

function openEmailModal(leadId) {
  currentEmailLeadId = leadId;
  const lead = allLeads.find((l) => l.id === leadId);
  if (!lead) return;

  // Show lead info
  modalLeadInfo.innerHTML = `
    <strong>${esc(lead.businessName)}</strong> &mdash;
    ${esc(lead.city)}, ${esc(lead.state)} &middot;
    ${lead.websiteMissing
      ? '<span style="color:var(--red)">No website</span>'
      : '<span style="color:var(--green)">Has website</span>'}
  `;

  // Populate template dropdown — filter by lead's website status
  const relevantCategory = lead.websiteMissing ? 'no-website' : 'has-website';
  const relevantTemplates = allTemplates.filter((t) => t.category === relevantCategory);
  const otherTemplates = allTemplates.filter((t) => t.category !== relevantCategory);

  templateSelect.innerHTML = '';
  if (relevantTemplates.length === 0 && otherTemplates.length === 0) {
    templateSelect.innerHTML = '<option value="">No templates available</option>';
  } else {
    if (relevantTemplates.length > 0) {
      const group1 = document.createElement('optgroup');
      group1.label = relevantCategory === 'no-website' ? '— No Website Templates —' : '— Has Website Templates —';
      relevantTemplates.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = t.name;
        group1.appendChild(opt);
      });
      templateSelect.appendChild(group1);
    }
    if (otherTemplates.length > 0) {
      const group2 = document.createElement('optgroup');
      group2.label = '— Other Templates —';
      otherTemplates.forEach((t) => {
        const opt = document.createElement('option');
        opt.value = t.id;
        opt.textContent = t.name;
        group2.appendChild(opt);
      });
      templateSelect.appendChild(group2);
    }
  }

  renderEmailPreview();
  emailModal.hidden = false;
}

function closeEmailModal() {
  emailModal.hidden = true;
  currentEmailLeadId = null;
}

function renderEmailPreview() {
  const templateId = templateSelect.value;
  const template = allTemplates.find((t) => t.id === templateId);
  const lead = allLeads.find((l) => l.id === currentEmailLeadId);

  if (!template || !lead) {
    emailSubjectPreview.value = '';
    emailBodyPreview.value = '';
    return;
  }

  emailSubjectPreview.value = interpolate(template.subject, lead);
  emailBodyPreview.value = interpolate(template.body, lead);
}

/**
 * Replace {{variable}} placeholders with actual lead field values.
 * Supported: businessName, city, state, niche, phone, address, website
 */
function interpolate(text, lead) {
  const vars = {
    businessName: lead.businessName || '',
    city:         lead.city || '',
    state:        lead.state || '',
    niche:        lead.niche || '',
    phone:        lead.phone || '',
    address:      lead.address || '',
    website:      lead.website || '(no website)',
  };

  return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return vars[key] !== undefined ? vars[key] : match;
  });
}

async function markEmailGenerated() {
  if (!currentEmailLeadId) return;

  try {
    const res = await fetch(`${API}/api/leads/${currentEmailLeadId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailGenerated: true }),
    });
    if (!res.ok) throw new Error('Update failed');

    const lead = allLeads.find((l) => l.id === currentEmailLeadId);
    if (lead) lead.emailGenerated = true;

    applyFilters();
    renderStats();
    toast('Marked as email generated', 'success');
    closeEmailModal();
  } catch (err) {
    toast('Failed to update lead', 'error');
  }
}

// ==================================================================
// Copy to clipboard
// ==================================================================

function copyToClipboard(text, btnEl) {
  navigator.clipboard.writeText(text).then(() => {
    const orig = btnEl.textContent;
    btnEl.textContent = 'Copied!';
    btnEl.style.color = 'var(--green)';
    setTimeout(() => {
      btnEl.textContent = orig;
      btnEl.style.color = '';
    }, 1500);
    toast('Copied to clipboard', 'success');
  }).catch(() => {
    // Fallback
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    toast('Copied to clipboard', 'success');
  });
}

// ==================================================================
// Filtering
// ==================================================================

function applyFilters() {
  const q       = searchInput.value.toLowerCase().trim();
  const status  = statusFilter.value;
  const missing = missingFilter.checked;

  filteredLeads = allLeads.filter((lead) => {
    if (q) {
      const haystack = [
        lead.businessName, lead.city, lead.niche, lead.address, lead.phone
      ].join(' ').toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    if (status && lead.status !== status) return false;
    if (missing && !lead.websiteMissing) return false;
    return true;
  });

  renderTable();
}

// ==================================================================
// Rendering — Leads Table
// ==================================================================

function renderTable() {
  leadCount.textContent = `(${filteredLeads.length})`;

  if (filteredLeads.length === 0) {
    leadsBody.innerHTML = '';
    emptyState.hidden = false;
    return;
  }
  emptyState.hidden = true;

  leadsBody.innerHTML = filteredLeads.map((lead) => {
    const websiteCell = lead.website
      ? `<a class="website-link" href="${esc(lead.website)}" target="_blank" rel="noopener">${truncate(lead.website, 30)}</a>`
      : '<span style="color:var(--text-muted)">—</span>';

    const missingBadge = lead.websiteMissing
      ? '<span class="badge badge--yes">YES</span>'
      : '<span class="badge badge--no">No</span>';

    const emailedBadge = lead.emailGenerated
      ? '<span class="badge badge--emailed">Yes</span>'
      : '<span class="badge badge--not-sent">No</span>';

    const statusClass = STATUS_CLASS[lead.status] || '';

    return `
      <tr>
        <td><strong>${esc(lead.businessName)}</strong></td>
        <td>${esc(lead.phone)}</td>
        <td>${esc(lead.address)}</td>
        <td>${websiteCell}</td>
        <td>${missingBadge}</td>
        <td>${esc(lead.niche)}</td>
        <td>
          <select
            class="status-select ${statusClass}"
            onchange="updateStatus('${lead.id}', this.value)"
          >
            ${statusOptions(lead.status)}
          </select>
        </td>
        <td>${emailedBadge}</td>
        <td>
          <div class="actions-cell">
            <button class="btn btn--email" onclick="openEmailModal('${lead.id}')">Email</button>
            <button class="btn btn--danger" onclick="deleteLead('${lead.id}')">Delete</button>
          </div>
        </td>
      </tr>`;
  }).join('');
}

// ==================================================================
// Rendering — Template List
// ==================================================================

function renderTemplateList() {
  const filtered = allTemplates.filter((t) => t.category === activeTemplateTab);
  templateCount.textContent = `(${allTemplates.length})`;

  if (filtered.length === 0) {
    templateList.innerHTML = `
      <div class="template-empty">
        No templates for this category yet. Click "+ New Template" to create one.
      </div>`;
    return;
  }

  templateList.innerHTML = filtered.map((t) => `
    <div class="template-item">
      <div class="template-item__info">
        <div class="template-item__name">${esc(t.name)}</div>
        <div class="template-item__subject">Subject: ${esc(t.subject)}</div>
      </div>
      <div class="template-item__actions">
        <button class="btn btn--outline btn--sm" onclick="openTemplateEditor(allTemplates.find(x=>x.id==='${t.id}'))">Edit</button>
        <button class="btn btn--danger" onclick="deleteTemplate('${t.id}')">Delete</button>
      </div>
    </div>
  `).join('');
}

// ==================================================================
// Rendering — Stats
// ==================================================================

function renderStats() {
  const total    = allLeads.length;
  const missing  = allLeads.filter((l) => l.websiteMissing).length;
  const newC     = allLeads.filter((l) => l.status === 'New').length;
  const won      = allLeads.filter((l) => l.status === 'Won').length;
  const emailed  = allLeads.filter((l) => l.emailGenerated).length;

  headerStats.innerHTML = `
    <span class="stat-pill"><strong>${total}</strong> Total</span>
    <span class="stat-pill"><strong>${missing}</strong> No Website</span>
    <span class="stat-pill"><strong>${newC}</strong> New</span>
    <span class="stat-pill"><strong>${won}</strong> Won</span>
    <span class="stat-pill"><strong>${emailed}</strong> Emailed</span>
  `;
}

// ==================================================================
// CSV Export
// ==================================================================

function exportCSV() {
  if (filteredLeads.length === 0) {
    toast('Nothing to export', 'error');
    return;
  }

  const headers = [
    'Business Name','Phone','Address','City','State',
    'Website','Website Missing','Niche','Status','Email Generated','Date Added'
  ];
  const rows = filteredLeads.map((l) => [
    csvSafe(l.businessName), csvSafe(l.phone), csvSafe(l.address),
    csvSafe(l.city), csvSafe(l.state), csvSafe(l.website || ''),
    l.websiteMissing ? 'Yes' : 'No',
    csvSafe(l.niche), csvSafe(l.status),
    l.emailGenerated ? 'Yes' : 'No',
    new Date(l.dateAdded).toLocaleDateString(),
  ]);

  const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
  downloadBlob(csv, 'google-business-leads.csv', 'text/csv');
  toast('CSV exported', 'success');
}

function csvSafe(val) {
  if (!val) return '';
  const s = String(val);
  return s.includes(',') || s.includes('"') || s.includes('\n')
    ? `"${s.replace(/"/g, '""')}"`
    : s;
}

function downloadBlob(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ==================================================================
// Utilities
// ==================================================================

function esc(str) {
  if (!str) return '';
  const el = document.createElement('span');
  el.textContent = str;
  return el.innerHTML;
}

function truncate(str, len) {
  if (!str) return '';
  return str.length > len ? str.substring(0, len) + '…' : str;
}

function statusOptions(current) {
  const statuses = ['New','Contacted','Meeting Scheduled','Proposal Sent','Won','Lost'];
  return statuses.map((s) =>
    `<option value="${s}" ${s === current ? 'selected' : ''}>${s}</option>`
  ).join('');
}

function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast toast--${type}`;
  el.textContent = message;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 3000);
}