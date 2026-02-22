const express = require('express');
const path = require('path');
// Load server .env automatically if present
try { require('dotenv').config({ path: path.resolve(__dirname, '.env') }); } catch (e) {}
const cors = require('cors');
const multer = require('multer');
// Keep google libs if present but not required for local Ollama flow
let OAuth2Client, GoogleAuth;
try { ({OAuth2Client, GoogleAuth} = require('google-auth-library')); } catch (e) {}
const fetch = require('node-fetch');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

const PORT = process.env.PORT || 3000;
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || '';
// Ollama/local model settings
const OLLAMA_URL = process.env.OLLAMA_URL;
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma3:4b';
// NOTE: For real Gemini calls, configure GOOGLE_APPLICATION_CREDENTIALS or set a service account.

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => res.send('travel-food-app backend'));

app.post('/analyze', upload.single('image'), async (req, res) => {
  try {
    const idToken = req.body.id_token || req.headers['authorization']?.replace('Bearer ', '') || null;
    let email = 'unknown@local';

    if (idToken && GOOGLE_CLIENT_ID) {
      const client = new OAuth2Client(GOOGLE_CLIENT_ID);
      try {
        const ticket = await client.verifyIdToken({ idToken, audience: GOOGLE_CLIENT_ID });
        const payload = ticket.getPayload();
        email = payload.email;
      } catch (err) {
      }
    }

    // Access uploaded image buffer from req.file.buffer if needed.
    // For now we'll return a mocked analysis result but include the email to indicate user-specific analysis.

    const foodText = req.body.foodText || req.body.food || '음식 정보 없음';
    const userLat = req.body.userLat ? parseFloat(req.body.userLat) : null;
    const userLng = req.body.userLng ? parseFloat(req.body.userLng) : null;
    const locationName = req.body.locationName || '';
    const model = req.body.aiModel || OLLAMA_MODEL;
    // Build a clear instruction prompting the model to return JSON with structured fields.
    const locationHint = locationName || (userLat && userLng ? `${userLat.toFixed(4)}, ${userLng.toFixed(4)}` : '');
    const locationContext = locationHint ? `\nUser's location: ${locationHint}` : '';
    const prompt = `You are an expert travel assistant. Given a user's uploaded photo and user's preference: "${foodText}"${locationContext}, produce a JSON object containing: \n` +
      `{
  "location": { "name": string, "lat": number, "lng": number },
  "restaurants": [ { "name": string, "desc": string, "lat": number, "lng": number, "image": string } ],
  "touristSpots": [ { "name": string, "desc": string, "lat": number, "lng": number, "image": string } ]
}
\nOnly output valid JSON (no explanations). If you cannot determine exact coordinates, provide approximate coordinates for the location and POIs.`;

    // Try local Ollama first (if running on this machine)
    try {
      const ollamaUrl = `${OLLAMA_URL}/api/generate`;
      const body = {
        model: model,
        prompt: prompt,
        temperature: 0.2,
        max_tokens: 512
      };

      const oresp = await fetch(ollamaUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        // timeout could be added by a wrapper if desired
      });

      if (oresp.ok) {
        const textOut = await oresp.text();
        // Ollama returns newline-delimited JSON with incremental token chunks
        // Collect the 'response' field from each line to form the full text
        let fullText = '';
        const lines = textOut.trim().split('\n');
        for (const line of lines) {
          try {
            const chunk = JSON.parse(line);
            if (chunk.response) fullText += chunk.response;
          } catch (e) {
            // Skip unparseable lines
          }
        }
        
        // Try parse as JSON
        try {
          const parsed = JSON.parse(fullText);
          // If the model returned a JSON object matching our schema, return it
          if (parsed && parsed.location) {
            return res.json({ analyzedBy: email, model: model, result: parsed, userCoords: { lat: userLat, lng: userLng }, userLocation: locationName });
          }
        } catch (e) {
          // Not pure JSON — try to extract JSON substring
          const m = fullText.match(/\{[\s\S]*\}/);
          if (m) {
            try {
              const parsed = JSON.parse(m[0]);
              if (parsed && parsed.location) {
                return res.json({ analyzedBy: email, model: model, result: parsed, userCoords: { lat: userLat, lng: userLng }, userLocation: locationName });
              }
            } catch (e2) {
            }
          }
        }
      } else {
        const te = await oresp.text();
      }
    } catch (err) {
    }

    // Fallback: return a structured mock response tied to the user's email.
    const mock = {
      analyzedBy: email,
      model: `${model} (fallback mock)`,
      userCoords: { lat: userLat, lng: userLng },
      userLocation: locationName,
      result: {
        location: {
          name: '제주도 월정리 해수욕장',
          lat: 33.55635,
          lng: 126.79584
        },
        restaurants: [
          { 
            name: '담백', 
            desc: `정갈한 갈치 솥밥 · 추천 메뉴: ${foodText}`, 
            lat: 33.5548, 
            lng: 126.7972,
            image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop'
          },
          { 
            name: '월정리 갈비밥', 
            desc: '갈비와 해산물 세트', 
            lat: 33.5532, 
            lng: 126.7945,
            image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=400&h=300&fit=crop'
          }
        ],
        touristSpots: [
          { 
            name: '비자림', 
            desc: '천년의 숲 산책로', 
            lat: 33.4913, 
            lng: 126.8113,
            image: 'https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=400&h=300&fit=crop'
          },
          { 
            name: '만장굴', 
            desc: '세계자연유산 용암 동굴', 
            lat: 33.5284, 
            lng: 126.7716,
            image: 'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&h=300&fit=crop'
          }
        ]
      }
    };

    return res.json(mock);
  } catch (err) {
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Revoke a user OAuth token (called on logout)
app.post('/revoke', async (req, res) => {
  try {
    const token = req.body && req.body.token;
    if (!token) return res.status(400).json({ error: 'missing token' });

    // Google's token revocation endpoint
    const rev = await fetch('https://oauth2.googleapis.com/revoke', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `token=${encodeURIComponent(token)}`
    });

    if (rev.ok) {
      return res.json({ revoked: true });
    }
    const text = await rev.text();
    return res.status(500).json({ revoked: false });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT);
