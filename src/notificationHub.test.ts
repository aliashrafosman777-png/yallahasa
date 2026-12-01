import { describe, expect, it } from 'vitest';
import { HttpTransportType } from '@microsoft/signalr';
import { signalRTransportsForHubBase } from './notificationHub';

describe('signalRTransportsForHubBase', () => {
  it('uses SSE/LongPolling for same-origin Vercel proxy (empty base)', () => {
    const t = signalRTransportsForHubBase('');
    expect(t).toBe(HttpTransportType.ServerSentEvents | HttpTransportType.LongPolling);
  });

  it('leaves default transports when pointing at API host', () => {
    expect(signalRTransportsForHubBase('https://api-server.alifi-eg.com')).toBeUndefined();
  });
});
