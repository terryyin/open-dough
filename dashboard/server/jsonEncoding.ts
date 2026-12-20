// HTTP content negotiation for serialized local dashboard answers. Machine
// sessions can supply a shared encoding while Board reads encode on demand.
import { promisify } from "node:util";
import { gzip } from "node:zlib";

export const gzipJson = promisify(gzip);

// An HTTP Semantics §12.5.3 qvalue, or undefined when malformed.
function qvalue(parameters: readonly string[]): number | undefined {
  for (const parameter of parameters) {
    const [name, value] = parameter.split("=").map((part) => part.trim());
    if (name?.toLowerCase() !== "q") continue;
    return value !== undefined &&
      /^(?:0(?:\.[0-9]{0,3})?|1(?:\.0{0,3})?)$/.test(value)
      ? Number(value)
      : undefined;
  }
  return 1;
}

// Whether an `Accept-Encoding` field value accepts gzip: named, or `*` when it
// is not, with a nonzero weight. A request without the field is answered
// unencoded, as an unknown caller's.
function acceptsGzip(field: string | undefined): boolean {
  if (field === undefined) return false;
  let named: number | undefined;
  let any: number | undefined;
  for (const member of field.split(",")) {
    const [coding = "", ...parameters] = member.split(";");
    const name = coding.trim().toLowerCase();
    const weight = qvalue(parameters) ?? 0;
    if (name === "gzip" || name === "x-gzip") named ??= weight;
    else if (name === "*") any ??= weight;
  }
  return (named ?? any ?? 0) > 0;
}

async function encodedFor(
  acceptEncoding: string | undefined,
  gzipped: () => Promise<Buffer>,
): Promise<Buffer | undefined> {
  if (!acceptsGzip(acceptEncoding)) return undefined;
  try {
    return await gzipped();
  } catch {
    // The same JSON unencoded still answers the caller.
    return undefined;
  }
}

export async function encodedJson(
  acceptEncoding: string | undefined,
  serialized: string,
  gzipped?: () => Promise<Buffer>,
) {
  const encoded = gzipped
    ? await encodedFor(acceptEncoding, gzipped)
    : undefined;
  const body = encoded ?? Buffer.from(serialized);
  return {
    headers: {
      "Content-Length": String(body.length),
      ...(gzipped && { Vary: "Accept-Encoding" }),
      ...(encoded !== undefined && { "Content-Encoding": "gzip" }),
    },
    body,
  };
}
