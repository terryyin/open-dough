import type { RecordedLaunchRequest } from "./launchRequest.ts";

// The saved request carries choices. Cloud's turn events carry neither value.
export function CloudOpeningSettings({
  request,
}: {
  readonly request: Pick<RecordedLaunchRequest, "model" | "effort">;
}) {
  return (
    <table
      className="session-entry-cloud-settings"
      aria-label="Cloud opening settings"
    >
      <thead>
        <tr>
          <th scope="col">Setting</th>
          <th scope="col">Requested</th>
          <th scope="col">Opening turn</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">Model</th>
          <td>{request.model ?? "Default"}</td>
          <td>Unknown</td>
        </tr>
        <tr>
          <th scope="row">Reasoning effort</th>
          <td>{request.effort ?? "Default"}</td>
          <td>Unknown</td>
        </tr>
      </tbody>
    </table>
  );
}
