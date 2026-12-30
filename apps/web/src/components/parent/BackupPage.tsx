import { listChildProfiles } from "@learncoreskills/profiles";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

import { BackupCryptoError, MIN_PASSPHRASE_LENGTH, decryptBackup, encryptBackup } from "../../backup/crypto.js";
import { GistError, createGistClient } from "../../backup/gistClient.js";
import { mergeSides } from "../../backup/merge.js";
import { buildBackupPayload, buildPayloadFromChildren, restoreMathTips, splitBackupPayload, type RestoredChild } from "../../backup/payload.js";
import { loadedAliasMap, resolveCompetencyIds } from "../../domain/curriculum/aliasMap.js";
import { useProfiles } from "../../hooks/useProfiles.js";
import type { PlainStringKey } from "../../i18n/strings.js";
import { useTranslation } from "../../i18n/useTranslation.js";
import { importReplacingExisting } from "../../io/importChild.js";
import { BuildInfo } from "../BuildInfo.js";
import { AdultCheck } from "./AdultCheck.js";
import { ImportConflictDialog } from "./ImportConflictDialog.js";

import "../../docs.css";

type Busy = "backup" | "restore" | "delete" | "sync" | null;

function errorKey(error: unknown): PlainStringKey {
  if (error instanceof GistError) return `backup.error.${error.kind}` as PlainStringKey;
  if (error instanceof BackupCryptoError) {
    return error.reason === "bad-envelope" ? "backup.error.badEnvelope" : "backup.error.wrongPassphrase";
  }
  return "backup.error.unknown";
}

/** Opt-in encrypted backup to the parent's own secret GitHub gist (spec 090). Secrets live in state only. */
export function BackupPage() {
  const { t, lang } = useTranslation();
  const { refresh } = useProfiles();
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [token, setToken] = useState("");
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [busy, setBusy] = useState<Busy>(null);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; key: PlainStringKey } | null>(null);
  const [pending, setPending] = useState<RestoredChild[] | null>(null);
  const [queue, setQueue] = useState<RestoredChild[]>([]);
  const client = useRef(createGistClient()).current;

  useEffect(
    () => () => {
      setToken("");
      setPass("");
      setPass2("");
    },
    [],
  );

  function clearSecrets(): void {
    setToken("");
    setPass("");
    setPass2("");
  }

  const passTooShort = pass.length < MIN_PASSPHRASE_LENGTH;
  const mismatch = pass !== pass2;
  const hasToken = token.trim().length > 0;

  async function run(kind: Exclude<Busy, null>, work: () => Promise<PlainStringKey | void>): Promise<void> {
    setBusy(kind);
    setMessage(null);
    try {
      const okKey = await work();
      if (okKey) setMessage({ kind: okKey.startsWith("backup.error.") ? "error" : "ok", key: okKey });
    } catch (error) {
      setMessage({ kind: "error", key: errorKey(error) });
    } finally {
      clearSecrets();
      setBusy(null);
    }
  }

  const doBackup = () =>
    run("backup", async () => {
      const tk = token.trim();
      const envelope = JSON.stringify(await encryptBackup(await buildBackupPayload(window.localStorage), pass));
      const id = await client.findBackup(tk);
      if (id) await client.update(tk, id, envelope);
      else await client.create(tk, envelope);
      return "backup.done";
    });

  const doRestore = () =>
    run("restore", async () => {
      const tk = token.trim();
      const id = await client.findBackup(tk);
      if (!id) throw new GistError("notFound");
      let envelope: unknown;
      try {
        envelope = JSON.parse(await client.read(tk, id));
      } catch (error) {
        if (error instanceof GistError) throw error;
        throw new BackupCryptoError("bad-envelope");
      }
      const plain = await decryptBackup(envelope, pass);
      const split = splitBackupPayload(plain, {
        resolveCompetencyIds: (cid: string) => resolveCompetencyIds(loadedAliasMap(), cid),
      });
      if (!split.ok) return "backup.error.invalidShape";
      setPending(split.children);
    });

  const doDelete = () =>
    run("delete", async () => {
      const tk = token.trim();
      const id = await client.findBackup(tk);
      if (!id) throw new GistError("notFound");
      await client.remove(tk, id);
      return "backup.deleted";
    });

  /**
   * Two-device sync (099 US7): pull and decrypt the saved copy, merge it with this device, write what this device
   * holds, then save the merged copy. A child only in the saved copy is listed for the parent to confirm.
   * A wrong passphrase fails before anything is written.
   */
  const doSync = () =>
    run("sync", async () => {
      const tk = token.trim();
      const now = Date.now();
      const resolvers = { resolveCompetencyIds: (cid: string) => resolveCompetencyIds(loadedAliasMap(), cid) };
      const local = splitBackupPayload(await buildBackupPayload(window.localStorage, now), resolvers);
      if (!local.ok) return "backup.error.invalidShape";
      const id = await client.findBackup(tk);
      let remote: { savedAt: number; children: RestoredChild[] } = { savedAt: 0, children: [] };
      if (id) {
        let envelope: unknown;
        try {
          envelope = JSON.parse(await client.read(tk, id));
        } catch (error) {
          if (error instanceof GistError) throw error;
          throw new BackupCryptoError("bad-envelope");
        }
        const split = splitBackupPayload(await decryptBackup(envelope, pass), resolvers);
        if (!split.ok) return "backup.error.invalidShape";
        remote = split;
      }
      const merged = mergeSides(local, remote);
      const waiting = new Set(merged.remoteOnly);
      for (const child of merged.children) {
        if (waiting.has(child.parsed.profile.id)) continue;
        await importReplacingExisting(child.parsed);
        restoreMathTips(window.localStorage, child.parsed.profile.id, child.mathTips);
      }
      const envelope = JSON.stringify(await encryptBackup(buildPayloadFromChildren(merged.children, now), pass));
      if (id) await client.update(tk, id, envelope);
      else await client.create(tk, envelope);
      refresh();
      if (waiting.size > 0) setPending(merged.children.filter((c) => waiting.has(c.parsed.profile.id)));
      return "backup.synced";
    });

  /** Writes queued children one at a time; an id collision stops at the existing conflict dialog. */
  async function processQueue(items: RestoredChild[]): Promise<void> {
    const existing = new Set(listChildProfiles(window.localStorage).map((c) => c.id));
    const rest = [...items];
    try {
      while (rest.length > 0) {
        const next = rest[0]!;
        if (existing.has(next.parsed.profile.id)) {
          setQueue(rest);
          return;
        }
        await importReplacingExisting(next.parsed);
        restoreMathTips(window.localStorage, next.parsed.profile.id, next.mathTips);
        rest.shift();
      }
      setQueue([]);
      refresh();
      setMessage({ kind: "ok", key: "backup.restored" });
    } catch {
      setQueue([]);
      setMessage({ kind: "error", key: "backup.error.storageFailed" });
    }
  }

  function advance(): void {
    const rest = queue.slice(1);
    setQueue([]);
    void processQueue(rest);
  }

  if (!adult) {
    return (
      <div className="docs-theme">
        <main className="docs-main">
          <AdultCheck onPass={() => setAdult(true)} />
        </main>
      </div>
    );
  }

  const canBackup = consent && hasToken && !passTooShort && !mismatch && busy === null;
  const canRestore = consent && hasToken && !passTooShort && busy === null;
  const canDelete = consent && hasToken && busy === null;
  const conflict = queue[0];

  return (
    <div className="docs-theme">
      <main className="docs-main">
        <div className="card">
          <h1>{t("backup.heading")}</h1>
          <p>{t("backup.intro")}</p>
          <p>
            {t("backup.dataLoss")} <Link to={`/${lang}/parent`}>{t("backup.exportLink")}</Link>
          </p>
          <label>
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />{" "}
            {t("backup.consent")}
          </label>
        </div>
        <form className="card" autoComplete="off" onSubmit={(e) => e.preventDefault()}>
          <p>{t("backup.tokenHelp")}</p>
          <label>
            {t("backup.tokenLabel")}{" "}
            <input type="password" autoComplete="off" value={token} onChange={(e) => setToken(e.target.value)} />
          </label>
          <p>{t("backup.passphraseHint")}</p>
          <label>
            {t("backup.passphraseLabel")}{" "}
            <input type="password" autoComplete="off" value={pass} onChange={(e) => setPass(e.target.value)} />
          </label>
          <label>
            {t("backup.passphraseConfirmLabel")}{" "}
            <input type="password" autoComplete="off" value={pass2} onChange={(e) => setPass2(e.target.value)} />
          </label>
          {pass.length > 0 && passTooShort && <p role="alert">{t("backup.passphraseTooShort")}</p>}
          {pass2.length > 0 && mismatch && <p role="alert">{t("backup.passphraseMismatch")}</p>}
          <p>{t("backup.lossWarning")}</p>
          <p>{t("backup.syncHelp")}</p>
          <button type="button" className="btn btn-teal" disabled={!canBackup} onClick={() => void doBackup()}>
            {t("backup.backupNow")}
          </button>{" "}
          <button type="button" className="btn btn-teal" disabled={!canBackup} onClick={() => void doSync()}>
            {t("backup.sync")}
          </button>{" "}
          <button type="button" className="btn btn-ghost" disabled={!canRestore} onClick={() => void doRestore()}>
            {t("backup.restore")}
          </button>{" "}
          <button type="button" className="btn btn-danger" disabled={!canDelete} onClick={() => void doDelete()}>
            {t("backup.delete")}
          </button>
        </form>
        {busy !== null && <p role="status">{t("backup.working")}</p>}
        {message !== null && <p role={message.kind === "error" ? "alert" : "status"}>{t(message.key)}</p>}
        {pending !== null && (
          <div className="card" role="region" aria-label={t("backup.summary.ariaLabel")}>
            <p>{t("backup.summary.found")}</p>
            <ul>
              {pending.map((c) => (
                <li key={c.parsed.profile.id}>{c.parsed.profile.alias}</li>
              ))}
            </ul>
            <button
              type="button"
              className="btn btn-teal"
              onClick={() => {
                const items = pending;
                setPending(null);
                void processQueue(items);
              }}
            >
              {t("backup.summary.confirm")}
            </button>{" "}
            <button type="button" className="btn btn-ghost" onClick={() => setPending(null)}>
              {t("backup.summary.cancel")}
            </button>
          </div>
        )}
        {conflict !== undefined && (
          <ImportConflictDialog
            parsed={conflict.parsed}
            onResolved={(childId) => {
              restoreMathTips(window.localStorage, childId, conflict.mathTips);
              advance();
            }}
            onFailed={() => {
              setQueue([]);
              setMessage({ kind: "error", key: "backup.error.storageFailed" });
            }}
            onCancel={advance}
          />
        )}
      </main>
      <BuildInfo />
    </div>
  );
}
