"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowUp, Hash, Layers, Lock, PanelRight, Wrench, X } from "lucide-react";
import { Avatar, Meta, cx } from "../ui";
import { RichText } from "./rich-text";
import { DraftCard } from "./draft-card";
import { RoomPanel } from "./room-panel";
import { sendMessage } from "@/app/w/actions";
import type { AuthorDTO, CardDTO, MessageDTO } from "@/lib/types";

type Props = {
  workspace: { id: string; slug: string };
  me: { id: string; name: string };
  room: { id: string; name: string; topic: string; visibility: string };
  initialMessages: MessageDTO[];
  authors: AuthorDTO[];
  roomAgentIds: string[];
  roomUserIds: string[];
  availableAgents: { id: string; name: string; role: string; tone: string; handle: string }[];
  cards: CardDTO[];
  verbatim: number;
  unfolded: number;
};

type RoomEvent =
  | { type: "message" | "message_updated"; id: string }
  | { type: "typing"; agentId: string; name: string; on: boolean }
  | { type: "approval"; id: string; status: string };

export function RoomView(props: Props) {
  const { workspace, me, room } = props;
  const [messages, setMessages] = useState<MessageDTO[]>(props.initialMessages);
  const [typing, setTyping] = useState<Record<string, string>>({});
  const [panel, setPanel] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const stick = useRef(true);
  const lastSeq = useRef(props.initialMessages.at(-1)?.seq ?? 0);

  useEffect(() => {
    setMessages(props.initialMessages);
    lastSeq.current = props.initialMessages.at(-1)?.seq ?? 0;
  }, [props.initialMessages]);

  const authors = useMemo(() => new Map(props.authors.map((a) => [a.id, a])), [props.authors]);
  const roomAgents = props.availableAgents.filter((a) => props.roomAgentIds.includes(a.id));
  const handles = props.availableAgents.map((a) => a.handle.toLowerCase());

  const pull = useCallback(async () => {
    const res = await fetch(`/api/rooms/${room.id}/messages?after=${lastSeq.current}`, { cache: "no-store" });
    if (!res.ok) return;
    const { messages: fresh } = (await res.json()) as { messages: MessageDTO[] };
    if (!fresh.length) return;
    lastSeq.current = Math.max(lastSeq.current, fresh.at(-1)!.seq);
    setMessages((cur) => {
      const seen = new Set(cur.map((m) => m.id));
      return [...cur.filter((m) => !m.id.startsWith("tmp_")), ...fresh.filter((m) => !seen.has(m.id))];
    });
  }, [room.id]);

  const refreshAll = useCallback(async () => {
    const res = await fetch(`/api/rooms/${room.id}/messages`, { cache: "no-store" });
    if (!res.ok) return;
    const { messages: all } = (await res.json()) as { messages: MessageDTO[] };
    setMessages(all);
    lastSeq.current = all.at(-1)?.seq ?? 0;
  }, [room.id]);

  useEffect(() => {
    const es = new EventSource(`/api/rooms/${room.id}/stream`);
    es.onmessage = (ev) => {
      const e = JSON.parse(ev.data) as RoomEvent;
      if (e.type === "message") void pull();
      else if (e.type === "approval" || e.type === "message_updated") void refreshAll();
      else if (e.type === "typing")
        setTyping((t) => {
          const next = { ...t };
          if (e.on) next[e.agentId] = e.name;
          else delete next[e.agentId];
          return next;
        });
    };
    es.onerror = () => {
      // The browser reconnects on its own; catch up on anything missed.
      setTimeout(() => void pull(), 1500);
    };
    return () => es.close();
  }, [room.id, pull, refreshAll]);

  useEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  const onScroll = () => {
    const el = scroller.current;
    if (el) stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  const send = async (text: string) => {
    const tmp: MessageDTO = {
      id: `tmp_${Date.now()}`,
      authorType: "user",
      authorId: me.id,
      kind: "text",
      body: text,
      meta: {},
      seq: Number.MAX_SAFE_INTEGER,
      folded: false,
      createdAt: new Date().toISOString(),
    };
    stick.current = true;
    setMessages((cur) => [...cur, tmp]);
    try {
      await sendMessage(workspace.id, room.id, text);
      await pull();
    } catch {
      setMessages((cur) => cur.map((m) => (m.id === tmp.id ? { ...m, meta: { error: true } } : m)));
    }
  };

  const typingNames = Object.values(typing);

  return (
    <div className="flex h-[calc(100dvh-56px)] lg:h-dvh">
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-4 sm:px-6">
          {room.visibility === "private" ? (
            <Lock className="size-4 text-muted" strokeWidth={1.5} />
          ) : (
            <Hash className="size-4 text-muted" strokeWidth={1.5} />
          )}
          <h1 className="text-[15px] font-medium">{room.name}</h1>
          {room.topic ? <p className="hidden min-w-0 truncate text-[13px] text-muted md:block">{room.topic}</p> : null}
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden items-center sm:flex">
              {roomAgents.slice(0, 5).map((a, i) => (
                <span key={a.id} className={cx("rounded-[9px] ring-2 ring-bg", i > 0 && "-ml-1.5")} title={`${a.name}, ${a.role}`}>
                  <Avatar name={a.name} kind="agent" tone={a.tone} size={24} />
                </span>
              ))}
            </div>
            <button
              onClick={() => setPanel((p) => !p)}
              className={cx(
                "flex h-8 items-center gap-2 rounded-lg px-2.5 text-[13px] transition-colors",
                panel ? "bg-raised text-text" : "text-text-2 hover:bg-raised hover:text-text",
              )}
              aria-pressed={panel}
            >
              <PanelRight className="size-4" strokeWidth={1.5} />
              <span className="hidden sm:inline">Members and memory</span>
            </button>
          </div>
        </header>

        <div ref={scroller} onScroll={onScroll} className="flex-1 overflow-y-auto scrollbar-quiet">
          <div className="mx-auto flex max-w-[860px] flex-col px-4 py-6 sm:px-6">
            <RoomStart room={room} agents={roomAgents} cards={props.cards.length} />
            {messages.map((m, i) => (
              <MessageRow
                key={m.id}
                message={m}
                prev={messages[i - 1]}
                author={m.authorId ? authors.get(m.authorId) : undefined}
                handles={handles}
                workspaceId={workspace.id}
              />
            ))}
            {typingNames.length ? (
              <div className="flex items-center gap-3 py-2 pl-11 text-[13px] text-muted" aria-live="polite">
                <Dots />
                {typingNames.join(", ")} {typingNames.length > 1 ? "are" : "is"} working
              </div>
            ) : null}
          </div>
        </div>

        <Composer agents={roomAgents} onSend={send} roomName={room.name} />
      </section>

      {panel ? (
        <>
          <div className="fixed inset-0 z-30 bg-black/30 xl:hidden" onClick={() => setPanel(false)} />
          <aside className="fixed inset-y-0 right-0 z-40 w-[340px] max-w-[90vw] border-l border-line bg-sidebar xl:static xl:z-auto">
            <button onClick={() => setPanel(false)} className="absolute right-3 top-3 flex size-8 items-center justify-center rounded-lg text-muted hover:bg-raised xl:hidden" aria-label="Close panel">
              <X className="size-4" strokeWidth={1.5} />
            </button>
            <RoomPanel {...props} />
          </aside>
        </>
      ) : null}
    </div>
  );
}

function RoomStart({ room, agents, cards }: { room: Props["room"]; agents: Props["availableAgents"]; cards: number }) {
  return (
    <div className="mb-6 flex flex-col gap-2 border-b border-line pb-6">
      <h2 className="text-[22px] font-medium tracking-[-0.01em]">#{room.name}</h2>
      <p className="max-w-[60ch] text-[14px] text-text-2">
        {room.topic ? `${room.topic.replace(/[.\s]+$/, "")}. ` : ""}
        {agents.length
          ? `${listNames(agents.map((a) => a.name))} ${agents.length > 1 ? "work" : "works"} here, and ${agents.length > 1 ? "each sees" : "sees"} only the rooms ${agents.length > 1 ? "they have" : "it has"} joined.`
          : "No agents in this room yet. Add one from Members and memory."}
      </p>
      {cards ? (
        <p className="flex items-center gap-2 text-[13px] text-muted">
          <Layers className="size-4" strokeWidth={1.5} />
          Older messages are folded into {cards} memory {cards === 1 ? "card" : "cards"}. Everything is still below.
        </p>
      ) : null}
    </div>
  );
}

function listNames(names: string[]) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function MessageRow({
  message: m,
  prev,
  author,
  handles,
  workspaceId,
}: {
  message: MessageDTO;
  prev?: MessageDTO;
  author?: AuthorDTO;
  handles: string[];
  workspaceId: string;
}) {
  const time = new Date(m.createdAt);
  if (m.kind === "notice" && m.authorType === "system") {
    return (
      <div className="flex items-center gap-3 py-3 text-[13px] text-muted">
        <span className="h-px flex-1 bg-line" />
        <span className="max-w-[70%] text-center">{m.body}</span>
        <span className="h-px flex-1 bg-line" />
      </div>
    );
  }
  const grouped =
    prev &&
    prev.authorId === m.authorId &&
    prev.authorType === m.authorType &&
    prev.kind !== "notice" &&
    m.kind !== "draft" &&
    time.getTime() - new Date(prev.createdAt).getTime() < 5 * 60_000;
  const name = author?.name ?? (m.authorType === "agent" ? "Agent" : "Someone");
  const failed = m.meta.error;
  const pending = m.id.startsWith("tmp_");

  return (
    <div className={cx("group flex gap-3", grouped ? "pt-1" : "pt-4", pending && "opacity-60")}>
      <div className="w-8 shrink-0">
        {!grouped ? <Avatar name={name} kind={author?.kind ?? (m.authorType === "agent" ? "agent" : "user")} tone={author?.tone} size={32} /> : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {!grouped ? (
          <div className="flex items-baseline gap-2">
            <span className="text-[14px] font-medium">{name}</span>
            {author?.kind === "agent" ? <span className="text-[13px] text-muted">{author.role}</span> : null}
            <Meta>{time.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}</Meta>
          </div>
        ) : null}
        {m.kind === "draft" ? (
          <DraftCard workspaceId={workspaceId} approval={m.approval} agentName={name} fallbackBody={m.body} />
        ) : (
          <div className={cx("text-[15px] leading-[23px]", failed ? "text-text-2" : "text-text")}>
            {failed && m.authorType === "agent" ? (
              <p className="rounded-lg border border-line bg-raised px-3 py-2 text-[14px] text-text-2">{m.body}</p>
            ) : (
              <RichText text={m.body} handles={handles} />
            )}
            {failed && m.authorType === "user" ? <p className="mt-1 text-[13px] text-negative">Not sent. Check your connection and try again</p> : null}
          </div>
        )}
        {m.meta.toolCalls?.length ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
            {m.meta.toolCalls.map((t, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted">
                <Wrench className="size-3" strokeWidth={1.5} />
                {t.tool.toLowerCase()}
                {t.ok ? "" : " (failed)"}
              </span>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Dots() {
  return (
    <span className="flex items-center gap-1" aria-hidden>
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-1.5 rounded-full bg-[color:var(--muted)]" style={{ animation: `dot 1.2s ${i * 0.15}s infinite` }} />
      ))}
    </span>
  );
}

function Composer({ agents, onSend, roomName }: { agents: Props["availableAgents"]; onSend: (t: string) => Promise<void>; roomName: string }) {
  const [text, setText] = useState("");
  const [pending, start] = useTransition();
  const [menu, setMenu] = useState<{ query: string; index: number } | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);

  const matches = menu ? agents.filter((a) => a.handle.startsWith(menu.query.toLowerCase()) || a.name.toLowerCase().startsWith(menu.query.toLowerCase())) : [];

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "0px";
    el.style.height = `${Math.min(200, el.scrollHeight)}px`;
  }, [text]);

  const onChange = (value: string) => {
    setText(value);
    const el = ref.current;
    const caret = el?.selectionStart ?? value.length;
    const m = value.slice(0, caret).match(/(^|\s)@([a-z0-9]*)$/i);
    setMenu(m ? { query: m[2], index: 0 } : null);
  };

  const insert = (handle: string) => {
    const el = ref.current;
    const caret = el?.selectionStart ?? text.length;
    const before = text.slice(0, caret).replace(/@([a-z0-9]*)$/i, `@${handle} `);
    const next = before + text.slice(caret);
    setText(next);
    setMenu(null);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(before.length, before.length);
    });
  };

  const submit = () => {
    const value = text.trim();
    if (!value || pending) return;
    setText("");
    setMenu(null);
    start(() => onSend(value));
  };

  return (
    <div className="shrink-0 px-4 pb-4 sm:px-6">
      <div className="relative mx-auto max-w-[860px]">
        {menu && matches.length ? (
          <div className="absolute bottom-full left-0 mb-2 w-72 rounded-xl border border-line bg-card p-1 shadow-md rise" role="listbox">
            {matches.map((a, i) => (
              <button
                key={a.id}
                onMouseDown={(e) => {
                  e.preventDefault();
                  insert(a.handle);
                }}
                className={cx("flex h-10 w-full items-center gap-2.5 rounded-lg px-2 text-left", i === menu.index ? "bg-raised" : "hover:bg-raised")}
                role="option"
                aria-selected={i === menu.index}
              >
                <Avatar name={a.name} kind="agent" tone={a.tone} size={24} />
                <span className="text-[14px] font-medium">{a.name}</span>
                <span className="truncate text-[13px] text-muted">{a.role}</span>
              </button>
            ))}
          </div>
        ) : null}
        <div className="flex items-end gap-2 rounded-2xl border border-line-strong bg-card p-2 shadow-sm transition-[border-color,box-shadow] focus-within:border-accent focus-within:ring-2 focus-within:ring-[color:var(--focus)]/30">
          <textarea
            ref={ref}
            value={text}
            rows={1}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (menu && matches.length) {
                if (e.key === "ArrowDown") {
                  e.preventDefault();
                  setMenu({ ...menu, index: (menu.index + 1) % matches.length });
                  return;
                }
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  setMenu({ ...menu, index: (menu.index - 1 + matches.length) % matches.length });
                  return;
                }
                if (e.key === "Enter" || e.key === "Tab") {
                  e.preventDefault();
                  insert(matches[menu.index].handle);
                  return;
                }
                if (e.key === "Escape") {
                  setMenu(null);
                  return;
                }
              }
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                submit();
              }
            }}
            placeholder={agents.length ? `Message #${roomName}, @ to mention an agent` : `Message #${roomName}`}
            className="max-h-[200px] min-h-9 flex-1 resize-none bg-transparent px-2 py-[7px] text-[15px] leading-[22px] outline-none placeholder:text-muted"
          />
          <button
            onClick={submit}
            disabled={!text.trim() || pending}
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary transition-[background-color,opacity,transform] hover:bg-primary-hover active:scale-[0.97] disabled:opacity-30"
            aria-label="Send"
          >
            <ArrowUp className="size-4" strokeWidth={2} />
          </button>
        </div>
        <p className="mt-2 hidden px-2 text-[12px] text-muted sm:block">
          Enter to send, Shift and Enter for a new line. Agents draft anything that leaves the workspace; a person approves it.
        </p>
      </div>
    </div>
  );
}
