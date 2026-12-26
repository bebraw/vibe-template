import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import { isDeepStrictEqual } from "node:util";

export function wrangler(args, root, environment = process.env) {
  const env = { ...environment, WRANGLER_SEND_METRICS: "false" };
  execFileSync(process.execPath, [join(root, "node_modules/wrangler/bin/wrangler.js"), ...args], { cwd: root, env, stdio: "inherit" });
}

export async function probeRoutes({ hostname, paths, issuer }, fetchImpl = fetch) {
  const origin = "https://" + hostname;
  for (const path of paths) {
    const url = new URL(path, origin);
    if (!path.startsWith("/") || path.startsWith("//") || url.origin !== origin || url.pathname !== path)
      throw new Error("Expected an absolute path on the deployment hostname.");
    const response = await fetchImpl(url.href, { redirect: "manual", credentials: "omit", signal: AbortSignal.timeout(15000) });
    await response.body?.cancel();
    if (issuer) {
      const location = new URL(response.headers.get("location") || "/", url);
      if (
        ![301, 302, 303, 307, 308].includes(response.status) ||
        location.origin !== issuer ||
        location.pathname !== "/cdn-cgi/access/login/" + hostname
      )
        throw new Error("Expected the Cloudflare Access login redirect at " + path);
    } else if (response.status !== 200) throw new Error("Expected HTTP 200 at " + path);
  }
}

// The caller supplies the approved settings and renders the Worker config.
// Keep relative paths in the repository root and use one snapshot throughout.
export async function releaseWorker({ root, config, settings, verify, smoke, migration, run = wrangler, checkBefore = true }) {
  const path = join(root, ".wrangler-deploy-" + randomUUID() + ".json");
  const fileArgs = ["--config", path];
  const publish = ["deploy", ...fileArgs, "--experimental-provision=false", "--experimental-auto-create=false"];
  await writeFile(path, JSON.stringify(config), { flag: "wx", mode: 0o600 });
  try {
    await run([...publish, "--dry-run"], root);
    if (checkBefore) await smoke();
    if (migration) await run(["d1", "migrations", "apply", migration, "--remote", "--force", ...fileArgs], root);
    if (!isDeepStrictEqual(await verify(), settings)) throw new Error("Deployment target changed before publication.");
    await run(publish, root);
    if (!isDeepStrictEqual(await verify(), settings))
      throw new Error("Deployment target changed after publication. Check the live Worker.");
    await smoke();
  } finally {
    await unlink(path);
  }
}
