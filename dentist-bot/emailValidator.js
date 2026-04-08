const { validate } = require('deep-email-validator');

/**
 * Validate email addresses using deep-email-validator.
 * Checks syntax, domain, MX records, and optionally SMTP.
 */

/** Validate a single email address. */
async function validateEmail(email) {
  try {
    const result = await validate({
      email,
      validateRegex: true,
      validateMx: true,
      validateTypo: false,
      validateDisposable: true,
      validateSMTP: false, // SMTP check can be slow and unreliable; enable if needed
    });

    return {
      email,
      valid: result.valid,
      reason: result.reason || 'valid',
      validators: {
        regex: result.validators?.regex?.valid ?? false,
        mx: result.validators?.mx?.valid ?? false,
        disposable: result.validators?.disposable?.valid ?? true,
      },
    };
  } catch (err) {
    console.error(`  [validator] error validating ${email}:`, err.message);
    return { email, valid: false, reason: 'error' };
  }
}

/** Validate an array of emails and return only the valid ones. */
async function validateEmails(emails) {
  const results = [];

  for (const email of emails) {
    const result = await validateEmail(email);
    if (result.valid) {
      results.push(result.email);
      console.log(`  [validator] valid: ${email}`);
    } else {
      console.log(`  [validator] invalid (${result.reason}): ${email}`);
    }
  }

  console.log(`  [validator] ${results.length}/${emails.length} emails valid`);
  return results;
}

module.exports = { validateEmail, validateEmails };
