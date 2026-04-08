const config = require('./config');

/**
 * Anti-ban utilities: random delays, human-like typing, scroll simulation, UA rotation.
 */

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Sleep for a random duration between configured min and max delay. */
async function randomDelay(min, max) {
  const ms = randomInt(min || config.delays.minDelay, max || config.delays.maxDelay);
  console.log(`  [anti-ban] waiting ${(ms / 1000).toFixed(1)}s...`);
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Short pause (1-3s) for quick transitions. */
async function shortDelay() {
  return randomDelay(1000, 3000);
}

/** Type text character by character with random inter-key delay. */
async function humanType(page, selector, text) {
  await page.click(selector);
  for (const char of text) {
    await page.type(selector, char, {
      delay: randomInt(config.delays.typingMin, config.delays.typingMax),
    });
  }
}

/** Scroll down the page in random increments to simulate reading. */
async function randomScroll(page) {
  const scrolls = randomInt(2, 5);
  for (let i = 0; i < scrolls; i++) {
    const distance = randomInt(100, 500);
    await page.evaluate((d) => window.scrollBy(0, d), distance);
    await new Promise((r) => setTimeout(r, randomInt(500, 1500)));
  }
}

/** Pick a random user agent string. */
function getRandomUserAgent() {
  const agents = config.userAgents;
  return agents[randomInt(0, agents.length - 1)];
}

/** Apply stealth settings to a browser context. */
async function applyStealthContext(browser) {
  const context = await browser.newContext({
    userAgent: getRandomUserAgent(),
    viewport: { width: randomInt(1200, 1920), height: randomInt(800, 1080) },
    locale: 'en-US',
    timezoneId: 'America/New_York',
  });
  return context;
}

module.exports = {
  randomDelay,
  shortDelay,
  humanType,
  randomScroll,
  getRandomUserAgent,
  applyStealthContext,
  randomInt,
};
