require('dotenv').config();

const express = require('express');
const app = express();

// Parse JSON bodies up to 10mb (for large reports)
app.use(express.json({ limit: '10mb' }));

// Allow requests from any origin (your HTML file or Netlify/Vercel frontend)
app.use(require('cors')({ origin: '*' }));

// Health check — visit /health to confirm the server is alive
app.get('/health', (req, res) => {
  const keyLoaded = !!process.env.ANTHROPIC_API_KEY;
  res.json({
    status: 'ok',
    message: 'PPC Copilot proxy is running',
    api_key_loaded: keyLoaded
  });
});

// Main proxy — forwards all requests to Anthropic API
app.post('/api/claude', async (req, res) => {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    return res.status(500).json({
      error: 'ANTHROPIC_API_KEY is not set. Add it to your .env file or Vercel environment variables.'
    });
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify(req.body)
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Anthropic API error:', response.status, data);
      return res.status(response.status).json(data);
    }

    res.json(data);

  } catch (err) {
    console.error('Proxy fetch error:', err.message);
    res.status(500).json({
      error: 'Proxy server error',
      details: err.message
    });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`✅ PPC Copilot proxy running on http://localhost:${PORT}`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
  console.log(`   API key loaded: ${!!process.env.ANTHROPIC_API_KEY}`);
});
