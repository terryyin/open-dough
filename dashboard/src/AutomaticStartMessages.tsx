// Messages in the banner: why each automatic start of a named next story was
// held, across this machine's projects, newest first. The count is of the
// answered unread messages. A message's story opens through the page's story
// references, which leave the message unread and give their own unavailable
// feedback while this list stays open and readable. Mark as read keeps the
// read on this machine; every open page reads the inbox again as its machine
// observations settle, so the mark reaches them, and a read mark this page
// confirmed outlasts an answer read before it.
import {
  useCallback,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { Inbox } from "lucide-react";
import { IconButton } from "./Icon.tsx";
import { MessagesList, type Read } from "./AutomaticStartMessagesList.tsx";
import { LaunchesOnPage } from "./pageLaunches.ts";
import {
  useAutomaticStartMessageReadMarks,
  useAutomaticStartMessagesReads,
} from "./pageReads.tsx";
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

// Reads the inbox on arrival, each time Messages opens and each time the
// page's machine observations settle; a read the page moved on from is
// cancelled and reports nothing. `markRead` answers whether the mark held.
function useMessages(
  open: boolean,
  observations: number,
): { answer: Read; markRead: (id: string) => Promise<boolean> } {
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
    const controller = new AbortController();
    read(controller.signal).then(
      (answered) => {
        if (!controller.signal.aborted)
          setAnswer(keepingMarks(answered, marked.current));
      },
      () => {
        if (!controller.signal.aborted)
          setAnswer((last) =>
            last.kind === "messages" ? last : { kind: "failed" },
          );
      },
    );
    return () => {
      controller.abort();
    };
  }, [read, open, observations]);
  return { answer, markRead };
}

export function MessagesControl() {
  const [open, setOpen] = useState(false);
  const observations = useContext(LaunchesOnPage)?.observations ?? 0;
  const { answer, markRead } = useMessages(open, observations);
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
