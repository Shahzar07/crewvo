import "server-only";
import { EventEmitter } from "node:events";

/**
 * In-process pub/sub for room events. One Node process serves SSE streams.
 * For more than one web node, swap this for Redis pub/sub (same interface).
 */
export type RoomEvent =
  | { type: "message"; id: string }
  | { type: "message_updated"; id: string }
  | { type: "typing"; agentId: string; name: string; on: boolean }
  | { type: "approval"; id: string; status: string };

const g = globalThis as unknown as { __crewvoBus?: EventEmitter };
const bus = g.__crewvoBus ?? (g.__crewvoBus = new EventEmitter().setMaxListeners(0));

export function publish(roomId: string, event: RoomEvent) {
  bus.emit(`room:${roomId}`, event);
}

export function subscribe(roomId: string, fn: (e: RoomEvent) => void) {
  bus.on(`room:${roomId}`, fn);
  return () => bus.off(`room:${roomId}`, fn);
}

export function publishWorkspace(workspaceId: string, event: { type: "approvals" | "rooms" }) {
  bus.emit(`ws:${workspaceId}`, event);
}

export function subscribeWorkspace(workspaceId: string, fn: (e: { type: string }) => void) {
  bus.on(`ws:${workspaceId}`, fn);
  return () => bus.off(`ws:${workspaceId}`, fn);
}
