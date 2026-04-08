const { chromium } = require('playwright');
const config = require('./config');
const { randomDelay, humanType, randomScroll, applyStealthContext } = require('./antiBan');

/**
 * Send messages to employers directly on job platforms.
 * Attempts to find and use "Message Employer" or similar contact features.
 */

/** Send a message to employer on Indeed. */
async function messageOnIndeed(jobLink, message) {
  let browser;

  try {
    if (!jobLink || !jobLink.includes('indeed.com')) {
      console.log('  [message] skipping non-Indeed job link');
      return false;
    }

    browser = await chromium.launch({ headless: config.scraper.headless });
    const context = await applyStealthContext(browser);
    const page = await context.newPage();

    console.log(`  [message] navigating to: ${jobLink}`);
    await page.goto(jobLink, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await randomDelay(3000, 5000);
    await randomScroll(page);

    // Look for message/contact employer button
    const messageBtn = await page.$(
      'button:has-text("Message"), a:has-text("Message"), ' +
      'button:has-text("Contact"), a:has-text("Contact employer"), ' +
      'button:has-text("Send message")'
    );

    if (!messageBtn) {
      console.log('  [message] no message employer button found');
      return false;
    }

    await messageBtn.click();
    await randomDelay(2000, 4000);

    // Find textarea for message
    const textArea = await page.$('textarea, div[contenteditable="true"], input[type="text"]');
    if (!textArea) {
      console.log('  [message] no message input found');
      return false;
    }

    // Type the message
    const tag = await textArea.evaluate((el) => el.tagName.toLowerCase());
    if (tag === 'textarea' || tag === 'input') {
      await textArea.fill('');
      await humanType(page, 'textarea, input[type="text"]', message);
    } else {
      // contenteditable div
      await textArea.click();
      await page.keyboard.type(message, { delay: 80 });
    }
    await randomDelay(1000, 2000);

    // Submit the message
    const sendBtn = await page.$(
      'button:has-text("Send"), button[type="submit"], ' +
      'button:has-text("Submit"), input[type="submit"]'
    );

    if (sendBtn) {
      await sendBtn.click();
      console.log('  [message] message sent to employer');
      await randomDelay(2000, 4000);
      return true;
    }

    console.log('  [message] no send button found');
    return false;
  } catch (err) {
    console.error(`  [message] error sending message:`, err.message);
    return false;
  } finally {
    if (browser) await browser.close();
  }
}

/** Send a message to employer on LinkedIn (requires logged-in session). */
async function messageOnLinkedIn(jobLink, message) {
  let browser;

  try {
    if (!jobLink || !jobLink.includes('linkedin.com')) {
      return false;
    }

    browser = await chromium.launch({ headless: config.scraper.headless });
    const context = await applyStealthContext(browser);
    const page = await context.newPage();

    console.log(`  [message] navigating to LinkedIn job: ${jobLink}`);
    await page.goto(jobLink, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await randomDelay(3000, 5000);

    // LinkedIn typically requires login for messaging
    // Look for company page link and message button
    const messageBtn = await page.$(
      'button:has-text("Message"), a:has-text("Message"), ' +
      'button:has-text("Contact")'
    );

    if (!messageBtn) {
      console.log('  [message] no LinkedIn message button found (login may be required)');
      return false;
    }

    await messageBtn.click();
    await randomDelay(2000, 4000);

    const textArea = await page.$('div.msg-form__contenteditable, textarea');
    if (textArea) {
      await textArea.click();
      await page.keyboard.type(message, { delay: 80 });
      await randomDelay(1000, 2000);

      const sendBtn = await page.$('button.msg-form__send-button, button:has-text("Send")');
      if (sendBtn) {
        await sendBtn.click();
        console.log('  [message] LinkedIn message sent');
        return true;
      }
    }

    return false;
  } catch (err) {
    console.error(`  [message] LinkedIn message error:`, err.message);
    return false;
  } finally {
    if (browser) await browser.close();
  }
}

/** Send message on the appropriate platform based on job link. */
async function sendPlatformMessage(jobLink, message) {
  if (jobLink.includes('indeed.com')) {
    return messageOnIndeed(jobLink, message);
  } else if (jobLink.includes('linkedin.com')) {
    return messageOnLinkedIn(jobLink, message);
  }
  console.log('  [message] unsupported platform');
  return false;
}

module.exports = { sendPlatformMessage, messageOnIndeed, messageOnLinkedIn };
