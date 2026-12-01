import * as signalR from '@microsoft/signalr';

type Listener = (notification: any) => void;

let connection: signalR.HubConnection | null = null;
const listeners = new Set<Listener>();

function notifyListeners(data: any) {
  if (!data || typeof data !== 'object') return;
  for (const listener of listeners) {
    try {
      listener(data);
    } catch (err) {
      console.warn('[admin-signalr] listener error', err);
    }
  }
}

export function subscribeNotifications(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Vercel same-origin rewrites proxy HTTP/SSE to the API but WebSocket upgrades
 * usually fail — prefer SSE/LongPolling when hub is same-origin (empty base).
 */
export function signalRTransportsForHubBase(hubBaseUrl: string): signalR.HttpTransportType | undefined {
  const base = String(hubBaseUrl || '').trim();
  if (!base) {
    return signalR.HttpTransportType.ServerSentEvents | signalR.HttpTransportType.LongPolling;
  }
  return undefined;
}

export async function startAdminSignalR(token: string, hubBaseUrl: string) {
  if (!token) return;

  if (connection) {
    const state = connection.state;
    if (
      state === signalR.HubConnectionState.Connected ||
      state === signalR.HubConnectionState.Connecting ||
      state === signalR.HubConnectionState.Reconnecting
    ) {
      return;
    }
    try {
      await connection.stop();
    } catch {
      /* ignore */
    }
    connection = null;
  }

  const hubUrl = `${hubBaseUrl.replace(/\/$/, '')}/notificationHub`;
  const transport = signalRTransportsForHubBase(hubBaseUrl);
  connection = new signalR.HubConnectionBuilder()
    .withUrl(hubUrl, {
      accessTokenFactory: () => token,
      ...(transport != null ? { transport } : {}),
    })
    .withAutomaticReconnect([0, 2000, 10000, 30000])
    .build();

  connection.on('ReceiveNotification', notifyListeners);
  await connection.start();
}

export async function stopAdminSignalR() {
  if (!connection) return;
  try {
    await connection.stop();
  } catch {
    /* ignore */
  }
  connection = null;
}
