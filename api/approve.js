export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      ok: false,
      error: 'Method not allowed. Use POST.',
    });
  }

  const webhookUrl = process.env.APPS_SCRIPT_WEBHOOK_URL?.trim();
  const approveSecret = process.env.APPROVE_SECRET?.trim();

  if (!webhookUrl || !approveSecret) {
    return res.status(500).json({
      ok: false,
      error:
        'Server configuration error: missing APPS_SCRIPT_WEBHOOK_URL or APPROVE_SECRET.',
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({
        ok: false,
        error: 'Invalid JSON request body.',
      });
    }
  }

  if (!body || typeof body !== 'object') {
    return res.status(400).json({
      ok: false,
      error: 'Request body must be a JSON object.',
    });
  }

  const { title, summary, event_date, source_url } = body;

  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({
      ok: false,
      error: 'Missing required field: title.',
    });
  }

  try {
    const upstream = await fetch(webhookUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        secret: approveSecret,
        title: title.trim(),
        summary: summary ?? null,
        event_date: event_date ?? null,
        source_url: source_url ?? null,
      }),
    });

    const rawText = await upstream.text();
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      return res.status(500).json({
        ok: false,
        error: `Apps Script returned non-JSON response (HTTP ${upstream.status}).`,
      });
    }

    if (!upstream.ok || !parsed || parsed.ok !== true) {
      return res.status(500).json({
        ok: false,
        error:
          (parsed && typeof parsed.error === 'string' && parsed.error) ||
          `Apps Script request failed (HTTP ${upstream.status}).`,
      });
    }

    return res.status(200).json({
      ok: true,
      eventId: parsed.eventId ?? null,
      startTime: parsed.startTime ?? null,
    });
  } catch (err) {
    return res.status(500).json({
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Failed to reach Apps Script webhook.',
    });
  }
}
