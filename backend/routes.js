// ============================================================
// routes.js — Express router mapping URLs → controller handlers
// ============================================================

const express = require('express');
const router = express.Router();
const ctrl = require('./leadsController');
const tmplCtrl = require('./templateController');

// IMPORTANT: /search must be registered BEFORE /:id
// otherwise Express treats "search" as an :id parameter.
router.get('/leads/search', ctrl.searchLeads);

router.post('/scrape', ctrl.scrape);
router.get('/leads', ctrl.getLeads);
router.put('/leads/:id', ctrl.updateLead);
router.delete('/leads/:id', ctrl.deleteLead);

// Email template routes
router.get('/templates', tmplCtrl.getTemplates);
router.post('/templates', tmplCtrl.createTemplate);
router.put('/templates/:id', tmplCtrl.updateTemplate);
router.delete('/templates/:id', tmplCtrl.deleteTemplate);

module.exports = router;