import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { AppState } from 'react-native';
import { request, ApiError } from './client';
import { tokenStore } from './token';
type ChannelEvent = {
  kind?: string;
  target_type?: string;
  id?: string;
  presence?: { ids?: string[] };
  user_id?: string;
  sender?: string;
  text?: string;
  created_at?: string;
  typing?: boolean;
  expires_at?: string;
  reader?: string;
};
type Options = { show_activity: boolean; user_id: string; key: string | null; port: number };
type Listener = (event: string, data: ChannelEvent) => void;

export function useLive(channel: 'user' | string | null, listener: Listener) {
  const handler = useRef(listener);
  useLayoutEffect(() => {
    handler.current = listener;
  }, [listener]);
  const [state, setState] = useState<'offline' | 'live' | 'connecting'>('connecting');
  useFocusEffect(
    useCallback(() => {
      if (!channel) return;
      let socket: WebSocket | undefined;
      let timer: ReturnType<typeof setTimeout> | undefined;
      let idle: ReturnType<typeof setTimeout> | undefined;
      let attempt = 0;
      let active = true;
      let generation = 0;
      const stop = () => {
        generation++;
        clearTimeout(timer);
        clearTimeout(idle);
        socket?.close();
        socket = undefined;
      };
      const retry = () => {
        if (!active) return;
        setState('offline');
        clearTimeout(timer);
        timer = setTimeout(connect, Math.min(30000, 1000 * 2 ** Math.min(attempt++, 5)));
      };
      async function connect() {
        stop();
        const version = generation;
        setState('connecting');
        if (!active) return;
        try {
          if (!(await tokenStore.read())) return;
          const { data } = await request<{ data: Options }>('/me/realtime');
          if (!active || version !== generation) return;
          const presence = channel?.startsWith('online.');
          if (!data.key || (presence && !data.show_activity)) {
            setState('offline');
            return;
          }
          const base = new URL(process.env.EXPO_PUBLIC_API_URL!);
          const origin =
            process.env.EXPO_PUBLIC_REVERB_URL ||
            (base.protocol === 'https:' ? 'wss://' : 'ws://') + base.hostname + ':' + data.port;
          if (!__DEV__ && !origin.startsWith('wss://')) {
            setState('offline');
            return;
          }
          const name =
            (presence ? 'presence-' : 'private-') +
            (channel === 'user' ? 'users.' + data.user_id : channel);
          const ws = new WebSocket(
            origin + '/app/' + encodeURIComponent(data.key) + '?protocol=7&client=js&version=8.4.0',
          );
          socket = ws;
          const reset = () => {
            clearTimeout(idle);
            idle = setTimeout(() => ws.close(), 90000);
          };
          reset();
          ws.onclose = () => {
            if (active && generation === version) {
              clearTimeout(idle);
              retry();
            }
          };
          ws.onerror = () => ws.close();
          ws.onmessage = async (e) => {
            if (!active || version !== generation) return;
            try {
              reset();
              const packet = JSON.parse(e.data);
              const body =
                typeof packet.data === 'string' ? JSON.parse(packet.data || '{}') : packet.data;
              if (packet.event === 'pusher:ping') {
                ws.send(JSON.stringify({ event: 'pusher:pong', data: {} }));
                return;
              }
              if (packet.event === 'pusher:connection_established') {
                const auth = await request<{ auth: string; channel_data?: string }>(
                  '/broadcasting/auth',
                  {
                    method: 'POST',
                    body: { socket_id: body.socket_id, channel_name: name },
                  },
                );
                if (active && version === generation)
                  ws.send(
                    JSON.stringify({
                      event: 'pusher:subscribe',
                      data: { channel: name, auth: auth.auth, channel_data: auth.channel_data },
                    }),
                  );
              } else if (packet.event === 'pusher:error') ws.close();
              else if (packet.channel === name) {
                if (packet.event === 'pusher_internal:subscription_succeeded') {
                  setState('live');
                  attempt = 0;
                  handler.current('connected', body ?? {});
                } else handler.current(packet.event, body);
              }
            } catch (e) {
              if (version !== generation || !active) return;
              if (e instanceof ApiError && [401, 403].includes(e.status)) {
                setState('offline');
                stop();
              } else ws.close();
            }
          };
        } catch {
          if (active && version === generation) retry();
        }
      }
      void connect();
      const subscription = AppState.addEventListener('change', (status) => {
        if (status === 'active') void connect();
        else stop();
      });
      return () => {
        active = false;
        subscription.remove();
        stop();
      };
    }, [channel]),
  );
  return state;
}
