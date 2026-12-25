"use client";

import { useEffect, useRef, useState } from "react";
import { API_URL } from "@/lib/api";
import type { Score } from "@/lib/types";

/**
 * Cliente WebSocket del screener.
 *
 * CONTRATO (lo que tiene que empujar el backend):
 *   - Endpoint:  ws://<API>/api/v1/ws/screener?interval=<intervalo>
 *   - Mensaje:   un array JSON de Scores (mismo shape que GET /quant/score/{symbol}),
 *                o un objeto { "data": Score[] }, o un Score suelto.
 *   - Cada mensaje actualiza las filas en tiempo real (score, action, precio, soporte...).
 *   - El backend decide cada cuánto y para qué símbolos los empuja (ej. tus favoritos).
 *   - El intervalo (1m/5m/1h/4h/1d/...) viaja en la query: al cambiarlo se reconecta.
 */
export function useScreenerSocket(onScores: (scores: Score[]) => void, interval = "1d") {
  const [connected, setConnected] = useState(false);
  const cbRef = useRef(onScores);
  const wsUrl = API_URL.replace(/^http/, "ws") + `/api/v1/ws/screener?interval=${interval}`;

  useEffect(() => {
    cbRef.current = onScores;
  }, [onScores]);

  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnect: ReturnType<typeof setTimeout> | null = null;
    let closed = false;

    const connect = () => {
      try {
        ws = new WebSocket(wsUrl);
      } catch {
        return;
      }
      ws.onopen = () => setConnected(true);
      ws.onmessage = (e) => {
        try {
          const payload = JSON.parse(e.data);
          let scores: Score[] = [];
          if (Array.isArray(payload)) scores = payload;
          else if (payload && Array.isArray(payload.data)) scores = payload.data;
          else if (payload && payload.symbol) scores = [payload];
          if (scores.length) cbRef.current(scores);
        } catch {
          /* mensaje no-JSON: ignorar */
        }
      };
      ws.onclose = () => {
        setConnected(false);
        if (!closed) reconnect = setTimeout(connect, 3000);
      };
      ws.onerror = () => ws?.close();
    };

    connect();
    return () => {
      closed = true;
      if (reconnect) clearTimeout(reconnect);
      ws?.close();
    };
  }, [wsUrl]);

  return connected;
}
