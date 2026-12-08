import { supabase } from '../supabaseClient';

export type PwaNotificationPermissionState =
  | 'granted'
  | 'denied'
  | 'default'
  | 'unsupported';

export function isPushNotificationSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'Notification' in window &&
    'serviceWorker' in navigator
  );
}

export function getNotificationPermissionStatus(): PwaNotificationPermissionState {
  if (!isPushNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export interface PushSubscribeResult {
  ok: boolean;
  permission: PwaNotificationPermissionState;
  savedToDb: boolean;
  message: string;
}

/**
 * Requests browser/PWA notification permission and persists the device's
 * PushSubscription into `public.push_subscriptions` keyed by `email`.
 * Zero emails are ever sent.
 */
export async function requestAndSubscribePushNotification(
  userEmail: string
): Promise<PushSubscribeResult> {
  if (!isPushNotificationSupported()) {
    return {
      ok: false,
      permission: 'unsupported',
      savedToDb: false,
      message:
        'Browser ini belum mendukung Web Push Notification. Gunakan Chrome Android atau Safari iOS PWA.',
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      ok: false,
      permission,
      savedToDb: false,
      message:
        permission === 'denied'
          ? 'Izin notifikasi diblokir. Aktifkan izin notifikasi di pengaturan browser/HP Anda.'
          : 'Permintaan izin notifikasi belum disetujui.',
    };
  }

  const cleanEmail = (userEmail || '').trim().toLowerCase();
  let subscriptionJson: Record<string, any> = {
    endpoint: `pwa-local://${cleanEmail || 'anonymous'}`,
    keys: {},
    platform: navigator.platform || 'unknown',
    userAgent: navigator.userAgent || '',
  };

  try {
    const registration = await navigator.serviceWorker.ready;
    if (registration && 'pushManager' in registration) {
      let existing = await registration.pushManager.getSubscription();
      if (!existing) {
        const vapidKey =
          (typeof import.meta !== 'undefined' &&
            (import.meta as any).env?.VITE_VAPID_PUBLIC_KEY) ||
          '';
        if (vapidKey && typeof vapidKey === 'string') {
          try {
            existing = await registration.pushManager.subscribe({
              userVisibleOnly: true,
              applicationServerKey: urlBase64ToUint8Array(vapidKey) as BufferSource,
            });
          } catch {
            // Fallback to local ServiceWorker notification subscription
          }
        }
      }
      if (existing) {
        subscriptionJson = existing.toJSON() as Record<string, any>;
      }
    }
  } catch {
    // Keep fallback descriptor
  }

  let savedToDb = false;
  if (cleanEmail) {
    try {
      const { error } = await supabase.from('push_subscriptions').upsert(
        {
          email: cleanEmail,
          endpoint: subscriptionJson.endpoint || `pwa-local://${cleanEmail}`,
          p256dh: subscriptionJson.keys?.p256dh || null,
          auth: subscriptionJson.keys?.auth || null,
          subscription: subscriptionJson,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'email' }
      );
      if (!error) {
        savedToDb = true;
      } else {
        // Fallback if table schema uses minimal `(email, subscription)` columns
        const { error: minErr } = await supabase
          .from('push_subscriptions')
          .upsert(
            {
              email: cleanEmail,
              subscription: subscriptionJson,
            },
            { onConflict: 'email' }
          );
        savedToDb = !minErr;
      }
    } catch {
      savedToDb = false;
    }
  }

  await showLocalPwaNotification({
    title: 'Notifikasi HP PitiFutari Aktif',
    body: 'Anda akan menerima pengingat lembur weekday 19:45 WIB serta status Izin & Booking Kendaraan langsung di HP.',
    tag: 'pitifutari-push-enabled',
    tab: 'home',
  });

  return {
    ok: true,
    permission: 'granted',
    savedToDb,
    message: savedToDb
      ? 'Notifikasi HP berhasil diaktifkan dan disimpan ke push_subscriptions.'
      : 'Notifikasi HP berhasil diaktifkan di perangkat ini.',
  };
}

export async function showLocalPwaNotification(params: {
  title: string;
  body: string;
  tag?: string;
  tab?: string;
  url?: string;
  action?: string;
  actions?: Array<{ action: string; title: string }>;
}): Promise<void> {
  if (!isPushNotificationSupported()) return;
  if (Notification.permission !== 'granted') return;

  const targetTab = params.tab || 'home';
  const targetUrl =
    params.url ||
    (targetTab && targetTab !== 'home'
      ? `/?tab=${encodeURIComponent(targetTab)}`
      : '/');

  try {
    const registration = await navigator.serviceWorker.ready;
    if (registration && typeof registration.showNotification === 'function') {
      const notifOptions: NotificationOptions & {
        actions?: Array<{ action: string; title: string }>;
      } = {
        body: params.body,
        icon: '/pwa-192x192.png',
        badge: '/favicon.png',
        tag: params.tag || 'pitifutari-alert',
        data: {
          tab: targetTab,
          url: targetUrl,
          action: params.action || '',
        },
      };
      if (params.actions && params.actions.length > 0) {
        notifOptions.actions = params.actions;
      }
      await registration.showNotification(params.title, notifOptions);
      return;
    }
  } catch {
    // Fallback to Notification constructor below
  }

  try {
    new Notification(params.title, {
      body: params.body,
      icon: '/pwa-192x192.png',
      tag: params.tag || 'pitifutari-alert',
    });
  } catch {
    // Ignore if browser blocks direct Notification constructor
  }
}

export interface FinancePettyCashNotificationPayload {
  mutationType: 'IN' | 'OUT';
  eventName: string;
  detail: string;
  amountFormatted: string;
  actorName: string;
  financeEmails: string[];
  currentUserIsFinance?: boolean;
}

/**
 * Dispatches targeted Petty Cash notifications (In-App + Push via `push_subscriptions`)
 * exclusively to users with the `finance` role.
 */
export async function dispatchFinancePettyCashNotification(
  payload: FinancePettyCashNotificationPayload
): Promise<void> {
  const prefix =
    payload.mutationType === 'IN'
      ? '[Uang Masuk Petty Cash]'
      : '[Pengeluaran Petty Cash]';
  const title = `${prefix} ${payload.eventName}`;
  const body = `${payload.detail} · ${payload.amountFormatted} (oleh ${payload.actorName})`;

  // 1. Lookup stored `push_subscriptions` for Finance emails
  const cleanEmails = Array.from(
    new Set(
      (payload.financeEmails || [])
        .map((e) => (e || '').trim().toLowerCase())
        .filter(Boolean)
    )
  );

  if (cleanEmails.length > 0) {
    try {
      const { data: subs } = await supabase
        .from('push_subscriptions')
        .select('email, endpoint, p256dh, auth, subscription')
        .in('email', cleanEmails);

      if (Array.isArray(subs) && subs.length > 0) {
        // Trigger optional Supabase Edge Function if deployed; safe no-op if absent
        await supabase.functions
          .invoke('send-push-notification', {
            body: {
              title,
              body,
              tab: 'pettycash',
              tag: `pc-finance-${payload.mutationType.toLowerCase()}-${Date.now()}`,
              subscriptions: subs,
            },
          })
          .catch(() => {});
      }
    } catch {
      // Safe fallback when push_subscriptions or Edge Function is unreachable
    }
  }

  // 2. If active session user is Finance, show local PWA notification immediately
  if (payload.currentUserIsFinance) {
    await showLocalPwaNotification({
      title,
      body,
      tag: `pc-finance-${payload.mutationType.toLowerCase()}-${Date.now()}`,
      tab: 'pettycash',
      url: '/?tab=pettycash',
    });
  }
}
