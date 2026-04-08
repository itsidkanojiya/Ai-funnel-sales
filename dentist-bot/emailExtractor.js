const axios = require('axios');
const cheerio = require('cheerio');
const config = require('./config');

/**
 * Extract email addresses from a clinic's website (homepage + contact page).
 * Also generates common pattern-based emails.
 */

const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

/** Fetch a page and extract all email addresses from it. */
async function extractEmailsFromUrl(url) {
  const emails = new Set();

  try {
    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': config.userAgents[Math.floor(Math.random() * config.userAgents.length)],
      },
      timeout: 15000,
      maxRedirects: 5,
    });

    const $ = cheerio.load(data);

    // Extract from page text
    const bodyText = $('body').text();
    const found = bodyText.match(EMAIL_REGEX) || [];
    found.forEach((e) => emails.add(e.toLowerCase()));

    // Extract from mailto links
    $('a[href^="mailto:"]').each((_, el) => {
      const href = $(el).attr('href');
      const email = href.replace('mailto:', '').split('?')[0].trim().toLowerCase();
      if (EMAIL_REGEX.test(email)) {
        emails.add(email);
      }
    });

    // Extract from HTML source (hidden elements, comments, etc.)
    const htmlEmails = data.match(EMAIL_REGEX) || [];
    htmlEmails.forEach((e) => emails.add(e.toLowerCase()));
  } catch (err) {
    // Silently skip failed pages
  }

  return [...emails];
}

/** Try to find the contact page URL from a website. */
async function findContactPageUrl(baseUrl) {
  const contactPaths = [
    '/contact', '/contact-us', '/contactus', '/about/contact',
    '/about-us', '/about', '/reach-us', '/get-in-touch',
  ];

  try {
    const { data } = await axios.get(baseUrl, {
      headers: { 'User-Agent': config.userAgents[0] },
      timeout: 15000,
    });
    const $ = cheerio.load(data);

    // Look for contact links in the page
    let contactUrl = null;
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href') || '';
      const text = $(el).text().toLowerCase();
      if (text.includes('contact') || href.toLowerCase().includes('contact')) {
        if (href.startsWith('http')) {
          contactUrl = href;
        } else if (href.startsWith('/')) {
          contactUrl = new URL(href, baseUrl).href;
        }
        return false; // break
      }
    });

    if (contactUrl) return contactUrl;

    // Try common contact page paths
    for (const path of contactPaths) {
      try {
        const testUrl = new URL(path, baseUrl).href;
        const resp = await axios.head(testUrl, { timeout: 5000, maxRedirects: 3 });
        if (resp.status === 200) return testUrl;
      } catch {
        continue;
      }
    }
  } catch {
    // ignore
  }

  return null;
}

/** Generate common pattern emails from a domain. */
function generatePatternEmails(domain) {
  const prefixes = ['info', 'hello', 'contact', 'reception', 'office', 'admin', 'front', 'appointments'];
  return prefixes.map((p) => `${p}@${domain}`);
}

/** Extract domain from a URL. */
function getDomain(url) {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

/** Main function: extract all emails for a given website. */
async function extractEmails(websiteUrl) {
  if (!websiteUrl) return [];

  const allEmails = new Set();

  // Scrape homepage
  console.log(`  [email] scraping homepage: ${websiteUrl}`);
  const homepageEmails = await extractEmailsFromUrl(websiteUrl);
  homepageEmails.forEach((e) => allEmails.add(e));

  // Scrape contact page
  const contactUrl = await findContactPageUrl(websiteUrl);
  if (contactUrl) {
    console.log(`  [email] scraping contact page: ${contactUrl}`);
    const contactEmails = await extractEmailsFromUrl(contactUrl);
    contactEmails.forEach((e) => allEmails.add(e));
  }

  // Generate pattern-based emails
  const domain = getDomain(websiteUrl);
  if (domain) {
    const patternEmails = generatePatternEmails(domain);
    patternEmails.forEach((e) => allEmails.add(e));
  }

  // Filter out image/file extensions and common non-email patterns
  const filtered = [...allEmails].filter((email) => {
    const lower = email.toLowerCase();
    return (
      !lower.endsWith('.png') &&
      !lower.endsWith('.jpg') &&
      !lower.endsWith('.gif') &&
      !lower.endsWith('.svg') &&
      !lower.includes('example.com') &&
      !lower.includes('sentry.io') &&
      !lower.includes('wixpress.com') &&
      !lower.includes('wordpress.com')
    );
  });

  console.log(`  [email] found ${filtered.length} emails for ${websiteUrl}`);
  return filtered;
}

module.exports = { extractEmails, extractEmailsFromUrl, generatePatternEmails, getDomain };
