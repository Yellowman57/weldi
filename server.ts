import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const diagnosisResponseSchema = {
  type: Type.OBJECT,
  properties: {
    isPlant: {
      type: Type.BOOLEAN,
      description: 'True if the photo clearly depicts a plant, leaf, stem, soil, or potted houseplant.',
    },
    rejectionReason: {
      type: Type.STRING,
      description: 'If isPlant is false, explain briefly what is shown and ask for a clear leaf or pot photo.',
    },
    commonName: {
      type: Type.STRING,
      description: 'Common houseplant name, e.g., Swiss Cheese Plant.',
    },
    botanicalName: {
      type: Type.STRING,
      description: 'Scientific Latin binomial name, e.g., Monstera deliciosa.',
    },
    family: {
      type: Type.STRING,
      description: 'Botanical family name, e.g., Araceae.',
    },
    confidenceLabel: {
      type: Type.STRING,
      description: 'Identification confidence: High, Moderate, or Low.',
    },
    healthStatus: {
      type: Type.STRING,
      description: 'Must be exactly one of: Healthy, Needs Attention, Critical.',
    },
    healthSummary: {
      type: Type.STRING,
      description: 'Concise 1-2 sentence clinical summary of leaf, stem, pot, and moisture cues observed in the image.',
    },
    detectedIssues: {
      type: Type.ARRAY,
      description: 'List of observed health issues or subtle stress markers. Empty array if completely healthy.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: {
            type: Type.STRING,
            description: 'Short issue name, e.g., Early Leaf Tip Crisping or Minor Chlorosis Spot.',
          },
          severity: {
            type: Type.STRING,
            description: 'Must be Low, Moderate, or High.',
          },
          observation: {
            type: Type.STRING,
            description: 'What is visually visible on the leaf, stem, or pot.',
          },
          actionStep: {
            type: Type.STRING,
            description: 'Concrete remedial care action.',
          },
        },
        required: ['title', 'severity', 'observation', 'actionStep'],
      },
    },
    lightSchedule: {
      type: Type.OBJECT,
      properties: {
        level: {
          type: Type.STRING,
          description: 'Light category, e.g., Bright Indirect Light, Medium Filtered Light, Bright Direct Morning Sun.',
        },
        hoursPerDay: {
          type: Type.STRING,
          description: 'Recommended daily light window, e.g., 6-8 hours.',
        },
        windowDirection: {
          type: Type.STRING,
          description: 'Ideal orientation, e.g., East or bright South-facing (sheer filtered).',
        },
        placementTip: {
          type: Type.STRING,
          description: 'Practical indoor placement guidance.',
        },
      },
      required: ['level', 'hoursPerDay', 'windowDirection', 'placementTip'],
    },
    wateringSchedule: {
      type: Type.OBJECT,
      properties: {
        frequencyDays: {
          type: Type.INTEGER,
          description: 'Recommended average days between watering during active growth (integer between 2 and 30).',
        },
        cadenceLabel: {
          type: Type.STRING,
          description: 'Short human schedule label, e.g., Every 7-9 days.',
        },
        moistureRule: {
          type: Type.STRING,
          description: 'Finger-test or substrate dryness rule before watering again.',
        },
        humidityPercent: {
          type: Type.STRING,
          description: 'Target ambient humidity range, e.g., 50-65%.',
        },
        mistingDays: {
          type: Type.INTEGER,
          description: 'Recommended days between misting or pebble-tray refresh, or 0 if misting is discouraged.',
        },
        fertilizingIntervalDays: {
          type: Type.INTEGER,
          description: 'Days between balanced liquid fertilizer applications in growing season.',
        },
        fertilizingSeason: {
          type: Type.STRING,
          description: 'When to fertilize, e.g., Spring through early Autumn.',
        },
      },
      required: [
        'frequencyDays',
        'cadenceLabel',
        'moistureRule',
        'humidityPercent',
        'mistingDays',
        'fertilizingIntervalDays',
        'fertilizingSeason',
      ],
    },
    soilAndPotNotes: {
      type: Type.STRING,
      description: 'Observations on visible pot material/drainage, soil surface, or repotting recommendations.',
    },
    immediateCareChecklist: {
      type: Type.ARRAY,
      description: '3 to 4 prioritized, concrete care actions to take today or this week.',
      items: {
        type: Type.STRING,
      },
    },
    petSafety: {
      type: Type.STRING,
      description: 'Concise pet/child safety statement, e.g., Toxic to cats and dogs if chewed, or Non-toxic to pets.',
    },
  },
  required: [
    'isPlant',
    'rejectionReason',
    'commonName',
    'botanicalName',
    'family',
    'confidenceLabel',
    'healthStatus',
    'healthSummary',
    'detectedIssues',
    'lightSchedule',
    'wateringSchedule',
    'soilAndPotNotes',
    'immediateCareChecklist',
    'petSafety',
  ],
};

interface DiagnoseRequestBody {
  imageBase64?: string;
  mimeType?: string;
  userNotes?: string;
  existingPlantName?: string;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/diagnose', async (req: Request, res: Response) => {
    try {
      const body = req.body as DiagnoseRequestBody;
      const rawBase64 = body?.imageBase64?.trim();
      const mimeType = body?.mimeType?.trim() || 'image/jpeg';
      const userNotes = body?.userNotes?.trim() || '';
      const existingPlantName = body?.existingPlantName?.trim() || '';

      if (!rawBase64) {
        res.status(400).json({ error: 'Please provide a leaf or pot photo to analyze.' });
        return;
      }

      if (!mimeType.startsWith('image/')) {
        res.status(400).json({ error: 'Unsupported file format. Please upload a JPG, PNG, or WebP image.' });
        return;
      }

      const base64Data = rawBase64.includes(',') ? rawBase64.split(',')[1] : rawBase64;
      const ai = getGeminiClient();

      const contextLines: string[] = [
        'Analyze this uploaded leaf or potted houseplant photograph.',
        '1. Confirm whether the image shows a real plant, leaf, stem, or potted specimen.',
        '2. Identify the species accurately (common name, Latin botanical name, family).',
        '3. Inspect foliage, margins, chlorosis, spotting, pests, turgor, and visible pot/soil cues to determine healthStatus ("Healthy", "Needs Attention", or "Critical").',
        '4. Provide practical light and watering schedules tailored to indoor cultivation.',
      ];

      if (existingPlantName) {
        contextLines.push(`The user says this is a follow-up check-in photo for their existing plant: "${existingPlantName}". Factor this context into your identification and progress assessment.`);
      }
      if (userNotes) {
        contextLines.push(`User observation notes: "${userNotes}". Address these symptoms directly in your diagnosis.`);
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            {
              text: contextLines.join('\n'),
            },
          ],
        },
        config: {
          systemInstruction:
            'You are a senior indoor horticulturist and plant pathologist. Be clinically precise, observant, and practical. Base health assessments strictly on visual cues in the image and any user notes. Never invent symptoms that are not visible. Use concise, calm, plain English.',
          responseMimeType: 'application/json',
          responseSchema: diagnosisResponseSchema,
        },
      });

      const text = (response.text ?? '').trim();
      if (!text) {
        res.status(502).json({ error: 'The diagnostic service returned an empty response. Please try another photo.' });
        return;
      }

      const parsed = JSON.parse(text);
      res.json({ diagnosis: parsed });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      const message = errorObj?.message || 'Unable to analyze plant photo right now.';
      const status = errorObj?.status && errorObj.status >= 400 && errorObj.status < 600 ? errorObj.status : 500;

      if (message.includes('GEMINI_API_KEY')) {
        res.status(500).json({ error: 'Server Gemini API key is missing. Configure GEMINI_API_KEY in Settings > Secrets.' });
        return;
      }
      if (status === 403 || message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
        res.status(403).json({ error: 'Gemini API key permission denied or invalid. Please verify your key in Settings > Secrets.' });
        return;
      }
      if (status === 429 || message.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({ error: 'Diagnostic request rate limit reached. Please wait a moment and try again.' });
        return;
      }

      console.error('Plant diagnosis error:', err);
      res.status(status).json({ error: message });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Folia server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
