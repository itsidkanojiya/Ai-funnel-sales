require('dotenv').config();
const cron = require('node-cron');
const config = require('./config');
const { scrapeAll } = require('./scraper');
const { findWebsitesForJobs } = require('./websiteFinder');
const { extractEmails } = require('./emailExtractor');
const { validateEmails } = require('./emailValidator');
const { generateMessage } = require('./gemini');
const { sendEmail, verifyConnection } = require('./sender');
const { applyToIndeedJob } = require('./applyBot');
const { sendPlatformMessage } = require('./messageBot');
const { addLead, updateLead, getTodayOutreachCount } = require('./database');
const { randomDelay } = require('./antiBan');

/**
 * Main pipeline orchestrator.
 * Flow: scrape -> find websites -> extract emails -> validate -> generate AI message -> outreach -> save
 */

async function runPipeline() {
  console.log('\n========================================');
  console.log('  DENTIST BOT - Lead Generation Pipeline');
  console.log(`  Started: ${new Date().toLocaleString()}`);
  console.log('========================================\n');

  // Check daily limit
  const todayCount = getTodayOutreachCount();
  if (todayCount >= config.scraper.maxDailyOutreach) {
    console.log(`[pipeline] daily limit reached (${todayCount}/${config.scraper.maxDailyOutreach}). Stopping.`);
    return;
  }

  const remaining = config.scraper.maxDailyOutreach - todayCount;
  console.log(`[pipeline] daily outreach remaining: ${remaining}\n`);

  // Step 1: Scrape jobs
  console.log('[step 1/7] Scraping job listings...');
  const jobs = await scrapeAll();
  if (jobs.length === 0) {
    console.log('[pipeline] no jobs found. Exiting.');
    return;
  }

  // Limit to daily remaining
  const jobsToProcess = jobs.slice(0, remaining);
  console.log(`[pipeline] processing ${jobsToProcess.length} jobs\n`);

  // Step 2: Find websites
  console.log('[step 2/7] Finding clinic websites...');
  const jobsWithWebsites = await findWebsitesForJobs(jobsToProcess);

  let successCount = 0;

  for (const job of jobsWithWebsites) {
    if (getTodayOutreachCount() >= config.scraper.maxDailyOutreach) {
      console.log('\n[pipeline] daily limit reached. Stopping.');
      break;
    }

    console.log(`\n--- Processing: ${job.company} ---`);

    try {
      // Step 3: Extract emails
      console.log('[step 3/7] Extracting emails...');
      const rawEmails = await extractEmails(job.website);

      if (rawEmails.length === 0) {
        console.log(`  skipping ${job.company}: no emails found`);
        continue;
      }

      // Step 4: Validate emails
      console.log('[step 4/7] Validating emails...');
      const validEmails = await validateEmails(rawEmails);

      if (validEmails.length === 0) {
        console.log(`  skipping ${job.company}: no valid emails`);
        continue;
      }

      // Use the first valid email
      const targetEmail = validEmails[0];

      // Step 5: Generate AI message
      console.log('[step 5/7] Generating AI message...');
      const { subject, message } = await generateMessage(job.company, job.title);

      // Step 6: Send outreach
      console.log('[step 6/7] Sending outreach...');

      // Technique 1: Send email
      let emailSent = false;
      try {
        emailSent = await sendEmail(targetEmail, subject, message);
      } catch (err) {
        console.error(`  email send failed: ${err.message}`);
      }

      await randomDelay(5000, 10000);

      // Technique 2: Apply to job
      let applied = false;
      if (job.platform === 'indeed' && job.link) {
        try {
          applied = await applyToIndeedJob(job.link, message);
        } catch (err) {
          console.error(`  job apply failed: ${err.message}`);
        }
        await randomDelay(5000, 10000);
      }

      // Technique 3: Platform message
      let messageSent = false;
      if (job.link) {
        try {
          messageSent = await sendPlatformMessage(job.link, message);
        } catch (err) {
          console.error(`  platform message failed: ${err.message}`);
        }
      }

      // Step 7: Save lead
      console.log('[step 7/7] Saving lead...');
      addLead({
        company: job.company,
        email: targetEmail,
        website: job.website,
        jobTitle: job.title,
        jobLink: job.link,
        location: job.location,
        platform: job.platform,
        emailSent,
        applied,
        messageSent,
        subject,
        message,
      });

      successCount++;
      console.log(`  completed: ${job.company} (email: ${emailSent}, applied: ${applied}, msg: ${messageSent})`);

      // Anti-ban delay between leads
      await randomDelay();
    } catch (err) {
      console.error(`  error processing ${job.company}:`, err.message);
      continue;
    }
  }

  console.log('\n========================================');
  console.log(`  Pipeline complete!`);
  console.log(`  Processed: ${successCount}/${jobsToProcess.length}`);
  console.log(`  Total today: ${getTodayOutreachCount()}/${config.scraper.maxDailyOutreach}`);
  console.log(`  Finished: ${new Date().toLocaleString()}`);
  console.log('========================================\n');
}

// --- Entry point ---

const args = process.argv.slice(2);

if (args.includes('--scrape-only')) {
  // Just scrape and display jobs, no outreach
  (async () => {
    console.log('Running scrape-only mode...\n');
    const jobs = await scrapeAll();
    console.log('\nResults:');
    jobs.forEach((j, i) => console.log(`${i + 1}. ${j.company} - ${j.title} (${j.platform})`));
  })();
} else if (args.includes('--send-only')) {
  // Run outreach on existing leads that haven't been contacted
  (async () => {
    console.log('Running send-only mode...\n');
    const { getAllLeads } = require('./database');
    const leads = getAllLeads().filter((l) => !l.emailSent);
    console.log(`Found ${leads.length} unsent leads`);
    for (const lead of leads) {
      if (lead.email) {
        const { subject, message } = await generateMessage(lead.company, lead.jobTitle);
        const sent = await sendEmail(lead.email, subject, message);
        if (sent) updateLead(lead.company, lead.email, { emailSent: true });
        await randomDelay();
      }
    }
  })();
} else {
  // Run the full pipeline immediately
  runPipeline().catch(console.error);

  // Schedule daily at 9 AM
  cron.schedule('0 9 * * *', () => {
    console.log('\n[cron] Starting scheduled daily run...');
    runPipeline().catch(console.error);
  });

  console.log('[cron] Scheduled daily run at 9:00 AM');
  console.log('[cron] Press Ctrl+C to stop\n');
}
