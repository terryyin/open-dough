// Messages in the banner: why each automatic start of a named next story was
// held, across this machine's projects, newest first. The count is of the
// answered unread messages. A message's story opens through the page's story
// references, which leave the message unread and give their own unavailable
// feedback while this list stays open and readable. Mark as read keeps the
// read on this machine; every visible page refreshes its inbox, so the mark
// reaches them, and a read mark this page
// confirmed outlasts an answer read before it.
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Inbox } from "lucide-react";
import { IconButton } from "./Icon.tsx";
import { MessagesList, type Read } from "./AutomaticStartMessagesList.tsx";
import {
  useAutomaticStartMessageReadMarks,
  useAutomaticStartMessagesReads,
} from "./pageReads.tsx";
import { checkIntervalMs } from "./revisionCheckSchedule.ts";
import "./automatic-start-messages.css";

// An answer with every read mark this page confirmed kept read.
function keepingMarks(answer: Read, marked: ReadonlySet<string>): Read {
  if (answer.kind !== "messages") return answer;
  return {
    ...answer,
    messages: answer.messages.map((message) =>
      marked.has(message.id) ? { ...message, read: true } : message,
    ),
  };
}

// The inbox can change independently of the machine-session overview.
function useMessages(open: boolean): {
  answer: Read;
  markRead: (id: string) => Promise<boolean>;
} {
  const read = useAutomaticStartMessagesReads();
  const mark = useAutomaticStartMessageReadMarks();
  const marked = useRef(new Set<string>());
  const [answer, setAnswer] = useState<Read>({ kind: "reading" });
  const markRead = useCallback(
    (id: string) =>
      mark(id).then(
        (answered) => {
          marked.current.add(id);
          setAnswer(keepingMarks(answered, marked.current));
          return true;
        },
        () => false,
      ),
    [mark],
  );
  useEffect(() => {
    let controller: AbortController | undefined;
    let next: ReturnType<typeof setTimeout> | undefined;
    const refresh = async () => {
      const pending = new AbortController();
      controller = pending;
      try {
        const answered = await read(pending.signal);
        if (!pending.signal.aborted)
          setAnswer(keepingMarks(answered, marked.current));
      } catch {
        if (!pending.signal.aborted)
          setAnswer((last) =>
            last.kind === "messages" ? last : { kind: "failed" },
          );
      }
      if (!pending.signal.aborted)
        next = setTimeout(() => {
          void refresh();
        }, checkIntervalMs);
    };
    const stop = () => {
      controller?.abort();
      clearTimeout(next);
    };
    const visibilityChanged = () => {
      stop();
      if (document.visibilityState !== "hidden") void refresh();
    };
    document.addEventListener("visibilitychange", visibilityChanged);
    visibilityChanged();
    return () => {
      document.removeEventListener("visibilitychange", visibilityChanged);
      stop();
    };
  }, [read, open]);
  return { answer, markRead };
}

export function MessagesControl() {
  const [open, setOpen] = useState(false);
  const { answer, markRead } = useMessages(open);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const panelId = useId();
  const unread =
    answer.kind === "messages"
      ? answer.messages.filter((message) => !message.read).length
      : 0;
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);
  return (
    <>
      <IconButton
        ref={button}
        label="Messages"
        icon={Inbox}
        groupClassName="messages-control"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (open) close();
          else setOpen(true);
        }}
      >
        {unread > 0 && (
          <span className="control-counts">
            <span
              role="img"
              className="control-count control-count-problem"
              aria-label={`${unread} unread`}
            >
              {unread}
            </span>
          </span>
        )}
      </IconButton>
      {open && (
        <section
          ref={panel}
          id={panelId}
          className="messages-panel"
          role="dialog"
          aria-label="Messages"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            close();
          }}
        >
          <MessagesList answer={answer} markRead={markRead} />
        </section>
      )}
    </>
  );
}
