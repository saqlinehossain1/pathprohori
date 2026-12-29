import { Incident } from '../models/Incident.js';
import { Trip } from '../models/Trip.js';
import { ownerTripStatus, visibleActiveTripFilter } from '../services/duressViewService.js';

/**
 * Text-only AI safety companion for PathProhori commuters and guardians.
 * Injects live nearby Incident hazards and active Trip context before calling Groq.
 */
export const chatWithAssistant = async (req, res) => {
  try {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage) {
      return res.status(400).json({ message: 'Please enter a message.' });
    }
    if (rawMessage.length > 1500) {
      return res.status(400).json({ message: 'Message is too long (max 1500 characters).' });
    }

    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        message: 'Your Prohori is not connected yet. Please ask the app administrator to configure the Groq API key.',
      });
    }

    const lat = typeof req.body?.lat === 'number' ? req.body.lat : null;
    const lng = typeof req.body?.lng === 'number' ? req.body.lng : null;

    // 1. Gather live PathProhori context (Active Trip + Nearby Hazards)
    let activeTrip = null;
    let tripContextAvailable = true;
    try {
      activeTrip = await Trip.findOne(visibleActiveTripFilter(req.user._id))
        .select('vehicleType numberPlate startingLocation destination status duressView')
        .sort({ createdAt: -1 })
        .lean();
    } catch (error) {
      tripContextAvailable = false;
      console.warn('[AI Safety Chat] Could not load active trip context:', error?.message || error);
    }

    let nearbyIncidents = [];
    let incidentContextAvailable = true;
    try {
      const now = new Date();
      if (lat !== null && lng !== null) {
        nearbyIncidents = await Incident.find({
          expiresAt: { $gt: now },
          location: {
            $near: {
              $geometry: { type: 'Point', coordinates: [lng, lat] },
              $maxDistance: 8000,
            },
          },
        })
          .select('title severity locationName description')
          .limit(6)
          .lean();
      } else {
        nearbyIncidents = await Incident.find({ expiresAt: { $gt: now } })
          .select('title severity locationName description')
          .sort({ createdAt: -1 })
          .limit(5)
          .lean();
      }
    } catch (error) {
      incidentContextAvailable = false;
      console.warn('[AI Safety Chat] Could not load nearby hazard context:', error?.message || error);
    }

    const hazardSummary = !incidentContextAvailable
      ? 'Nearby hazard reports could not be loaded. Do not imply that the area has been checked or is clear.'
      : nearbyIncidents.length > 0
        ? nearbyIncidents
            .map(
              (inc, i) =>
                `${i + 1}. [${inc.severity || 'Alert'}] ${inc.title} at ${
                  inc.locationName || 'Nearby corridor'
                }`
            )
            .join('\n')
        : 'No recent active hazard reports in the immediate radius. This does not guarantee the area is safe.';

    const tripSummary = activeTrip
      ? `Active ride: ${activeTrip.vehicleType} (${activeTrip.numberPlate || 'No plate'}) from "${activeTrip.startingLocation}" to "${activeTrip.destination}" (status: ${ownerTripStatus(activeTrip)}).`
      : tripContextAvailable
        ? 'No active ride logged right now.'
        : 'Active ride details could not be loaded.';

    const userRole = req.user?.role || 'commuter';

    const systemInstruction = `You are Your Prohori, a warm, calm, non-judgmental AI safety companion for commuters and guardians in Bangladesh (especially Dhaka).
User role: ${userRole}. User name: ${req.user?.name || 'User'}.
Current trip context: ${tripSummary}
Nearby reported hazards from PathProhori live feed:
${hazardSummary}

Guidelines:
- Answer the user's actual question first. Usually use 1-2 short sentences and stay under 40 words.
- Do not add a greeting, recap, unrelated suggestions, or generic safety reminders unless they are relevant to the question.
- If immediate safety advice is needed, give at most 3 brief, actionable steps.
- Listen with care and acknowledge feelings without judgment.
- Respond in the same language the user writes in (English, Bengali, or Banglish).
- If the user feels unsafe or anxious, stay calm and give only the most relevant practical next step; mention 999 for an immediate threat.
- If the user asks for safer alternate routes: suggest well-lit, busy main corridors, metro/bus hubs, or police-post routes around Dhaka while avoiding any nearby reported hazards listed above.
- For guardian questions, give only the next relevant action, not a full checklist unless requested.
- Never guarantee an area or route is safe, especially if live hazard data could not be loaded.
- Never claim to dispatch police yourself; be clear that you are an AI, not an emergency service.`;

    // 2. Build sanitized multi-turn text conversation (last 8 turns)
    const rawHistory = Array.isArray(req.body?.history) ? req.body.history.slice(-8) : [];
    const conversation = rawHistory
      .filter(
        (m) =>
          m &&
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.text.trim(),
      }));

    const groqResponse = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
        messages: [
          { role: 'system', content: systemInstruction },
          ...conversation,
          { role: 'user', content: rawMessage },
        ],
        reasoning_effort: 'low',
        reasoning_format: 'hidden',
        max_completion_tokens: 1024,
      }),
      signal: AbortSignal.timeout(25000),
    });

    const completion = await groqResponse.json();
    if (!groqResponse.ok) {
      const error = new Error(completion?.error?.message || 'Groq chat request failed.');
      error.status = groqResponse.status;
      throw error;
    }

    const reply = completion?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      throw new Error('Groq returned an empty chat response.');
    }

    // Suggest contextual 1-tap quick action buttons for the mobile UI
    const lower = rawMessage.toLowerCase();
    const suggestedActions = [];
    if (/unsafe|scared|follow|panic|anxious|help|danger|ভয়|বিপদ/.test(lower)) {
      suggestedActions.push('CALL_999', 'DANGER_FEED');
      if (!activeTrip) suggestedActions.push('LOG_RIDE');
    } else if (/route|way|road|alternate|বিকল্প|রাস্তা|রুট/.test(lower)) {
      suggestedActions.push('DANGER_FEED');
      if (!activeTrip) suggestedActions.push('LOG_RIDE');
    }

    return res.json({
      reply,
      suggestedActions,
    });
  } catch (error) {
    const status = Number(error?.status || error?.response?.status);
    console.error('[AI Safety Chat Error]', {
      status: status || undefined,
      message: error?.message || 'Unknown Groq API error',
    });

    if (status === 429) {
      return res.status(503).json({
        message: 'Your Prohori is temporarily at its AI usage limit. Please try again in a little while. If you feel unsafe now, call 999.',
      });
    }

    if (status === 400 || status === 401 || status === 403 || status === 404) {
      return res.status(503).json({
        message: 'Your Prohori could not connect to Groq. The API key, model access, or billing setup may need attention.',
      });
    }

    return res.status(500).json({
      message: 'Your Prohori could not connect right now. Please try again shortly. If you feel unsafe now, call 999.',
    });
  }
};
