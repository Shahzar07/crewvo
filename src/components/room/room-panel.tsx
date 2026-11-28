"use client";

import { useState, useTransition } from "react";
import { ChevronRight, Minus, Plus } from "lucide-react";
import { Avatar, Meta, compact, cx } from "../ui";
import { setRoomAgent } from "@/app/w/actions";
import type { AuthorDTO, CardDTO } from "@/lib/types";

type Props = {
  workspace: { id: string; slug: string };
  room: { id: string; name: string };
  authors: AuthorDTO[];
  roomAgentIds: string[];
  roomUserIds: string[];
  availableAgents: { id: string; name: string; role: string; tone: string; handle: string }[];
  cards: CardDTO[];
  verbatim: number;
  unfolded: number;
};

export function RoomPanel(props: Props) {
  const [tab, setTab] = useState<"members" | "memory">("members");
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 shrink-0 items-center gap-1 border-b border-line px-3">
        {(["members", "memory"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={cx(
              "h-8 rounded-lg px-3 text-[13px] transition-colors",
              tab === t ? "bg-card text-text shadow-sm ring-1 ring-line" : "text-text-2 hover:bg-raised",
            )}
          >
            {t === "members" ? "Members" : "Memory"}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-4 scrollbar-quiet">{tab === "members" ? <Members {...props} /> : <Memory {...props} />}</div>
    </div>
  );
}

function Members({ workspace, room, authors, roomAgentIds, roomUserIds, availableAgents }: Props) {
  const [pending, start] = useTransition();
  const inRoom = availableAgents.filter((a) => roomAgentIds.includes(a.id));
  const outside = availableAgents.filter((a) => !roomAgentIds.includes(a.id));
  const people = authors.filter((a) => a.kind === "user" && roomUserIds.includes(a.id));

  const toggle = (agentId: string, join: boolean) => start(() => setRoomAgent(workspace.id, room.id, agentId, join));

  return (
    <div className={cx("flex flex-col gap-6", pending && "opacity-70")}>
      <div className="flex flex-col gap-2">
        <p className="text-[12px] font-medium text-muted">Agents in this room</p>
        {inRoom.length ? (
          inRoom.map((a) => (
            <Row key={a.id} name={a.name} sub={`@${a.handle} · ${a.role}`} kind="agent" tone={a.tone}>
              <IconBtn label={`Remove ${a.name}`} onClick={() => toggle(a.id, false)}>
                <Minus className="size-4" strokeWidth={1.5} />
              </IconBtn>
            </Row>
          ))
        ) : (
          <p className="text-[13px] text-text-2">None yet. Add one below.</p>
        )}
      </div>
      {outside.length ? (
        <div className="flex flex-col gap-2">
          <p className="text-[12px] font-medium text-muted">Add an agent</p>
          {outside.map((a) => (
            <Row key={a.id} name={a.name} sub={a.role} kind="agent" tone={a.tone}>
              <IconBtn label={`Add ${a.name}`} onClick={() => toggle(a.id, true)}>
                <Plus className="size-4" strokeWidth={1.5} />
              </IconBtn>
            </Row>
          ))}
        </div>
      ) : null}
      <div className="flex flex-col gap-2">
        <p className="text-[12px] font-medium text-muted">People</p>
        {people.map((p) => (
          <Row key={p.id} name={p.name} kind="user" />
        ))}
      </div>
      <p className="text-[12px] leading-[18px] text-muted">
        An agent only knows the rooms it has joined. Removing it stops it from seeing new messages here.
      </p>
    </div>
  );
}

function Memory({ cards, verbatim, unfolded }: Props) {
  const top = cards.filter((c) => !c.parentId);
  const childrenOf = (id: string) => cards.filter((c) => c.parentId === id);
  const folded = cards.filter((c) => c.level === 0).reduce((n, c) => n + c.sourceTokens, 0);
  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-2">
        <Stat label="Verbatim" value={String(verbatim)} hint="latest messages" />
        <Stat label="Folded" value={compact(folded)} hint="tokens in cards" />
      </dl>
      {top.length ? (
        <div className="flex flex-col gap-3">
          {top
            .slice()
            .reverse()
            .map((c) => (
              <CardStack key={c.id} card={c} childCount={childrenOf(c.id).length} />
            ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-line-strong p-4 text-[13px] leading-5 text-text-2">
          Nothing folded yet. Once older messages add up to about 20,000 tokens, a small model folds them into a card of about 1,200. The latest 32 messages always
          stay word for word, and the originals are never deleted.
          <span className="mt-2 block font-mono text-[12px] text-muted tabular">{unfolded} messages so far</span>
        </div>
      )}
    </div>
  );
}

function CardStack({ card, childCount }: { card: CardDTO; childCount: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      {card.level > 0 ? (
        <>
          <div className="absolute inset-x-2 -bottom-1.5 h-4 rounded-xl border border-line bg-card" />
          <div className="absolute inset-x-1 -bottom-[3px] h-4 rounded-xl border border-line bg-card" />
        </>
      ) : null}
      <button onClick={() => setOpen((o) => !o)} className="relative flex w-full flex-col gap-2 rounded-xl border border-line bg-card p-3 text-left shadow-sm transition-colors hover:border-line-strong">
        <div className="flex items-center gap-2">
          <ChevronRight className={cx("size-4 text-muted transition-transform", open && "rotate-90")} strokeWidth={1.5} />
          <span className="min-w-0 flex-1 truncate text-[13px] font-medium">{card.title}</span>
          <Meta>L{card.level}</Meta>
        </div>
        <Meta className="pl-6">
          {compact(card.sourceTokens)} tokens folded{childCount ? ` · ${childCount} cards` : ""}
        </Meta>
        {open ? <p className="whitespace-pre-wrap pl-6 text-[13px] leading-5 text-text-2">{card.summary}</p> : null}
      </button>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-line bg-card p-3">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="text-[20px] font-medium leading-6 tabular">{value}</dd>
      <dd className="text-[12px] text-muted">{hint}</dd>
    </div>
  );
}

function Row({ name, sub, kind, tone, children }: { name: string; sub?: string; kind: "user" | "agent"; tone?: string; children?: React.ReactNode }) {
  return (
    <div className="flex h-11 items-center gap-3">
      <Avatar name={name} kind={kind} tone={tone} size={28} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[14px] leading-5">{name}</span>
        {sub ? <span className="truncate text-[12px] leading-4 text-muted">{sub}</span> : null}
      </div>
      {children}
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="flex size-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-raised hover:text-text">
      {children}
    </button>
  );
}
