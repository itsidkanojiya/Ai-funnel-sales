const axios = require('axios');
const cheerio = require('cheerio');
const { randomDelay } = require('./antiBan');
const config = require('./config');

/**
 * Find the official website of a dental clinic using Google search.
 */

/** Search Google for the clinic website and return the best URL. */
async function findWebsite(companyName) {
  try {
    const query = encodeURIComponent(`${companyName} dental clinic website`);
    const url = `https://www.google.com/search?q=${query}&num=5`;

    const { data } = await axios.get(url, {
      headers: {
        'User-Agent': config.userAgents[Math.floor(Math.random() * config.userAgents.length)],
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      timeout: 15000,
    });

    const $ = cheerio.load(data);
    const links = [];

    // Extract links from Google search results
    $('a[href]').each((_, el) => {
      const href = $(el).attr('href');
      if (href) {
        // Google wraps links in /url?q= format
        const match = href.match(/\/url\?q=(https?:\/\/[^&]+)/);
        if (match) {
          links.push(decodeURIComponent(match[1]));
        } else if (href.startsWith('http') && !href.includes('google.com')) {
          links.push(href);
        }
      }
    });

    // Filter out job platforms, social media, etc.
    const skipDomains = [
      'indeed.com', 'linkedin.com', 'glassdoor.com', 'facebook.com',
      'twitter.com', 'instagram.com', 'youtube.com', 'yelp.com',
      'yellowpages.com', 'bbb.org', 'ziprecruiter.com', 'salary.com',
      'google.com', 'wikipedia.org', 'reddit.com',
    ];

    const filtered = links.filter((link) => {
      const lower = link.toLowerCase();
      return !skipDomains.some((d) => lower.includes(d));
    });

    if (filtered.length > 0) {
      console.log(`  [website] found: ${filtered[0]} for "${companyName}"`);
      return filtered[0];
    }

    console.log(`  [website] no website found for "${companyName}"`);
    return null;
  } catch (err) {
    console.error(`  [website] error finding website for "${companyName}":`, err.message);
    return null;
  }
}

/** Process an array of jobs, enriching each with a website URL. */
async function findWebsitesForJobs(jobs) {
  const enriched = [];

  for (const job of jobs) {
    const website = await findWebsite(job.company);
    enriched.push({ ...job, website: website || '' });
    await randomDelay(3000, 8000);
  }

  return enriched;
}

module.exports = { findWebsite, findWebsitesForJobs };
