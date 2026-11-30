export const AUTO_CHECKOUT_DISABLED_REASON =
  'Auto Check-Out dinonaktifkan: Check-Out hanya diperbolehkan secara manual oleh karyawan setelah mengisi Deskripsi Pekerjaan.';

/**
 * Auto Check-Out is PERMANENTLY DISABLED to prevent premature check-outs without
 * a real employee-submitted job description (`task_description`).
 * Employees must always Check-Out manually and submit their daily job description.
 */
export async function runAutoEndOvertime() {
  const nowIso = new Date().toISOString();
  return {
    ok: true,
    disabled: true,
    action: 'auto-end-overtime',
    message: AUTO_CHECKOUT_DISABLED_REASON,
    autoCheckedOutCount: 0,
    affectedEmails: [] as string[],
    timestamp: nowIso,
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
    const payload = await runAutoEndOvertime();
    res.status(200).json(payload);
  } catch (error: any) {
    res.status(500).json({
      ok: false,
      message:
        error?.message || 'Failed to check auto-end-overtime status',
      timestamp: new Date().toISOString(),
    });
  }
}
