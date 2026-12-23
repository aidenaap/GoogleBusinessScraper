// ============================================================
// leadsController.js — Request handlers for every API endpoint
// ============================================================

const { scrapeLeads } = require('./scraper');
const { readLeads, writeLeads } = require('./storage');

// Valid status transitions
const VALID_STATUSES = [
  'New',
  'Contacted',
  'Meeting Scheduled',
  'Proposal Sent',
  'Won',
  'Lost',
];

// ------------------------------------------------------------------
// POST /api/scrape
// ------------------------------------------------------------------
async function scrape(req, res) {
  try {
    const { businessType, city, state } = req.body;

    if (!businessType || !city || !state) {
      return res.status(400).json({
        error: 'Missing required fields: businessType, city, state',
      });
    }

    const newLeads = await scrapeLeads(businessType, city, state);
    const existing = readLeads();

    const keyOf = (l) =>
      `${(l.businessName || '').toLowerCase()}|${(l.city || '').toLowerCase()}`;

    const existingKeys = new Set(existing.map(keyOf));

    const added = [];
    for (const lead of newLeads) {
      const key = keyOf(lead);
      if (!existingKeys.has(key)) {
        existing.push(lead);
        existingKeys.add(key);
        added.push(lead);
      }
    }

    writeLeads(existing);

    res.json({
      message: `Scrape complete. ${added.length} new leads added (${newLeads.length - added.length} duplicates skipped).`,
      leadsAdded: added.length,
      leadsScraped: newLeads.length,
      leads: added,
    });
  } catch (err) {
    console.error('[controller] scrape error:', err);
    res.status(500).json({ error: 'Scraping failed. ' + err.message });
  }
}

// ------------------------------------------------------------------
// GET /api/leads
// ------------------------------------------------------------------
function getLeads(_req, res) {
  try {
    const leads = readLeads().sort(
      (a, b) => new Date(b.dateAdded) - new Date(a.dateAdded)
    );
    res.json(leads);
  } catch (err) {
    console.error('[controller] getLeads error:', err);
    res.status(500).json({ error: 'Failed to read leads.' });
  }
}

// ------------------------------------------------------------------
// PUT /api/leads/:id
// ------------------------------------------------------------------
function updateLead(req, res) {
  try {
    const { id } = req.params;
    const updates = req.body;
    const leads = readLeads();
    const index = leads.findIndex((l) => l.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    if (updates.status && !VALID_STATUSES.includes(updates.status)) {
      return res.status(400).json({
        error: `Invalid status. Must be one of: ${VALID_STATUSES.join(', ')}`,
      });
    }

    // Added emailGenerated to allowed fields
    const allowedFields = ['businessName', 'phone', 'address', 'website', 'websiteMissing', 'niche', 'notes', 'status', 'emailGenerated'];
    for (const key of allowedFields) {
      if (updates[key] !== undefined) {
        leads[index][key] = updates[key];
      }
    }

    writeLeads(leads);
    res.json(leads[index]);
  } catch (err) {
    console.error('[controller] updateLead error:', err);
    res.status(500).json({ error: 'Failed to update lead.' });
  }
}

// ------------------------------------------------------------------
// DELETE /api/leads/:id
// ------------------------------------------------------------------
function deleteLead(req, res) {
  try {
    const { id } = req.params;
    let leads = readLeads();
    const before = leads.length;
    leads = leads.filter((l) => l.id !== id);

    if (leads.length === before) {
      return res.status(404).json({ error: 'Lead not found.' });
    }

    writeLeads(leads);
    res.json({ message: 'Lead deleted.' });
  } catch (err) {
    console.error('[controller] deleteLead error:', err);
    res.status(500).json({ error: 'Failed to delete lead.' });
  }
}

// ------------------------------------------------------------------
// GET /api/leads/search?q=&websiteMissing=true
// ------------------------------------------------------------------
function searchLeads(req, res) {
  try {
    const { q, websiteMissing, status, niche } = req.query;
    let leads = readLeads();

    if (q) {
      const lower = q.toLowerCase();
      leads = leads.filter(
        (l) =>
          l.businessName.toLowerCase().includes(lower) ||
          l.city.toLowerCase().includes(lower) ||
          l.niche.toLowerCase().includes(lower) ||
          (l.address && l.address.toLowerCase().includes(lower))
      );
    }

    if (websiteMissing === 'true') {
      leads = leads.filter((l) => l.websiteMissing);
    } else if (websiteMissing === 'false') {
      leads = leads.filter((l) => !l.websiteMissing);
    }

    if (status) {
      leads = leads.filter((l) => l.status === status);
    }

    if (niche) {
      leads = leads.filter((l) => l.niche.toLowerCase() === niche.toLowerCase());
    }

    leads.sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));

    res.json(leads);
  } catch (err) {
    console.error('[controller] searchLeads error:', err);
    res.status(500).json({ error: 'Search failed.' });
  }
}

module.exports = { scrape, getLeads, updateLead, deleteLead, searchLeads };