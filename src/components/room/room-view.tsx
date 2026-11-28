"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { ArrowUp, AtSign, Bot, Hash, Layers, Lock, PanelRight, X } from "lucide-react";
import { Avatar, Meta, cx } from "../ui";
import { RichText } from "./rich-text";
import { AppIcon, toolkitFromTool } from "../app-icon";
import { toolkitName } from "@/lib/catalog";
import { DraftCard } from "./draft-card";
import { RoomPanel } from "./room-panel";
import { markRoomRead, sendMessage } from "@/app/w/actions";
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
  const readTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    setMessages(props.initialMessages);
    lastSeq.current = props.initialMessages.at(-1)?.seq ?? 0;
  }, [props.initialMessages]);

  const authors = useMemo(() => new Map(props.authors.map((a) => [a.id, a])), [props.authors]);
  const roomAgents = props.availableAgents.filter((a) => props.roomAgentIds.includes(a.id));
  const handles = props.availableAgents.map((a) => a.handle.toLowerCase());

  const markRead = useCallback(() => {
    clearTimeout(readTimer.current);
    readTimer.current = setTimeout(() => void markRoomRead(workspace.id, room.id).catch(() => {}), 800);
  }, [workspace.id, room.id]);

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
    markRead();
  }, [room.id, markRead]);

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
    es.onerror = () => setTimeout(() => void pull(), 1500);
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
  const people = props.roomUserIds.length;

  return (
    <div className="flex h-[calc(100dvh-56px)] lg:h-dvh">
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center gap-3 border-b border-line px-4 sm:px-6">
          <span className="flex size-9 items-center justify-center rounded-full bg-raised text-text-2">
            {room.visibility === "private" ? <Lock className="size-4" strokeWidth={1.5} /> : <Hash className="size-4" strokeWidth={1.5} />}
          </span>
          <div className="flex min-w-0 flex-col">
            <h1 className="truncate text-[15px] font-semibold leading-5">{room.name}</h1>
            <p className="truncate text-[12px] leading-4 text-muted">
              {people} {people === 1 ? "person" : "people"}, {roomAgents.length} {roomAgents.length === 1 ? "agent" : "agents"}
              {room.topic ? ` · ${room.topic}` : ""}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden items-center sm:flex">
              {roomAgents.slice(0, 5).map((a, i) => (
                <span key={a.id} className={cx("rounded-[10px] ring-2 ring-[color:var(--bg)]", i > 0 && "-ml-2")} title={`${a.name}, ${a.role}`}>
                  <Avatar name={a.name} kind="agent" tone={a.tone} size={28} />
                </span>
              ))}
            </div>
            <button
              onClick={() => setPanel((p) => !p)}
              className={cx("flex size-9 items-center justify-center rounded-lg transition-colors", panel ? "bg-raised text-text" : "text-text-2 hover:bg-raised hover:text-text")}
              aria-pressed={panel}
              aria-label="Members and memory"
              title="Members and memory"
            >
              <PanelRight className="size-[18px]" strokeWidth={1.5} />
            </button>
          </div>
        </header>

        <div ref={scroller} onScroll={onScroll} className="flex-1 overflow-y-auto scrollbar-quiet">
          <div className="mx-auto flex max-w-[820px] flex-col px-4 pt-8 pb-6 sm:px-8">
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
              <div className="flex items-center gap-3 py-3 pl-12 text-[13px] text-muted" aria-live="polite">
                <span className="flex items-center gap-1 rounded-full bg-raised px-3 py-2" aria-hidden>
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-1.5 rounded-full bg-[color:var(--muted)]" style={{ animation: `dot 1.2s ${i * 0.15}s infinite` }} />
                  ))}
                </span>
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
            <button onClick={() => setPanel(false)} className="absolute top-4 right-3 flex size-8 items-center justify-center rounded-lg text-muted hover:bg-raised xl:hidden" aria-label="Close panel">
              <X className="size-4" strokeWidth={1.5} />
            </button>
            <RoomPanel {...props} />
          </aside>
        </>
      ) : null}
    </div>
  );
}

function listNames(names: string[]) {
  if (names.length < 2) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function RoomStart({ room, agents, cards }: { room: Props["room"]; agents: Props["availableAgents"]; cards: number }) {
  return (
    <div className="mb-8 flex flex-col gap-3">
      <div className="flex items-center">
        {agents.slice(0, 4).map((a, i) => (
          <span key={a.id} className={cx("rounded-[14px] ring-[3px] ring-[color:var(--bg)]", i > 0 && "-ml-3")}>
            <Avatar name={a.name} kind="agent" tone={a.tone} size={44} />
          </span>
        ))}
      </div>
      <h2 className="display-soft text-[26px] leading-8">#{room.name}</h2>
      <p className="max-w-[60ch] text-[14px] leading-[22px] text-text-2">
        {room.topic ? `${room.topic.replace(/[.\s]+$/, "")}. ` : ""}
        {agents.length
          ? `${listNames(agents.map((a) => a.name))} ${agents.length > 1 ? "work" : "works"} here. Mention one to hand over a task. Agents see only the rooms they have joined.`
          : "No agents in this room yet. Add one from the members panel."}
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
    // Older builds posted a notice for each approval decision; the draft card shows it now.
    if (m.meta.approvalId) return null;
    return (
      <div className="flex justify-center py-3">
        <span className="max-w-[80%] rounded-full bg-raised px-3 py-1 text-center text-[12px] leading-[18px] text-text-2">{m.body}</span>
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
  const isAgent = m.authorType === "agent";
  const name = author?.name ?? (isAgent ? "Agent" : "Someone");
  const failed = m.meta.error;
  const pending = m.id.startsWith("tmp_");

  return (
    <div className={cx("group flex gap-3", grouped ? "pt-1.5" : "pt-5", pending && "opacity-60")}>
      <div className="w-9 shrink-0">{!grouped ? <Avatar name={name} kind={isAgent ? "agent" : "user"} tone={author?.tone} size={36} /> : null}</div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
        {!grouped ? (
          <div className="flex items-baseline gap-2">
            <span className="text-[14px] font-semibold">{name}</span>
            {isAgent && author?.role ? (
              <span className="inline-flex items-center gap-1 text-[12px] text-accent-ink">
                {author.role}
                <Bot className="size-3.5" strokeWidth={1.5} />
              </span>
            ) : null}
            <Meta className="opacity-0 transition-opacity group-hover:opacity-100">{time.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" })}</Meta>
          </div>
        ) : null}
        {m.kind === "draft" ? (
          <DraftCard workspaceId={workspaceId} approval={m.approval} agentName={name} agentTone={author?.tone} fallbackBody={m.body} />
        ) : failed && isAgent ? (
          <p className="max-w-[640px] rounded-2xl border border-dashed border-line-strong px-4 py-2.5 text-[14px] leading-[22px] text-text-2">{m.body}</p>
        ) : (
          <div
            className={cx(
              "max-w-[640px] rounded-[20px] rounded-tl-[6px] px-4 py-2.5 text-[15px] leading-[23px] text-text",
              isAgent ? "bg-card shadow-[0_0_0_0.5px_var(--line-strong),0_1px_3px_rgb(15_14_13/0.05)]" : "bg-raised",
            )}
          >
            <RichText text={m.body} handles={handles} />
          </div>
        )}
        {failed && m.authorType === "user" ? <p className="text-[13px] text-negative">Not sent. Check your connection and try again</p> : null}
        {m.meta.toolCalls?.length ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {m.meta.toolCalls.map((t, i) => {
              const memory = t.tool.startsWith("memory_");
              const app = memory ? null : toolkitFromTool(t.tool);
              const label = memory
                ? { memory_search: "Searched memory", memory_inspect: "Read a memory card", memory_unfold: "Unfolded a memory card" }[t.tool] ?? "Memory"
                : `${toolkitName(app!)} · ${t.tool.split("_").slice(1).join(" ").toLowerCase()}`;
              return (
                <span key={i} className="inline-flex h-7 items-center gap-1.5 rounded-full bg-card pr-3 pl-1 text-[12px] text-text-2 shadow-[0_0_0_0.5px_var(--line-strong)]">
                  {memory ? (
                    <span className="flex size-5 items-center justify-center rounded-full bg-raised text-muted">
                      <Layers className="size-3" strokeWidth={1.75} />
                    </span>
                  ) : (
                    <AppIcon app={app!} size={20} />
                  )}
                  {label}
                  {t.ok ? null : <span className="text-negative">· failed</span>}
                </span>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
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
    const caret = ref.current?.selectionStart ?? value.length;
    const m = value.slice(0, caret).match(/(^|\s)@([a-z0-9]*)$/i);
    setMenu(m ? { query: m[2], index: 0 } : null);
  };

  const insert = (handle: string) => {
    const el = ref.current;
    const caret = el?.selectionStart ?? text.length;
    const before = text.slice(0, caret).replace(/@([a-z0-9]*)$/i, `@${handle} `);
    setText(before + text.slice(caret));
    setMenu(null);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(before.length, before.length);
    });
  };

  const mention = () => {
    const el = ref.current;
    const next = text && !text.endsWith(" ") ? `${text} @` : `${text}@`;
    setText(next);
    setMenu({ query: "", index: 0 });
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(next.length, next.length);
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
    <div className="shrink-0 px-4 pb-5 sm:px-8">
      <div className="relative mx-auto max-w-[820px]">
        {menu && matches.length ? (
          <div className="absolute bottom-full left-0 mb-2 w-72 rounded-xl border border-line-strong bg-card p-1 shadow-md rise" role="listbox">
            {matches.map((a, i) => (
              <button
                key={a.id}
                onMouseDown={(e) => {
                  e.preventDefault();
                  insert(a.handle);
                }}
                className={cx("flex h-11 w-full items-center gap-2.5 rounded-lg px-2 text-left", i === menu.index ? "bg-raised" : "hover:bg-raised")}
                role="option"
                aria-selected={i === menu.index}
              >
                <Avatar name={a.name} kind="agent" tone={a.tone} size={28} />
                <span className="text-[14px] font-medium">{a.name}</span>
                <span className="truncate text-[13px] text-muted">{a.role}</span>
              </button>
            ))}
          </div>
        ) : null}
        <div className="rounded-[22px] bg-card shadow-[0_0_0_0.5px_var(--line-strong),0_4px_16px_rgb(15_14_13/0.06)] transition-shadow focus-within:shadow-[0_0_0_1px_var(--muted),0_8px_28px_rgb(15_14_13/0.09)]">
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
            placeholder={`Message #${roomName}`}
            className="block max-h-[200px] min-h-[48px] w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-[15px] leading-[22px] outline-none"
          />
          <div className="flex items-center gap-1 px-2 pb-2">
            <button onClick={mention} className="flex size-8 items-center justify-center rounded-lg text-muted hover:bg-raised hover:text-text" aria-label="Mention an agent" title="Mention an agent">
              <AtSign className="size-[18px]" strokeWidth={1.5} />
            </button>
            <span className="ml-1 hidden text-[12px] text-placeholder sm:inline">Agents draft anything that leaves the workspace</span>
            <button
              onClick={submit}
              disabled={!text.trim() || pending}
              className="ml-auto flex size-8 items-center justify-center rounded-lg bg-primary text-on-primary transition-[background-color,opacity,transform] hover:bg-primary-hover active:scale-[0.97] disabled:opacity-25"
              aria-label="Send"
            >
              <ArrowUp className="size-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
