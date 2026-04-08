const fs = require('fs');
const path = require('path');
const config = require('./config');

/**
 * Simple JSON file database for storing leads and tracking outreach.
 */

const DB_PATH = path.resolve(config.paths.leadsFile);

/** Load leads from JSON file. */
function loadLeads() {
  try {
    if (fs.existsSync(DB_PATH)) {
      const data = fs.readFileSync(DB_PATH, 'utf-8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error('[db] error loading leads:', err.message);
  }
  return [];
}

/** Save leads to JSON file. */
function saveLeads(leads) {
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(leads, null, 2), 'utf-8');
  } catch (err) {
    console.error('[db] error saving leads:', err.message);
  }
}

/** Check if a lead already exists (by company name + email). */
function isDuplicate(leads, company, email) {
  return leads.some(
    (l) =>
      l.company.toLowerCase() === company.toLowerCase() &&
      l.email.toLowerCase() === email.toLowerCase()
  );
}

/** Add a new lead to the database. Returns false if duplicate. */
function addLead(lead) {
  const leads = loadLeads();

  if (isDuplicate(leads, lead.company, lead.email)) {
    console.log(`  [db] duplicate skipped: ${lead.company} / ${lead.email}`);
    return false;
  }

  leads.push({
    company: lead.company,
    email: lead.email,
    website: lead.website || '',
    jobTitle: lead.jobTitle || '',
    jobLink: lead.jobLink || '',
    location: lead.location || '',
    platform: lead.platform || '',
    emailSent: lead.emailSent || false,
    applied: lead.applied || false,
    messageSent: lead.messageSent || false,
    subject: lead.subject || '',
    message: lead.message || '',
    date: new Date().toISOString(),
  });

  saveLeads(leads);
  console.log(`  [db] lead saved: ${lead.company} / ${lead.email}`);
  return true;
}

/** Update an existing lead. */
function updateLead(company, email, updates) {
  const leads = loadLeads();
  const index = leads.findIndex(
    (l) =>
      l.company.toLowerCase() === company.toLowerCase() &&
      l.email.toLowerCase() === email.toLowerCase()
  );

  if (index !== -1) {
    leads[index] = { ...leads[index], ...updates };
    saveLeads(leads);
    return true;
  }
  return false;
}

/** Get count of outreach sent today. */
function getTodayOutreachCount() {
  const leads = loadLeads();
  const today = new Date().toISOString().split('T')[0];
  return leads.filter((l) => l.date.startsWith(today) && l.emailSent).length;
}

/** Get all leads. */
function getAllLeads() {
  return loadLeads();
}

module.exports = { addLead, updateLead, isDuplicate, getTodayOutreachCount, getAllLeads, loadLeads };
