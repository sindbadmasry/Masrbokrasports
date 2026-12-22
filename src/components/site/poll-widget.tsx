"use client";

import { useState, useTransition } from "react";
import { useLocalStorage } from "@/lib/hooks/use-local-storage";
import { motion } from "framer-motion";
import { CheckCircle2, Loader2, Vote } from "lucide-react";
import { voteAction } from "@/app/actions/public";
import { cn } from "@/lib/utils";
import { STATIC_PREVIEW, withBasePath } from "@/lib/static-preview";

export interface PollOptionView {
  id: string;
  label: string;
  image: string | null;
  votes: number;
}

export function PollWidget({
  pollId,
  question,
  options: initial,
  closed,
  showResults,
  labels,
}: {
  pollId: string;
  question: string;
  options: PollOptionView[];
  closed: boolean;
  showResults: boolean;
  labels: { vote: string; voted: string; alreadyVoted: string; closed: string; totalVotes: string; resultsHidden: string; error: string; rateLimited: string; staticNote: string };
}) {
  const [options, setOptions] = useState(initial);
  const [selected, setSelected] = useState<string | null>(null);
  const [localStatus, setStatus] = useState<"idle" | "voted" | "already" | "closed" | "error" | "limited" | "static">(
    STATIC_PREVIEW ? "static" : closed ? "closed" : "idle",
  );
  const [pending, start] = useTransition();
  const [votedMarker, setVotedMarker] = useLocalStorage(`poll_voted_${pollId}`);
  const status = localStatus === "idle" && votedMarker ? "already" : localStatus;

  const total = options.reduce((s, o) => s + o.votes, 0);
  const reveal = status !== "idle" && showResults;

  function submit() {
    if (!selected) return;
    start(async () => {
      try {
        const res = await voteAction({ poll_id: pollId, option_id: selected });
        if (res.ok) {
          setVotedMarker("1");
          setStatus("voted");
          if (res.data) {
            const map = new Map(res.data.results.map((r) => [r.option_id, r.votes]));
            setOptions((o) => o.map((x) => ({ ...x, votes: map.get(x.id) ?? x.votes })));
          }
        } else if (res.error === "already_voted") {
          setVotedMarker("1");
          setStatus("already");
        } else if (res.error === "closed") setStatus("closed");
        else if (res.error === "rate_limited") setStatus("limited");
        else setStatus("error");
      } catch {
        setStatus("error");
      }
    });
  }

  return (
    <div data-poll className="rounded-2xl border border-line bg-surface p-5">
      <p className="mb-4 flex items-center gap-2 text-lg font-black">
        <Vote className="text-brand" size={22} /> {question}
      </p>
      <fieldset className="space-y-2" disabled={status !== "idle" || pending}>
        <legend className="sr-only">{question}</legend>
        {options.map((o) => {
          const pct = total ? Math.round((o.votes / total) * 100) : 0;
          return (
            <label
              key={o.id}
              className={cn(
                "relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-xl border px-3 py-2.5 transition",
                selected === o.id ? "border-brand bg-brand-soft" : "border-line hover:border-white/25",
                status !== "idle" && "cursor-default",
              )}
            >
              {reveal && (
                <motion.span
                  aria-hidden
                  className="absolute inset-y-0 start-0 bg-brand/25"
                  initial={{ width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.8 }}
                />
              )}
              <input type="radio" name={`poll-${pollId}`} value={o.id} checked={selected === o.id} onChange={() => setSelected(o.id)} className="relative accent-[var(--brand)]" />
              {o.image && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={withBasePath(o.image)} alt="" width={36} height={36} className="relative h-9 w-9 rounded-full object-cover object-top" />
              )}
              <span className="relative flex-1 font-bold">{o.label}</span>
              {reveal && <span className="relative text-sm font-black tabular-nums">{pct}%</span>}
            </label>
          );
        })}
      </fieldset>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        {status === "idle" ? (
          <button
            type="button"
            onClick={submit}
            disabled={!selected || pending}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-5 font-bold text-white disabled:opacity-50"
          >
            {pending && <Loader2 size={16} className="animate-spin" />} {labels.vote}
          </button>
        ) : (
          <p role="status" className={cn("flex items-center gap-2 font-bold", status === "voted" ? "text-green-300" : "text-muted")}>
            {status === "voted" && <CheckCircle2 size={16} />}
            {status === "voted" && labels.voted}
            {status === "already" && labels.alreadyVoted}
            {status === "closed" && labels.closed}
            {status === "error" && labels.error}
            {status === "limited" && labels.rateLimited}
            {status === "static" && labels.staticNote}
          </p>
        )}
        {reveal ? (
          <span className="text-muted">
            {labels.totalVotes}: <b className="text-fg tabular-nums">{total}</b>
          </span>
        ) : (
          status !== "idle" && !showResults && <span className="text-muted">{labels.resultsHidden}</span>
        )}
      </div>
    </div>
  );
}
