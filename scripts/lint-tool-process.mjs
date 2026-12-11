import { spawnSync } from "node:child_process";

export function reportError(command, error) {
  if (error?.code === "ENOENT") {
    console.error(
      `${command}: not found on PATH. Run npm ci to install eslint and prettier; shellcheck and shfmt come from your system package manager.`,
    );
  } else if (error) {
    console.error(`${command}: ${error.message}`);
  }
}

export function run(command, args, options = {}) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: "inherit",
    ...options,
  });
  reportError(command, result.error);
  return result;
}
