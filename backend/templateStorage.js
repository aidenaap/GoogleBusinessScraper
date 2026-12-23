// ============================================================
// templateStorage.js — JSON file-based persistence for email templates
// ============================================================

const fs = require('fs');
const path = require('path');

const TEMPLATES_PATH = path.join(__dirname, 'templates.json');

// Default templates seeded on first run
const DEFAULT_TEMPLATES = [
  {
    id: 'default-no-website',
    name: 'No Website — Intro Pitch',
    category: 'no-website',
    subject: 'A website for {{businessName}}?',
    body: `Hi there,

I came across {{businessName}} while researching {{niche}} businesses in {{city}}, {{state}} and noticed you don't currently have a website.

Having a professional web presence can make a real difference — most customers search online before choosing a local {{niche}} provider, and without a site you may be missing out on those leads.

I help local businesses like yours get online quickly with affordable, professional websites. I'd love to chat about what that could look like for {{businessName}}.

Would you be open to a quick 15-minute call this week?

Best regards`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'default-has-website',
    name: 'Has Website — Upgrade Pitch',
    category: 'has-website',
    subject: 'Quick note about {{businessName}}\'s website',
    body: `Hi there,

I recently visited {{website}} while looking into {{niche}} services in {{city}}, {{state}}.

Your business clearly has a great reputation, and I think a few website improvements could help convert even more visitors into customers — things like mobile optimization, faster load times, and clearer calls to action.

I specialize in helping established businesses like {{businessName}} get more out of their existing web presence. Would you be interested in a free, no-obligation review of your current site?

Looking forward to hearing from you.

Best regards`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

function ensureTemplatesDB() {
  if (!fs.existsSync(TEMPLATES_PATH)) {
    fs.writeFileSync(TEMPLATES_PATH, JSON.stringify(DEFAULT_TEMPLATES, null, 2), 'utf-8');
  }
}

function readTemplates() {
  ensureTemplatesDB();
  try {
    const raw = fs.readFileSync(TEMPLATES_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('[templateStorage] Failed to read templates.json:', err.message);
    return [];
  }
}

function writeTemplates(templates) {
  ensureTemplatesDB();
  try {
    fs.writeFileSync(TEMPLATES_PATH, JSON.stringify(templates, null, 2), 'utf-8');
  } catch (err) {
    console.error('[templateStorage] Failed to write templates.json:', err.message);
    throw err;
  }
}

module.exports = { readTemplates, writeTemplates };