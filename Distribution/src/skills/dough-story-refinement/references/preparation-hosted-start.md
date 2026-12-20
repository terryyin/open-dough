# Start preparation from a hosted launch

A cloud session's launch verified one published revision, and its hosted start
input binds the preparation `start` to it. Never write, complete, or correct
that input yourself, and never start without it by another command. Report the
receipt's `requestedRevision` and `observedRevision`, whatever its `status`.
Besides the statuses in
[Announce the preparation assignment](preparation-assignment.md#announce-the-preparation-assignment),
act on:

- `hosted-start-refused`: the input is missing, invalid, or made for another
  request; `problems` names each field. Stop and report them; a new launch
  from the project's board supplies a usable input.
- `hosted-revision-moved`: the target no longer stands at the requested
  revision. Nothing is assigned, and a workspace this start created is gone.
  Stop; preparing from the newer revision needs a new launch.
- `unpublished` with a `candidateSha`: rerun the same command, which
  continues the announcement if the remote accepted it and otherwise offers it
  again only while the target stands at the requested revision.
