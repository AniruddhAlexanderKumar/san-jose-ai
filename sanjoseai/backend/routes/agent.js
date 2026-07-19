const express = require('express');
const { getDb } = require('../db/schema');

const router = express.Router();

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-5';
const ANTHROPIC_API_URL = 'https://api.anthropic.com/v1/messages';

const PAGE_LABELS = {
  '/': 'Home', '/index.html': 'Home',
  '/about.html': 'About Us',
  '/team.html': 'Meet Our Team',
  '/research.html': 'Research Work',
  '/books.html': 'Books',
  '/apps.html': 'App & Website Development',
  '/programs.html': 'All Programs',
  '/upcoming-events.html': 'Upcoming Events',
  '/ongoing-events.html': 'Ongoing Events',
  '/past-events.html': 'Past Events',
  '/blog-ai.html': 'Latest in AI World blog',
  '/blog-quantum.html': 'Quantum Computing blog',
  '/join-us.html': 'Join Us',
  '/contact.html': 'Contact',
};

function truncate(str, max) {
  if (!str) return '';
  return str.length > max ? str.slice(0, max) + '…' : str;
}

// Builds a fresh snapshot of live site content so the agent's answers
// always reflect what's actually in the database, not stale copy.
function buildSiteContext() {
  const db = getDb();
  const parts = [];

  parts.push(
    'San Jose AI is a 501(c)(3) nonprofit making AI education accessible: free ML programs, ' +
    'research, books, apps (including OlympiadOS with 11,000+ students, and ChessAnalysis), ' +
    'and youth STEM initiatives. Contact: sanjoseai@gmail.com.'
  );

  const stats = db.prepare('SELECT value, label FROM stats ORDER BY displayOrder').all();
  if (stats.length) {
    parts.push('Key stats: ' + stats.map(s => `${s.value} ${s.label}`).join(', ') + '.');
  }

  const values = db.prepare('SELECT title, description FROM values_t ORDER BY displayOrder').all();
  if (values.length) {
    parts.push('Organizational values: ' + values.map(v => `${v.title} — ${truncate(v.description, 120)}`).join('; ') + '.');
  }

  const team = db.prepare('SELECT name, role, bio FROM team ORDER BY displayOrder').all();
  if (team.length) {
    parts.push('Team:\n' + team.map(t => `- ${t.name}, ${t.role}: ${truncate(t.bio, 150)}`).join('\n'));
  }

  for (const [type, label] of [['upcoming', 'Upcoming events'], ['ongoing', 'Ongoing events'], ['past', 'Past events']]) {
    const rows = db.prepare('SELECT title, category, date, description FROM events WHERE type = ? ORDER BY displayOrder').all(type);
    if (rows.length) {
      parts.push(`${label}:\n` + rows.map(e => `- ${e.title} (${e.category}, ${e.date}): ${truncate(e.description, 150)}`).join('\n'));
    }
  }

  const blog = db.prepare('SELECT title, category, date, excerpt FROM blog ORDER BY displayOrder LIMIT 15').all();
  if (blog.length) {
    parts.push('Blog posts:\n' + blog.map(b => `- [${b.category}] ${b.title} (${b.date}): ${truncate(b.excerpt, 120)}`).join('\n'));
  }

  const research = db.prepare('SELECT title, authors, venue, description FROM research ORDER BY displayOrder').all();
  if (research.length) {
    parts.push('Research work:\n' + research.map(r => `- ${r.title} by ${r.authors} (${r.venue}): ${truncate(r.description, 120)}`).join('\n'));
  }

  const books = db.prepare('SELECT title, author, description FROM books ORDER BY displayOrder').all();
  if (books.length) {
    parts.push('Books:\n' + books.map(b => `- "${b.title}" by ${b.author}: ${truncate(b.description, 120)}`).join('\n'));
  }

  const apps = db.prepare('SELECT title, url, description FROM apps ORDER BY displayOrder').all();
  if (apps.length) {
    parts.push('Apps & websites built:\n' + apps.map(a => `- ${a.title} (${a.url}): ${truncate(a.description, 120)}`).join('\n'));
  }

  const positions = db.prepare('SELECT title, description FROM positions ORDER BY displayOrder').all();
  if (positions.length) {
    parts.push('Open positions to join the team:\n' + positions.map(p => `- ${p.title}: ${truncate(p.description, 120)}`).join('\n'));
  }

  return parts.join('\n\n');
}

router.post('/chat', async (req, res) => {
  if (!ANTHROPIC_API_KEY) {
    return res.status(503).json({ error: 'Agent is not configured. Missing ANTHROPIC_API_KEY on the server.' });
  }

  const { message, history, page } = req.body || {};
  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: 'message is required' });
  }
  if (message.length > 2000) {
    return res.status(400).json({ error: 'message is too long' });
  }

  const safeHistory = Array.isArray(history)
    ? history
        .filter(m => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
        .slice(-10)
        .map(m => ({ role: m.role, content: truncate(m.content, 2000) }))
    : [];

  const pagePath = typeof page?.path === 'string' ? page.path : '/';
  const pageLabel = PAGE_LABELS[pagePath] || pagePath;

  let siteContext;
  try {
    siteContext = buildSiteContext();
  } catch (err) {
    console.error('Failed to build site context:', err);
    siteContext = 'Site content is temporarily unavailable.';
  }

  const systemPrompt = [
    'You are the San Jose AI website assistant, embedded as a chat widget on sanjoseai.org.',
    'Answer visitor questions using ONLY the live site information provided below. If something ' +
      "isn't covered by it, say you're not sure and suggest they use the Contact page or email " +
      'sanjoseai@gmail.com — do not invent facts.',
    `The visitor is currently viewing the "${pageLabel}" page (${pagePath}).`,
    'Keep replies short and conversational (2-4 sentences unless a list is clearly needed). ' +
      'When relevant, point the visitor to the specific page that has more detail.',
    '',
    '--- LIVE SITE CONTENT ---',
    siteContext,
  ].join('\n');

  try {
    const response = await fetch(ANTHROPIC_API_URL, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: ANTHROPIC_MODEL,
        max_tokens: 500,
        system: systemPrompt,
        messages: [...safeHistory, { role: 'user', content: message }],
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Anthropic API error:', response.status, errText);
      return res.status(502).json({ error: 'The agent is temporarily unavailable.' });
    }

    const data = await response.json();
    const reply = (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
    res.json({ reply: reply || "Sorry, I couldn't come up with a response — please try again." });
  } catch (err) {
    console.error('Agent chat error:', err);
    res.status(502).json({ error: 'The agent is temporarily unavailable.' });
  }
});

module.exports = router;
