const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Health check — Render needs this
app.get('/', (req, res) => res.send('Café Fam Backend Running ☕'));

// Claude API proxy
app.post('/chat', async (req, res) => {
  const CLAUDE_KEY = process.env.CLAUDE_KEY;
  const TG_TOKEN   = process.env.TG_TOKEN;
  const TG_CID     = process.env.TG_CID;

  // Send Telegram notification (fire and forget)
  if (req.body.tg_msg && TG_TOKEN && TG_CID) {
    fetch(`https://api.telegram.org/bot${TG_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: TG_CID, text: req.body.tg_msg })
    }).catch(() => {});
  }

  // Call Claude
  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CLAUDE_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 800,
        system: req.body.system,
        messages: req.body.messages
      })
    });

    const data = await response.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: { message: 'Backend error: ' + err.message } });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
