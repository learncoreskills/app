import "../../docs.css";
import { siteConfig, type SiteConfig } from "../../config/siteConfig.js";
import { creatureName, lookOf } from "../../domain/sea/creatures.js";
import { useProfiles } from "../../hooks/useProfiles.js";
import { removeFriend, useQuest } from "../../hooks/useQuest.js";
import { GUEST_ID } from "../../storage/guest.js";
import { NotFoundPage } from "../NotFoundPage.js";

function PlayerFriends({ childId, alias }: { childId: string; alias: string }) {
  const { quest, change } = useQuest(childId);
  return (
    <section>
      <h2>{alias}</h2>
      {quest.friends.length === 0 ? (
        <p>No friends.</p>
      ) : (
        <ul>
          {quest.friends.map((id) => (
            <li key={id}>
              {creatureName(id) || id} (step {lookOf(quest, id)}){" "}
              <button type="button" className="btn btn-danger" onClick={() => change((q) => removeFriend(q, id))}>
                Delete {creatureName(id) || id}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Temporary owner tool (/admin/friends, linked nowhere): remove friends won on this device. Turn off with `adminEnabled`. */
export function AdminFriendsPage({ config = siteConfig }: { config?: SiteConfig }) {
  const { children } = useProfiles();
  if (!config.adminEnabled) return <NotFoundPage />;
  return (
    <div className="docs-theme">
      <main className="docs-main">
        <div className="card">
          <h1>Admin: friends</h1>
          <p>This device only. A friend comes back if its stars still earn it, or if an older backup is restored.</p>
          <PlayerFriends childId={GUEST_ID} alias="Guest" />
          {children.map((c) => (
            <PlayerFriends key={c.id} childId={c.id} alias={c.alias} />
          ))}
        </div>
      </main>
    </div>
  );
}
