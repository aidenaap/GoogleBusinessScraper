// ============================================================
// server.js — Google Business Scraper entry point
//
// Serves the REST API on /api/* and the frontend as static files.
// ============================================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const routes = require('./routes');

const app = express();
const PORT = process.env.PORT || 3000;

// --------------- Middleware ---------------
app.use(cors());
app.use(express.json());

// Serve the vanilla frontend from /frontend
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Mount API routes under /api
app.use('/api', routes);

// Catch-all: send index.html for any unknown route (SPA-like)
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// --------------- Start ---------------
const server = app.listen(PORT, () => {
  console.log(`\n  ⚡  Google Business Scraper running at http://localhost:${PORT}\n`);
});

// A long scrape (many sequential Places calls) must not be killed mid-flight
server.requestTimeout = 0;      // disable per-request timeout
server.headersTimeout = 120000; // 2 min

// Without these, an async throw silently resets the socket (ERR_CONNECTION_RESET)
process.on('unhandledRejection', (err) => console.error('[unhandledRejection]', err));
process.on('uncaughtException',  (err) => console.error('[uncaughtException]', err));