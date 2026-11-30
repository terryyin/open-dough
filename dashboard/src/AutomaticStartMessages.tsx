// Messages in the banner: why each automatic start of a named next story was
// held, across this machine's projects, newest first. The count is of the
// answered unread messages. A message's story opens through the page's story
// references, which leave the message unread and give their own unavailable
// feedback while this list stays open and readable.
import { useContext, useEffect, useId, useRef, useState } from "react";
import { Inbox } from "lucide-react";
import type {
  AutomaticStartMessage,
  AutomaticStartMessagesAnswer,
} from "./automaticStartMessage.ts";
import { messagesNotRead } from "./automaticStartMessagesReadSource.ts";
import { IconButton } from "./Icon.tsx";
import { Moment } from "./Moment.tsx";
import { useAutomaticStartMessagesReads } from "./pageReads.tsx";
import { projectLabel, useProjects } from "./projectList.tsx";
import { StoryNavigationOnPage } from "./storyNavigation.tsx";
import { StoryReferenceLink } from "./StoryReferenceLink.tsx";
import "./automatic-start-messages.css";

type Read =
  | { readonly kind: "reading" }
  | { readonly kind: "failed" }
  | AutomaticStartMessagesAnswer;

// Reads the inbox on arrival and again each time Messages opens; a read the
// page moved on from is cancelled and reports nothing.
function useMessages(open: boolean): Read {
  const read = useAutomaticStartMessagesReads();
  const [answer, setAnswer] = useState<Read>({ kind: "reading" });
  useEffect(() => {
    const controller = new AbortController();
    read(controller.signal).then(
      (answered) => {
        if (!controller.signal.aborted) setAnswer(answered);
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
  }, [read, open]);
  return answer;
}

export function MessagesControl() {
  const [open, setOpen] = useState(false);
  const answer = useMessages(open);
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
          <MessagesList answer={answer} />
        </section>
      )}
    </>
  );
}

function MessagesList({ answer }: { readonly answer: Read }) {
  switch (answer.kind) {
    case "reading":
      return <p>Reading messages…</p>;
    case "failed":
      return <p role="alert">{messagesNotRead}</p>;
    case "unreadable":
      return <p role="alert">The saved messages could not be read.</p>;
    case "messages":
      return answer.messages.length === 0 ? (
        <p>No messages.</p>
      ) : (
        <ol aria-label="Held automatic starts">
          {answer.messages.map((message) => (
            <MessageEntry key={message.id} message={message} />
          ))}
        </ol>
      );
  }
}

function MessageEntry({
  message,
}: {
  readonly message: AutomaticStartMessage;
}) {
  const navigation = useContext(StoryNavigationOnPage);
  const projects = useProjects();
  return (
    <li>
      <article
        aria-label={message.title}
        data-read={message.read ? "" : undefined}
      >
        <h2>
          {navigation === undefined ? (
            message.title
          ) : (
            <StoryReferenceLink
              sourceId={message.project}
              identity={message.identity}
              title={message.title}
            />
          )}
        </h2>
        <p className="messages-context">
          {projectLabel(projects, message.project)} · {message.identity}
          {!message.read && " · Unread"}
        </p>
        <p className="messages-reason">{message.reason}</p>
        {message.detail !== "" && (
          <p className="messages-detail">{message.detail}</p>
        )}
        <Moment at={new Date(message.heldAt)} />
      </article>
    </li>
  );
}
