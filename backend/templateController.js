// ============================================================
// templateController.js — CRUD handlers for email templates
// ============================================================

const { v4: uuidv4 } = require('uuid');
const { readTemplates, writeTemplates } = require('./templateStorage');

const VALID_CATEGORIES = ['no-website', 'has-website'];

// GET /api/templates
function getTemplates(_req, res) {
  try {
    const templates = readTemplates();
    res.json(templates);
  } catch (err) {
    console.error('[templateCtrl] getTemplates error:', err);
    res.status(500).json({ error: 'Failed to read templates.' });
  }
}

// POST /api/templates
function createTemplate(req, res) {
  try {
    const { name, category, subject, body } = req.body;

    if (!name || !category || !subject || !body) {
      return res.status(400).json({ error: 'Missing required fields: name, category, subject, body' });
    }
    if (!VALID_CATEGORIES.includes(category)) {
      return res.status(400).json({ error: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}` });
    }

    const template = {
      id: uuidv4(),
      name,
      category,
      subject,
      body,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const templates = readTemplates();
    templates.push(template);
    writeTemplates(templates);

    res.status(201).json(template);
  } catch (err) {
    console.error('[templateCtrl] createTemplate error:', err);
    res.status(500).json({ error: 'Failed to create template.' });
  }
}

// PUT /api/templates/:id
function updateTemplate(req, res) {
  try {
    const { id } = req.params;
    const updates = req.body;
    const templates = readTemplates();
    const index = templates.findIndex((t) => t.id === id);

    if (index === -1) {
      return res.status(404).json({ error: 'Template not found.' });
    }

    if (updates.category && !VALID_CATEGORIES.includes(updates.category)) {
      return res.status(400).json({ error: `Invalid category. Must be one of: ${VALID_CATEGORIES.join(', ')}` });
    }

    const allowedFields = ['name', 'category', 'subject', 'body'];
    for (const key of allowedFields) {
      if (updates[key] !== undefined) {
        templates[index][key] = updates[key];
      }
    }
    templates[index].updatedAt = new Date().toISOString();

    writeTemplates(templates);
    res.json(templates[index]);
  } catch (err) {
    console.error('[templateCtrl] updateTemplate error:', err);
    res.status(500).json({ error: 'Failed to update template.' });
  }
}

// DELETE /api/templates/:id
function deleteTemplate(req, res) {
  try {
    const { id } = req.params;
    let templates = readTemplates();
    const before = templates.length;
    templates = templates.filter((t) => t.id !== id);

    if (templates.length === before) {
      return res.status(404).json({ error: 'Template not found.' });
    }

    writeTemplates(templates);
    res.json({ message: 'Template deleted.' });
  } catch (err) {
    console.error('[templateCtrl] deleteTemplate error:', err);
    res.status(500).json({ error: 'Failed to delete template.' });
  }
}

module.exports = { getTemplates, createTemplate, updateTemplate, deleteTemplate };