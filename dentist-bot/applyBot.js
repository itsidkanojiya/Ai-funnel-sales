const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const config = require('./config');
const { randomDelay, humanType, randomScroll, applyStealthContext } = require('./antiBan');

/**
 * Apply to jobs on Indeed using Playwright automation.
 * Fills name, email, phone, uploads resume, pastes cover message.
 */

/** Apply to a job on Indeed. */
async function applyToIndeedJob(jobLink, message) {
  let browser;

  try {
    if (!jobLink || !jobLink.includes('indeed.com')) {
      console.log('  [apply] skipping non-Indeed job link');
      return false;
    }

    browser = await chromium.launch({ headless: config.scraper.headless });
    const context = await applyStealthContext(browser);
    const page = await context.newPage();

    console.log(`  [apply] navigating to job: ${jobLink}`);
    await page.goto(jobLink, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await randomDelay(3000, 5000);
    await randomScroll(page);

    // Click apply button
    const applyBtn = await page.$('button#indeedApplyButton, button.indeed-apply-button, a[href*="apply"]');
    if (!applyBtn) {
      console.log('  [apply] no apply button found');
      return false;
    }

    await applyBtn.click();
    await randomDelay(3000, 6000);

    // Fill name field
    const nameField = await page.$('input[name="applicant.name"], input[id*="name"], input[placeholder*="name" i]');
    if (nameField) {
      await humanType(page, 'input[name="applicant.name"], input[id*="name"], input[placeholder*="name" i]', config.user.name);
      await randomDelay(1000, 2000);
    }

    // Fill email field
    const emailField = await page.$('input[name="applicant.email"], input[type="email"], input[id*="email"]');
    if (emailField) {
      await humanType(page, 'input[name="applicant.email"], input[type="email"], input[id*="email"]', config.user.email);
      await randomDelay(1000, 2000);
    }

    // Fill phone field
    const phoneField = await page.$('input[name="applicant.phoneNumber"], input[type="tel"], input[id*="phone"]');
    if (phoneField) {
      await humanType(page, 'input[name="applicant.phoneNumber"], input[type="tel"], input[id*="phone"]', config.user.phone);
      await randomDelay(1000, 2000);
    }

    // Upload resume
    const resumePath = path.resolve(config.user.resumePath);
    if (fs.existsSync(resumePath)) {
      const fileInput = await page.$('input[type="file"]');
      if (fileInput) {
        await fileInput.setInputFiles(resumePath);
        console.log('  [apply] resume uploaded');
        await randomDelay(2000, 4000);
      }
    }

    // Fill cover letter / message field
    const messageField = await page.$('textarea[name*="coverletter"], textarea[name*="message"], textarea[id*="cover"], textarea');
    if (messageField && message) {
      await messageField.fill('');
      await humanType(page, 'textarea', message.substring(0, 500));
      await randomDelay(1000, 2000);
    }

    // Submit application
    const submitBtn = await page.$('button[type="submit"], button:has-text("Submit"), button:has-text("Apply")');
    if (submitBtn) {
      await submitBtn.click();
      console.log('  [apply] application submitted');
      await randomDelay(3000, 5000);
      return true;
    }

    console.log('  [apply] no submit button found');
    return false;
  } catch (err) {
    console.error(`  [apply] error applying to job:`, err.message);
    return false;
  } finally {
    if (browser) await browser.close();
  }
}

module.exports = { applyToIndeedJob };
