// SPDX-License-Identifier: AGPL-3.0-only
import { ApiError } from "../domain.js";
import type { ConnectionRepository } from "./repository.js";
import type { SecretStore } from "./secrets.js";

export class ConnectionCoordinator {
  /** Present key = lock held; value = FIFO of waiting grants. */
  private queues = new Map<string, Array<() => void>>();
  readonly pending = new Map<string, Map<string, { created: string[]; retired: string[]; generation: string }>>();

  /**
   * Reconcile under the workspace lock so a staged value remains available until its fate is known. Call it while
   * holding the lock. A holder that can abort passes its `lease`: the repository read then stays outside the
   * critical section, so a stalled read cannot keep the lock, and only the cleanup is critical.
   */
  async reconcile(connections: ConnectionRepository, secrets: SecretStore, workspace: string, id: string, lease?: WorkspaceLease) {
    const pending = this.pending.get(workspace)?.get(id);
    if (!pending) return undefined;
    let current: Awaited<ReturnType<ConnectionRepository["get"]>>;
    try { current = await connections.get(workspace, id); }
    catch { throw new ApiError(503, "save_outcome_unknown", "connection save outcome could not be determined"); }
    const cleanup = async () => {
      // The read ran outside the critical section: act only on the save it was made for.
      const saves = this.pending.get(workspace);
      if (saves?.get(id) !== pending) return undefined;
      const committed = current?.generation === pending.generation;
      for (const name of committed ? pending.retired : pending.created) await secrets.delete(workspace, name);
      saves.delete(id);
      if (!saves.size) this.pending.delete(workspace);
      return committed ? current : undefined;
    };
    return lease ? lease.critical(cleanup) : cleanup();
  }

  /**
   * Serialize work per workspace. A queued acquisition is removed when `signal` aborts, so cancelled waiters never
   * stay chained behind a stalled holder. A holder whose signal aborts gives up the lock as soon as it is outside
   * a `critical` section; critical sections (reconciliation writes) always finish under the lock. An abort before
   * `work` starts rejects without running it, and an aborted holder cannot start another critical section.
   */
  async withWorkspace<T>(workspace: string, work: (lease: WorkspaceLease) => Promise<T>, signal?: AbortSignal): Promise<T> {
    const release = await this.acquire(workspace, signal);
    // The signal can abort between the grant and this continuation.
    if (signal?.aborted) { release(); throw signal.reason; }
    let critical = 0;
    let abandoned = false;
    const onAbort = () => { abandoned = true; if (!critical) release(); };
    signal?.addEventListener("abort", onAbort, { once: true });
    const lease: WorkspaceLease = {
      critical: async (fn) => {
        if (abandoned) throw signal!.reason;
        critical++;
        try { return await fn(); }
        finally { critical--; if (abandoned && !critical) release(); }
      },
    };
    try {
      return await work(lease);
    } finally {
      signal?.removeEventListener("abort", onAbort);
      release();
    }
  }

  /** Number of queued (not yet granted) waiters for a workspace; for tests. */
  waiting(workspace: string): number { return this.queues.get(workspace)?.length ?? 0; }

  private acquire(workspace: string, signal?: AbortSignal): Promise<() => void> {
    signal?.throwIfAborted();
    let queue = this.queues.get(workspace);
    const make = () => {
      let done = false;
      return () => {
        if (done) return;
        done = true;
        const q = this.queues.get(workspace)!;
        const next = q.shift();
        if (next) next(); else this.queues.delete(workspace);
      };
    };
    if (!queue) {
      this.queues.set(workspace, []);
      return Promise.resolve(make());
    }
    queue = this.queues.get(workspace)!;
    return new Promise((resolve, reject) => {
      const grant = () => { signal?.removeEventListener("abort", onAbort); resolve(make()); };
      const onAbort = () => {
        const i = queue!.indexOf(grant);
        if (i >= 0) queue!.splice(i, 1);
        reject(signal!.reason);
      };
      queue!.push(grant);
      signal?.addEventListener("abort", onAbort, { once: true });
    });
  }
}

export interface WorkspaceLease {
  /** Run `fn` so that an aborted holder keeps the lock until it finishes. */
  critical<R>(fn: () => Promise<R>): Promise<R>;
}
