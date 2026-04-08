const { chromium } = require('playwright');
const cheerio = require('cheerio');
const config = require('./config');
const { randomDelay, randomScroll, applyStealthContext } = require('./antiBan');

/**
 * Scrape job listings from Indeed and LinkedIn for dental receptionist positions.
 */

/** Check if a job is relevant (dental) and not from a recruiter/agency. */
function isRelevantJob(title, company, description) {
  const combined = `${title} ${company} ${description}`.toLowerCase();
  const hasDental = config.scraper.dentalFilters.some((f) => combined.includes(f));
  const isAgency = config.scraper.skipFilters.some((f) => combined.includes(f));
  return hasDental && !isAgency;
}

/** Scrape Indeed for job listings. */
async function scrapeIndeed(keyword, location = '') {
  const jobs = [];
  let browser;

  try {
    browser = await chromium.launch({ headless: config.scraper.headless });
    const context = await applyStealthContext(browser);
    const page = await context.newPage();

    const query = encodeURIComponent(keyword);
    const loc = encodeURIComponent(location);
    const url = `https://www.indeed.com/jobs?q=${query}&l=${loc}`;

    console.log(`  [indeed] searching: ${keyword}`);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await randomDelay(3000, 6000);
    await randomScroll(page);

    const html = await page.content();
    const $ = cheerio.load(html);

    $('div.job_seen_beacon, div.jobsearch-ResultsList > div').each((_, el) => {
      const titleEl = $(el).find('h2.jobTitle a, a.jcs-JobTitle');
      const title = titleEl.text().trim();
      const link = titleEl.attr('href');
      const company = $(el).find('[data-testid="company-name"], .companyName').text().trim();
      const locationText = $(el).find('[data-testid="text-location"], .companyLocation').text().trim();
      const description = $(el).find('.job-snippet, .underShelfFooter').text().trim();

      if (title && company && isRelevantJob(title, company, description)) {
        jobs.push({
          title,
          company,
          location: locationText,
          link: link ? (link.startsWith('http') ? link : `https://www.indeed.com${link}`) : '',
          description: description.substring(0, 300),
          platform: 'indeed',
          scrapedAt: new Date().toISOString(),
        });
      }
    });

    console.log(`  [indeed] found ${jobs.length} dental jobs for "${keyword}"`);
  } catch (err) {
    console.error(`  [indeed] error scraping "${keyword}":`, err.message);
  } finally {
    if (browser) await browser.close();
  }

  return jobs;
}

/** Scrape LinkedIn for job listings (public listings, no login required). */
async function scrapeLinkedIn(keyword, location = '') {
  const jobs = [];
  let browser;

  try {
    browser = await chromium.launch({ headless: config.scraper.headless });
    const context = await applyStealthContext(browser);
    const page = await context.newPage();

    const query = encodeURIComponent(keyword);
    const url = `https://www.linkedin.com/jobs/search/?keywords=${query}&location=${encodeURIComponent(location)}&f_TPR=r604800`;

    console.log(`  [linkedin] searching: ${keyword}`);
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await randomDelay(3000, 6000);
    await randomScroll(page);

    const html = await page.content();
    const $ = cheerio.load(html);

    $('div.base-card, li.jobs-search-results__list-item, div.job-search-card').each((_, el) => {
      const title = $(el).find('h3.base-search-card__title, .job-search-card__title').text().trim();
      const company = $(el).find('h4.base-search-card__subtitle a, .job-search-card__subtitle-link').text().trim();
      const locationText = $(el).find('.job-search-card__location').text().trim();
      const link = $(el).find('a.base-card__full-link, a.base-search-card__full-link').attr('href') || '';
      const description = $(el).find('.job-search-card__snippet').text().trim();

      if (title && company && isRelevantJob(title, company, description || title)) {
        jobs.push({
          title,
          company,
          location: locationText,
          link: link.split('?')[0],
          description: description.substring(0, 300),
          platform: 'linkedin',
          scrapedAt: new Date().toISOString(),
        });
      }
    });

    console.log(`  [linkedin] found ${jobs.length} dental jobs for "${keyword}"`);
  } catch (err) {
    console.error(`  [linkedin] error scraping "${keyword}":`, err.message);
  } finally {
    if (browser) await browser.close();
  }

  return jobs;
}

/** Run all scrapers across all keywords. Returns deduplicated job list. */
async function scrapeAll(location = '') {
  const allJobs = [];
  const seen = new Set();

  for (const keyword of config.scraper.searchKeywords) {
    const indeedJobs = await scrapeIndeed(keyword, location);
    await randomDelay(5000, 10000);
    const linkedInJobs = await scrapeLinkedIn(keyword, location);
    await randomDelay(5000, 10000);

    for (const job of [...indeedJobs, ...linkedInJobs]) {
      const key = `${job.company.toLowerCase()}-${job.title.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        allJobs.push(job);
      }
    }
  }

  console.log(`\n[scraper] total unique jobs found: ${allJobs.length}`);
  return allJobs;
}

module.exports = { scrapeAll, scrapeIndeed, scrapeLinkedIn };
