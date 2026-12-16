import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Modality, type LiveServerMessage } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const apiKey = process.env.GEMINI_API_KEY?.trim() || '';

// Dedicated v1beta client for Genie 4 Live Interactions & Gemini 3.8 TTS
const v1betaAi = apiKey
  ? new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' },
      },
    })
  : null;

// Persistent disk + in-memory WAV cache for generated character Hindi dialogue audio
const TTS_DISK_DIR = path.resolve(__dirname, 'public', 'audio', 'tts');
try {
  fs.mkdirSync(TTS_DISK_DIR, { recursive: true });
} catch {
  // ignore read-only environments
}

const ttsCache = new Map<string, string>();
const MAX_TTS_CACHE = 320;
const inflightTtsRequests = new Map<
  string,
  Promise<{
    ok: boolean;
    status: number;
    body: Record<string, unknown>;
  }>
>();

// Fast per-model 429 circuit-breaker so exhausted free-tier models NEVER stall dialogue for 38 seconds
const modelRateLimitedUntil = new Map<string, number>();

// Exactly TWO consistent primary voice identities:
// Male: 'Puck' (clear, confident, expressive Indian Hindi male)
// Female: 'Kore' (clear, natural, expressive Indian Hindi female)
const PRIMARY_MALE_VOICE = 'Puck';
const PRIMARY_FEMALE_VOICE = 'Kore';

function normalizeHindiForTts(raw: string): string {
  // Phonetic safeguard: prevents conjunct stutter on "गुर्जर" while keeping visible subtitles untouched
  return raw
    .replace(/गुर्जर/g, 'गुरजर')
    .replace(/\s+/g, ' ')
    .trim();
}

function makeDiskHash(voice: string, spokenText: string): string {
  return crypto
    .createHash('sha1')
    .update(`${voice}|${spokenText}`)
    .digest('hex')
    .slice(0, 16);
}

async function generateWithTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TTS request timed out after ${ms}ms`));
    }, ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

function pcmToWav(
  pcmData: Buffer,
  sampleRate = 24000,
  numChannels = 1,
  bitsPerSample = 16,
): Buffer {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmData.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmData.length, 40);
  return Buffer.concat([header, pcmData]);
}

async function synthesizeViaGeminiLive(
  spokenText: string,
  voiceName: string,
  style: string,
): Promise<Buffer | null> {
  if (!v1betaAi) return null;
  const pcmChunks: Buffer[] = [];
  let session: Awaited<ReturnType<typeof v1betaAi.live.connect>> | null = null;

  try {
    await new Promise<void>((resolve, reject) => {
      let settled = false;
      const finish = (err?: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (err) reject(err);
        else resolve();
      };
      const timer = setTimeout(() => {
        finish(new Error('Gemini Live TTS timed out after 11000ms'));
      }, 11000);

      v1betaAi.live
        .connect({
          model: 'gemini-4-live',
          config: {
            responseModalities: [Modality.AUDIO],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName } },
            },
            systemInstruction:
              `You are an Indian Hindi arcade game voice actor (${style}). ` +
              'Speak ONLY the exact Hindi line requested verbatim in clear, natural conversational Hindi. ' +
              'Never add greetings, prefixes, commentary, or extra words.',
          },
          callbacks: {
            onmessage: (message: LiveServerMessage) => {
              for (const part of message.serverContent?.modelTurn?.parts ?? []) {
                if (part.inlineData?.data) {
                  pcmChunks.push(Buffer.from(part.inlineData.data, 'base64'));
                }
              }
              if (message.serverContent?.turnComplete) {
                finish();
              }
            },
            onerror: (err: unknown) => {
              finish(err);
            },
            onclose: () => {
              if (pcmChunks.length > 0) finish();
              else finish(new Error('Gemini Live TTS socket closed before audio'));
            },
          },
        })
        .then((s) => {
          session = s;
          if (settled) return;
          s.sendClientContent({
            turns: [
              {
                role: 'user',
                parts: [
                  {
                    text: `Read aloud ONLY this exact Hindi sentence verbatim, nothing else: "${spokenText}"`,
                  },
                ],
              },
            ],
            turnComplete: true,
          });
        })
        .catch(finish);
    });
  } finally {
    try {
      session?.close();
    } catch {
      // ignore close errors
    }
  }

  if (pcmChunks.length === 0) return null;
  const pcm = Buffer.concat(pcmChunks);
  if (pcm.length < 1600) return null;
  return pcmToWav(pcm, 24000, 1, 16);
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Honest backend capability status (never exposes secrets)
  app.get('/api/status', (_req, res) => {
    let diskClipCount = 0;
    try {
      diskClipCount = fs
        .readdirSync(TTS_DISK_DIR)
        .filter((f) => f.endsWith('.wav')).length;
    } catch {
      diskClipCount = 0;
    }
    res.json({
      hasGeminiApiKey: Boolean(apiKey),
      ttsAvailable: Boolean(v1betaAi) || diskClipCount > 0,
      genieEndpointReady: Boolean(v1betaAi),
      maleVoice: PRIMARY_MALE_VOICE,
      femaleVoice: PRIMARY_FEMALE_VOICE,
      ttsCacheSize: ttsCache.size,
      diskClipCount,
    });
  });

  // Real Genie 4 session + ephemeral auth token endpoint (never exposes GEMINI_API_KEY)
  app.post('/api/genie/session', async (_req, res) => {
    if (!v1betaAi) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Genie 4 requires a billing-enabled Gemini API key in Settings > Secrets.',
        code: 'NO_API_KEY',
      });
      return;
    }

    try {
      const interaction = await v1betaAi.interactions.create({
        model: 'models/genie-4',
        api_version: 'v1beta',
      } as Parameters<typeof v1betaAi.interactions.create>[0]);

      const tokenResp = await v1betaAi.interactions.authTokens.create(
        interaction.id,
        { api_version: 'v1beta' } as Parameters<
          typeof v1betaAi.interactions.authTokens.create
        >[1],
      );

      res.json({
        interactionId: interaction.id,
        authToken: tokenResp.auth_token,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      const isQuotaOrBilling =
        /429|403|RESOURCE_EXHAUSTED|PERMISSION_DENIED|billing|quota|paid/i.test(
          message,
        );
      res.status(isQuotaOrBilling ? 403 : 500).json({
        error: isQuotaOrBilling
          ? 'Genie 4 (models/genie-4) requires a billing-enabled paid Gemini API key (FreeTier = 0). Configure a paid key in Settings > Secrets to launch live worlds.'
          : `Genie 4 session creation failed: ${message}`,
        code: isQuotaOrBilling ? 'PAID_KEY_REQUIRED' : 'GENIE_ERROR',
      });
    }
  });

  // Real Gemini 3.8 TTS endpoint enforcing consistent Male (Puck) & Female (Kore) natural Indian Hindi voices
  app.post('/api/tts', async (req, res) => {
    const rawText =
      typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 340) : '';
    const gender = req.body?.gender === 'female' ? 'female' : 'male';
    const voice =
      gender === 'female' ? PRIMARY_FEMALE_VOICE : PRIMARY_MALE_VOICE;
    const emotion =
      typeof req.body?.style === 'string' && req.body.style.trim().length > 0
        ? req.body.style.trim().slice(0, 140)
        : gender === 'female'
          ? 'Natural, expressive, confident Indian female speaker speaking clear conversational Hindi at a comfortable pace'
          : 'Natural, confident, expressive Indian male speaker speaking clear conversational Hindi at a comfortable pace';

    if (!rawText) {
      res.status(400).json({ error: 'Missing dialogue text.' });
      return;
    }

    const spokenText = normalizeHindiForTts(rawText);
    const diskHash = makeDiskHash(voice, spokenText);
    const cacheKey = `${voice}|${spokenText}`;

    // 1. Instant in-memory cache hit
    const cached = ttsCache.get(cacheKey);
    if (cached) {
      res.json({
        audioBase64: cached,
        mimeType: 'audio/wav',
        voice,
        cached: true,
      });
      return;
    }

    // 2. Instant persistent disk WAV cache hit (zero API cost & works even when free-tier daily quota is full!)
    const diskPath = path.join(TTS_DISK_DIR, `${diskHash}.wav`);
    try {
      if (fs.existsSync(diskPath)) {
        const buf = fs.readFileSync(diskPath);
        if (buf.length > 44) {
          const b64 = buf.toString('base64');
          ttsCache.set(cacheKey, b64);
          res.json({
            audioBase64: b64,
            mimeType: 'audio/wav',
            voice,
            cached: true,
            source: 'disk-wav',
          });
          return;
        }
      }
    } catch {
      // Fall through to live generation
    }

    if (!v1betaAi) {
      res.status(503).json({ error: 'Gemini TTS unavailable (no API key).' });
      return;
    }

    // 3. Deduplicate concurrent identical TTS synthesis requests in flight
    let pending = inflightTtsRequests.get(cacheKey);
    if (!pending) {
      pending = (async () => {
        const now = Date.now();
        const models = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts'];
        let lastError = 'All TTS models currently rate limited.';
        let sawRateLimit = false;

        for (const model of models) {
          const blockedUntil = modelRateLimitedUntil.get(model) ?? 0;
          if (now < blockedUntil) {
            sawRateLimit = true;
            continue;
          }

          try {
            const interaction = await generateWithTimeout(
              v1betaAi.interactions.create({
                model,
                input: [
                  {
                    type: 'text',
                    text: spokenText,
                    annotations: [
                      {
                        type: 'speech_metadata',
                        style: emotion,
                      },
                    ],
                  },
                ],
                response_format: { type: 'audio' },
                generation_config: {
                  speech_config: [
                    {
                      language: 'hi-IN',
                      voice,
                    },
                  ],
                },
                store: false,
              } as Parameters<typeof v1betaAi.interactions.create>[0]),
              4500,
            );

            const audio = (
              interaction as {
                output_audio?: { data?: string; mime_type?: string };
              }
            ).output_audio;

            if (!audio?.data) {
              lastError = `No audio returned by ${model}.`;
              continue;
            }

            if (ttsCache.size >= MAX_TTS_CACHE) {
              const firstKey = ttsCache.keys().next().value;
              if (firstKey) ttsCache.delete(firstKey);
            }
            ttsCache.set(cacheKey, audio.data);

            try {
              fs.writeFileSync(diskPath, Buffer.from(audio.data, 'base64'));
            } catch {
              // ignore disk write errors
            }

            return {
              ok: true,
              status: 200,
              body: {
                audioBase64: audio.data,
                mimeType: audio.mime_type || 'audio/wav',
                voice,
                model,
                cached: false,
              },
            };
          } catch (err: unknown) {
            const message = err instanceof Error ? err.message : String(err);
            lastError = message;
            if (
              /429|RESOURCE_EXHAUSTED|Rate limit|quota|timed out/i.test(message)
            ) {
              sawRateLimit = true;
              modelRateLimitedUntil.set(model, Date.now() + 15 * 60 * 1000);
            }
          }
        }

        // 4. Seamless fallback to Gemini Live API (gemini-4-live) using the exact same Puck/Kore voices
        try {
          const wavBuf = await synthesizeViaGeminiLive(
            spokenText,
            voice,
            emotion,
          );
          if (wavBuf) {
            const b64 = wavBuf.toString('base64');
            if (ttsCache.size >= MAX_TTS_CACHE) {
              const firstKey = ttsCache.keys().next().value;
              if (firstKey) ttsCache.delete(firstKey);
            }
            ttsCache.set(cacheKey, b64);
            try {
              fs.writeFileSync(diskPath, wavBuf);
            } catch {
              // ignore disk write errors
            }
            return {
              ok: true,
              status: 200,
              body: {
                audioBase64: b64,
                mimeType: 'audio/wav',
                voice,
                model: 'gemini-4-live',
                cached: false,
              },
            };
          }
        } catch (liveErr: unknown) {
          lastError =
            liveErr instanceof Error ? liveErr.message : String(liveErr);
        }

        return {
          ok: false,
          status: sawRateLimit ? 429 : 502,
          body: {
            error: lastError,
            rateLimited: sawRateLimit,
          },
        };
      })().finally(() => {
        inflightTtsRequests.delete(cacheKey);
      });

      inflightTtsRequests.set(cacheKey, pending);
    }

    const result = await pending;
    res.status(result.status).json(result.body);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CLASH ARENA server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CLASH ARENA server:', err);
  process.exit(1);
});
