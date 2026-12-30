import crypto from 'node:crypto';

interface IncomingReq {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body: unknown;
}

interface OutgoingRes {
  status: (code: number) => { json: (data: unknown) => void };
}

interface AppointmentRecord {
  id: string;
  property_id: string;
  client_name: string;
  client_phone: string;
  client_email?: string | null;
  visit_type: 'presencial' | 'virtual';
  appointment_date: string;
  start_time: string;
  notes?: string | null;
  status: 'confirmada' | 'cancelada' | 'completada';
}

interface PropertyRequestRecord {
  id: string;
  request_type: 'busqueda' | 'vender_alquilar';
  title: string;
  description: string;
  city: string;
  operation: 'venta' | 'alquiler';
  budget_text?: string | null;
  client_name: string;
  client_phone: string;
  client_email?: string | null;
}

interface WebhookPayload {
  type: 'INSERT' | 'UPDATE' | 'DELETE';
  table: string;
  record: unknown;
  old_record: Record<string, unknown> | null;
}

function escapeHtml(text: string): string {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function verifyWebhookSecret(
  headerValue: string | string[] | undefined,
  expectedSecret: string | undefined
): boolean {
  if (!expectedSecret || typeof headerValue !== 'string') return false;
  const providedBuf = Buffer.from(headerValue);
  const expectedBuf = Buffer.from(expectedSecret);
  if (providedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(providedBuf, expectedBuf);
}

function normalizeHondurasPhone(raw: string): string {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length === 8 ? `504${digits}` : digits;
}

function formatTime12h(timeStr: string): string {
  const [hRaw, mRaw] = String(timeStr || '00:00').split(':');
  const h = Number(hRaw);
  const m = mRaw ?? '00';
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m} ${suffix}`;
}

function buildGoogleCalendarUrl(
  propertyLabel: string,
  record: AppointmentRecord,
  durationMinutes = 90
): string {
  const [year, month, day] = String(record.appointment_date || '').split('-');
  const [hourStr, minStr] = String(record.start_time || '00:00').split(':');
  const startTotalMin = Number(hourStr) * 60 + Number(minStr);
  const endTotalMin = startTotalMin + durationMinutes;
  const endHour = String(Math.floor(endTotalMin / 60) % 24).padStart(2, '0');
  const endMin = String(endTotalMin % 60).padStart(2, '0');

  const startStamp = `${year}${month}${day}T${hourStr.padStart(2, '0')}${(minStr ?? '00').padStart(2, '0')}00`;
  const endStamp = `${year}${month}${day}T${endHour}${endMin}00`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `Visita: ${propertyLabel}`,
    dates: `${startStamp}/${endStamp}`,
    ctz: 'America/Tegucigalpa',
    details: `Modalidad: ${record.visit_type === 'virtual' ? 'Videollamada' : 'Presencial'}\nCliente: ${record.client_name}\nTeléfono: ${record.client_phone}`,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

async function getPropertyLabel(propertyId: string): Promise<string> {
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').replace(
    /\/+$/,
    ''
  );
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey || !propertyId) return 'Propiedad seleccionada';

  try {
    const res = await fetch(
      `${supabaseUrl}/rest/v1/properties?id=eq.${encodeURIComponent(propertyId)}&select=code,title,city,zone&limit=1`,
      {
        headers: {
          apikey: serviceKey,
          Authorization: `Bearer ${serviceKey}`,
        },
      }
    );
    if (!res.ok) return 'Propiedad seleccionada';
    const rows = (await res.json()) as Array<{
      code?: string;
      title: string;
      city?: string;
      zone?: string;
    }>;
    if (!rows.length) return 'Propiedad seleccionada';
    const p = rows[0];
    const codePrefix = p.code ? `[${p.code}] ` : '';
    return p.zone
      ? `${codePrefix}${p.title} (${p.zone}, ${p.city ?? ''})`
      : `${codePrefix}${p.title}`;
  } catch {
    return 'Propiedad seleccionada';
  }
}

async function sendTelegram(text: string, waPhone?: string, waText?: string) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!botToken || !chatId) return;

  const body: Record<string, unknown> = {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
  };

  if (waPhone) {
    const url = waText
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(waText)}`
      : `https://wa.me/${waPhone}`;
    body.reply_markup = {
      inline_keyboard: [[{ text: '💬 Abrir WhatsApp del cliente', url }]],
    };
  }

  await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
}

async function sendClientEmail(
  eventKind: 'nueva' | 'cancelada',
  propertyLabel: string,
  record: AppointmentRecord
) {
  if (!record.client_email) return;

  const senderEmail = process.env.EMAIL_FROM || 'citas@tudominio.com';
  const senderName = process.env.EMAIL_FROM_NAME || 'Bienes Raíces Honduras';
  const agentWhatsapp = normalizeHondurasPhone(process.env.VITE_AGENT_WHATSAPP || '');
  const readableTime = formatTime12h(record.start_time);
  const gcalUrl = escapeHtml(buildGoogleCalendarUrl(propertyLabel, record));

  const subject =
    eventKind === 'nueva'
      ? `Cita confirmada: ${propertyLabel} (${record.appointment_date})`
      : `Cita cancelada: ${propertyLabel}`;

  const html =
    eventKind === 'nueva'
      ? `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#0F172A;line-height:1.5;">
          <h2 style="color:#0B3B6E;">¡Tu cita ha sido confirmada!</h2>
          <p>Hola <strong>${escapeHtml(record.client_name)}</strong>, reservamos tu visita con éxito:</p>
          <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:12px;padding:16px;margin:16px 0;">
            <p style="margin:4px 0;"><strong>Propiedad:</strong> ${escapeHtml(propertyLabel)}</p>
            <p style="margin:4px 0;"><strong>Fecha:</strong> ${escapeHtml(record.appointment_date)}</p>
            <p style="margin:4px 0;"><strong>Hora:</strong> ${escapeHtml(readableTime)} (Hora de Honduras, UTC-6)</p>
            <p style="margin:4px 0;"><strong>Modalidad:</strong> ${record.visit_type === 'virtual' ? 'Videollamada' : 'Visita Presencial'}</p>
          </div>
          <p style="margin:20px 0;">
            <a href="${gcalUrl}" style="background:#155EEF;color:#ffffff;padding:12px 18px;border-radius:8px;text-decoration:none;display:inline-block;font-weight:bold;">
              📅 Agregar a Google Calendar
            </a>
          </p>
          ${
            agentWhatsapp
              ? `<p style="font-size:14px;color:#475569;">¿Necesitas coordinar ubicación o ajustar la hora? <a href="https://wa.me/${agentWhatsapp}" style="color:#155EEF;">Escríbenos por WhatsApp</a>.</p>`
              : ''
          }
        </div>
      `
      : `
        <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;color:#0F172A;line-height:1.5;">
          <h2 style="color:#B91C1C;">Tu cita ha sido cancelada</h2>
          <p>Hola <strong>${escapeHtml(record.client_name)}</strong>, confirmamos la cancelación de tu cita para <strong>${escapeHtml(propertyLabel)}</strong> el <strong>${escapeHtml(record.appointment_date)}</strong> a las <strong>${escapeHtml(readableTime)}</strong>.</p>
          ${
            agentWhatsapp
              ? `<p><a href="https://wa.me/${agentWhatsapp}" style="color:#155EEF;font-weight:bold;">Reagendar por WhatsApp</a></p>`
              : ''
          }
        </div>
      `;

  if (process.env.RESEND_API_KEY) {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: `${senderName} <${senderEmail}>`,
        to: [record.client_email],
        subject,
        html,
      }),
    });
    return;
  }

  if (process.env.BREVO_API_KEY) {
    await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sender: { name: senderName, email: senderEmail },
        to: [{ email: record.client_email, name: record.client_name }],
        subject,
        htmlContent: html,
      }),
    });
  }
}

export default async function handler(req: IncomingReq, res: OutgoingRes) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method Not Allowed' });

  const headerSecret = req.headers['x-webhook-secret'];
  if (!verifyWebhookSecret(headerSecret, process.env.SUPABASE_WEBHOOK_SECRET)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const payload = req.body as WebhookPayload;
  if (!payload?.record) return res.status(200).json({ skipped: true });

  // 1. Notificaciones de Citas
  if (payload.table === 'appointments') {
    const record = payload.record as AppointmentRecord;
    let eventKind: 'nueva' | 'cancelada' | null = null;

    if (payload.type === 'INSERT' && record.status === 'confirmada') {
      eventKind = 'nueva';
    } else if (
      payload.type === 'UPDATE' &&
      payload.old_record?.status !== 'cancelada' &&
      record.status === 'cancelada'
    ) {
      eventKind = 'cancelada';
    }

    if (!eventKind) return res.status(200).json({ skipped: true });

    const propertyLabel = await getPropertyLabel(record.property_id);
    const readableTime = formatTime12h(record.start_time);
    const waPhone = normalizeHondurasPhone(record.client_phone);

    const tgText = [
      eventKind === 'nueva'
        ? '<b>🏠 Nueva cita agendada</b>'
        : '<b>❌ Cita cancelada (horario liberado)</b>',
      '',
      `<b>Propiedad:</b> ${escapeHtml(propertyLabel)}`,
      `<b>Fecha:</b> ${escapeHtml(record.appointment_date)} · ${escapeHtml(readableTime)} (UTC-6)`,
      `<b>Modalidad:</b> ${record.visit_type === 'virtual' ? 'Videollamada' : 'Presencial'}`,
      `<b>Cliente:</b> ${escapeHtml(record.client_name)} (${escapeHtml(record.client_phone)})`,
      record.client_email ? `<b>Correo:</b> ${escapeHtml(record.client_email)}` : null,
      record.notes ? `<b>Notas:</b> ${escapeHtml(record.notes)}` : null,
    ]
      .filter(Boolean)
      .join('\n');

    const waPrefill =
      eventKind === 'nueva'
        ? `Hola ${record.client_name}, recibí tu cita para "${propertyLabel}" el ${record.appointment_date} a las ${readableTime}. ¡Con gusto te confirmo!`
        : `Hola ${record.client_name}, te escribo sobre la cancelación de tu cita para "${propertyLabel}". Avísame si deseas reagendar.`;

    await Promise.allSettled([
      sendTelegram(tgText, waPhone, waPrefill),
      sendClientEmail(eventKind, propertyLabel, record),
    ]);

    return res.status(200).json({ ok: true, table: 'appointments', eventKind });
  }

  // 2. Notificaciones de "Publica tu Búsqueda" y "¿Vendes o Alquilas?"
  if (payload.table === 'property_requests' && payload.type === 'INSERT') {
    const reqRec = payload.record as PropertyRequestRecord;
    const waPhone = normalizeHondurasPhone(reqRec.client_phone);
    const isOwner = reqRec.request_type === 'vender_alquilar';

    const tgText = [
      isOwner
        ? '<b>🏷️ Propietario quiere vender/alquilar</b>'
        : '<b>🔎 Nueva búsqueda publicada (pendiente de aprobar)</b>',
      '',
      `<b>Título:</b> ${escapeHtml(reqRec.title)}`,
      `<b>Ciudad / Operación:</b> ${escapeHtml(reqRec.city)} · ${escapeHtml(reqRec.operation)}`,
      reqRec.budget_text ? `<b>Presupuesto / Precio:</b> ${escapeHtml(reqRec.budget_text)}` : null,
      `<b>Detalle:</b> ${escapeHtml(reqRec.description)}`,
      `<b>Contacto:</b> ${escapeHtml(reqRec.client_name)} (${escapeHtml(reqRec.client_phone)})`,
    ]
      .filter(Boolean)
      .join('\n');

    const waPrefill = isOwner
      ? `Hola ${reqRec.client_name}, vi tu solicitud para publicar tu propiedad "${reqRec.title}" en ${reqRec.city}. ¡Con gusto te ayudo!`
      : `Hola ${reqRec.client_name}, vi tu búsqueda "${reqRec.title}" en ${reqRec.city}. Tengo opciones que podrían interesarte.`;

    await sendTelegram(tgText, waPhone, waPrefill);
    return res.status(200).json({ ok: true, table: 'property_requests' });
  }

  return res.status(200).json({ skipped: true });
}
