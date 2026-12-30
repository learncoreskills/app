-- 099 US6: the only data the community service keeps (specs: data-model.md). No other column may be added
-- without a change to the privacy text and ADR-0010.
CREATE TABLE player (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  country TEXT,
  created_day TEXT NOT NULL
);

CREATE TABLE player_card (
  player_id TEXT NOT NULL REFERENCES player (id) ON DELETE CASCADE,
  card_id TEXT NOT NULL,
  PRIMARY KEY (player_id, card_id)
);

CREATE INDEX player_card_by_card ON player_card (card_id);
CREATE INDEX player_by_country ON player (country);
