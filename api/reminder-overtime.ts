export const OVERTIME_EMAIL_REMINDER_DISABLED_REASON =
  'Notifikasi email peringatan lembur otomatis dinonaktifkan secara permanen.';

/**
 * Automatic email reminder for Overtime is PERMANENTLY DISABLED
 * so zero automatic emails are ever sent to staff.
 */
export async function runReminderOvertime() {
  return {
    ok: true,
    disabled: true,
    action: 'reminder-overtime',
    message: OVERTIME_EMAIL_REMINDER_DISABLED_REASON,
    notifiedCount: 0,
    recipients: [] as string[],
    timestamp: new Date().toISOString(),
  };
}

export default async function handler(req: any, res: any) {
  if (req.method && req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({
      ok: false,
      message: 'Method Not Allowed',
      timestamp: new Date().toISOString(),
    });
    return;
  }

  try {
    const payload = await runReminderOvertime();
    res.status(200).json(payload);
  } catch (error: any) {
    res.status(500).json({
      ok: false,
      message: error?.message || 'Failed to check reminder-overtime status',
      timestamp: new Date().toISOString(),
    });
  }
}
