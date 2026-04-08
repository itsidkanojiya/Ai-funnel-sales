const axios = require('axios');
const config = require('./config');

/**
 * Generate personalized outreach emails using Google Gemini API.
 */

/** Generate an outreach email for a dental clinic. */
async function generateMessage(clinicName, jobTitle) {
  const prompt = `Write a short professional outreach email to a dental clinic called "${clinicName}" that is currently hiring for a "${jobTitle}" position.

Offer an AI-powered virtual receptionist service that:
- Answers phone calls 24/7
- Books and manages appointments automatically
- Handles patient inquiries
- Reduces missed calls and no-shows
- Costs less than a full-time receptionist

Keep the email under 80 words. Be friendly, professional, and direct. Do not use markdown formatting.

Return ONLY a JSON object with two fields:
- "subject": the email subject line
- "message": the email body

Do not include any other text outside the JSON.`;

  try {
    const url = `${config.gemini.endpoint}/${config.gemini.model}:generateContent?key=${config.gemini.apiKey}`;

    const { data } = await axios.post(
      url,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 300,
        },
      },
      {
        headers: { 'Content-Type': 'application/json' },
        timeout: 30000,
      }
    );

    const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error('Empty response from Gemini');

    // Parse JSON from response (handle potential markdown code blocks)
    const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const parsed = JSON.parse(cleaned);

    console.log(`  [gemini] generated message for "${clinicName}"`);
    return {
      subject: parsed.subject || `AI Receptionist for ${clinicName}`,
      message: parsed.message || '',
    };
  } catch (err) {
    console.error(`  [gemini] error generating message for "${clinicName}":`, err.message);

    // Fallback template
    return {
      subject: `AI Receptionist Solution for ${clinicName}`,
      message: `Hi ${clinicName} team,\n\nI noticed you're hiring for a ${jobTitle} position. Our AI receptionist answers calls 24/7, books appointments automatically, and handles patient inquiries — at a fraction of the cost of a full-time hire.\n\nWould you be open to a quick demo?\n\nBest regards,\n${config.user.name}`,
    };
  }
}

module.exports = { generateMessage };
