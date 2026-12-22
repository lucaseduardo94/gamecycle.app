-- Not deployed. Apply to a dedicated D1 only after source permission, free-tier QA and user approval.
CREATE TABLE IF NOT EXISTS ark_history_runs (
 slot INTEGER PRIMARY KEY,
 captured_at INTEGER NOT NULL,
 reported INTEGER NOT NULL,
 population INTEGER NOT NULL,
 leaderboard TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS ark_history_shards (
 shard INTEGER NOT NULL,
 slot INTEGER NOT NULL,
 payload TEXT NOT NULL,
 PRIMARY KEY(shard,slot)
) WITHOUT ROWID;
