// ============================================================
// storage.js — JSON file-based persistence layer
// Reads/writes leads.json as a simple flat-file database.
// ============================================================

const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'leads.json');

/**
 * Ensure the leads.json file exists; create it with an empty array if missing.
 */
function ensureDB() {
  if (!fs.existsSync(DB_PATH)) {
    fs.writeFileSync(DB_PATH, JSON.stringify([], null, 2), 'utf-8');
  }
}

/**
 * Read all leads from disk.
 * @returns {Array<Object>} Array of lead objects.
 */
function readLeads() {
  ensureDB();
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('[storage] Failed to read leads.json:', err.message);
    return [];
  }
}

/**
 * Write the full leads array to disk (atomic overwrite).
 * @param {Array<Object>} leads
 */
function writeLeads(leads) {
  ensureDB();
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(leads, null, 2), 'utf-8');
  } catch (err) {
    console.error('[storage] Failed to write leads.json:', err.message);
    throw err;
  }
}

module.exports = { readLeads, writeLeads };
