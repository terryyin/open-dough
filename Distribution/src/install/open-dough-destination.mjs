// @ts-check
import { lstatSync } from "node:fs";
import { dirname, join } from "node:path";

/** Mirror the shell file predicates when a directory cannot be searched.
 * @param {string} path
 */
function visibleEntry(path) {
  try {
    return lstatSync(path, { throwIfNoEntry: false });
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error.code === "EACCES" || error.code === "EPERM")
    )
      return undefined;
    throw error;
  }
}

/** @param {import("./open-dough-installation.mjs").NativeRoot} native @param {readonly string[]} files */
export function unsafeDestination({ platform, root }, files) {
  for (const path of [dirname(root), root]) {
    const entry = visibleEntry(path);
    if (entry?.isSymbolicLink()) {
      return `Unsafe destination: ${platform} skill root ${root} uses a symlink at ${path}.`;
    }
    if (entry && !entry.isDirectory()) {
      return `Unsafe destination: ${platform} skill root ${root} has a non-directory path component at ${path}.`;
    }
  }

  const recovery = "Move the conflicting entry aside, then retry.";
  const checkedDirectories = new Set();
  for (const file of files) {
    let path = root;
    const components = file.split("/");
    for (const component of components.slice(0, -1)) {
      path = join(path, component);
      if (checkedDirectories.has(path)) continue;
      const entry = visibleEntry(path);
      if (entry && !entry.isDirectory()) {
        return `Unsafe destination collision: expected a managed directory at ${path}. ${recovery}`;
      }
      checkedDirectories.add(path);
    }
    path = join(root, file);
    const entry = visibleEntry(path);
    if (entry && !entry.isFile()) {
      return `Unsafe destination collision: expected a managed file at ${path}. ${recovery}`;
    }
  }
  return undefined;
}
