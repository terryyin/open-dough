// The Messages dialog's list (`./AutomaticStartMessages.tsx`): each held
// automatic start with its story, project, reason, detail and time, and Mark
// as read on an unread one. A confirmed mark moves focus to its entry, so the
// dialog keeps focus once the button is gone.
import { useContext, useRef, useState } from "react";
import type {
  AutomaticStartMessage,
  AutomaticStartMessagesAnswer,
} from "./automaticStartMessage.ts";
import {
  messageNotMarked,
  messagesNotRead,
} from "./automaticStartMessagesReadSource.ts";
import { Moment } from "./Moment.tsx";
import { projectLabel, useProjects } from "./projectList.tsx";
import { StoryNavigationOnPage } from "./storyNavigation.tsx";
import { StoryReferenceLink } from "./StoryReferenceLink.tsx";

// The inbox as this page last answered it.
export type Read =
  | { readonly kind: "reading" }
  | { readonly kind: "failed" }
  | AutomaticStartMessagesAnswer;

export type MarkRead = (id: string) => Promise<boolean>;

export function MessagesList({
  answer,
  markRead,
}: {
  readonly answer: Read;
  readonly markRead: MarkRead;
}) {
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
            <MessageEntry
              key={message.id}
              message={message}
              markRead={markRead}
            />
          ))}
        </ol>
      );
  }
}

function MessageEntry({
  message,
  markRead,
}: {
  readonly message: AutomaticStartMessage;
  readonly markRead: MarkRead;
}) {
  const navigation = useContext(StoryNavigationOnPage);
  const [failed, setFailed] = useState(false);
  const entry = useRef<HTMLElement>(null);
  const projects = useProjects();
  return (
    <li>
      <article
        ref={entry}
        tabIndex={-1}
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
        {!message.read && (
          <button
            type="button"
            onClick={() => {
              void markRead(message.id).then((held) => {
                setFailed(!held);
                if (held) entry.current?.focus();
              });
            }}
          >
            Mark as read
          </button>
        )}
        {failed && <p role="alert">{messageNotMarked}</p>}
      </article>
    </li>
  );
}
