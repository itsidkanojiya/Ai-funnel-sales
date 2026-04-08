require('dotenv').config();

module.exports = {
  gemini: {
    apiKey: process.env.GEMINI_API_KEY,
    model: 'gemini-2.0-flash',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/models',
  },

  smtp: {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10) || 587,
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },

  user: {
    name: process.env.NAME || 'Your Name',
    phone: process.env.PHONE || '',
    email: process.env.EMAIL || '',
    resumePath: process.env.RESUME_PATH || './resume.pdf',
  },

  scraper: {
    maxDailyOutreach: parseInt(process.env.MAX_DAILY_OUTREACH, 10) || 30,
    headless: process.env.HEADLESS === 'true',
    searchKeywords: [
      'dental receptionist',
      'dental front desk',
      'dental clinic receptionist',
      'dental assistant',
    ],
    dentalFilters: ['dental', 'dentist', 'clinic', 'appointment'],
    skipFilters: ['recruiter', 'staffing', 'agency', 'recruiting', 'temp agency'],
    platforms: {
      indeed: 'https://www.indeed.com/jobs?q=',
      linkedin: 'https://www.linkedin.com/jobs/search/?keywords=',
    },
  },

  delays: {
    minDelay: 10000,
    maxDelay: 30000,
    typingMin: 50,
    typingMax: 150,
  },

  paths: {
    leadsFile: './leads.json',
  },

  userAgents: [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  ],
};
