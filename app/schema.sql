BEGIN IMMEDIATE;
CREATE TABLE IF NOT EXISTS session (digest TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS workspace (
 id TEXT PRIMARY KEY, session_digest TEXT NOT NULL REFERENCES session(digest),
 view TEXT NOT NULL, UNIQUE(session_digest,view)
);
CREATE TABLE IF NOT EXISTS policy (
 version TEXT PRIMARY KEY, digest TEXT NOT NULL, spec TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS profile (
 ws TEXT NOT NULL REFERENCES workspace(id), version INTEGER NOT NULL, body TEXT NOT NULL,
 PRIMARY KEY(ws,version)
);
CREATE TABLE IF NOT EXISTS fact (
 ws TEXT NOT NULL REFERENCES workspace(id), id TEXT NOT NULL, version INTEGER NOT NULL, body TEXT NOT NULL,
 PRIMARY KEY(ws,id,version)
);
CREATE TABLE IF NOT EXISTS posting (
 ws TEXT NOT NULL REFERENCES workspace(id), id TEXT NOT NULL, title TEXT NOT NULL, company TEXT NOT NULL,
 city TEXT NOT NULL, created TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'new',
 star INTEGER NOT NULL DEFAULT 0, excluded INTEGER NOT NULL DEFAULT 0, revision INTEGER NOT NULL DEFAULT 0,
 PRIMARY KEY(ws,id)
);
CREATE TABLE IF NOT EXISTS source (
 ws TEXT NOT NULL, posting TEXT NOT NULL, platform TEXT NOT NULL, url TEXT NOT NULL,
 PRIMARY KEY(ws,posting), FOREIGN KEY(ws,posting) REFERENCES posting(ws,id)
);
CREATE TABLE IF NOT EXISTS snapshot (
 ws TEXT NOT NULL, id TEXT NOT NULL, posting TEXT NOT NULL, version INTEGER NOT NULL,
 digest TEXT NOT NULL, jd TEXT NOT NULL, salary TEXT NOT NULL,
 PRIMARY KEY(ws,id), UNIQUE(ws,posting,version), FOREIGN KEY(ws,posting) REFERENCES posting(ws,id)
);
CREATE TABLE IF NOT EXISTS intake (
 ws TEXT NOT NULL REFERENCES workspace(id), id TEXT NOT NULL, body TEXT NOT NULL,
 decisions TEXT, receipt TEXT, created TEXT NOT NULL, PRIMARY KEY(ws,id)
);
CREATE TABLE IF NOT EXISTS task (
 ws TEXT NOT NULL, id TEXT NOT NULL, posting TEXT NOT NULL, snapshot TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN ('evaluation','draft')), idem TEXT NOT NULL, request TEXT NOT NULL,
 input TEXT NOT NULL, policy TEXT NOT NULL REFERENCES policy(version), profile INTEGER NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('queued','running','saved','done','failed','cancelled','unknown')),
 created TEXT NOT NULL, updated TEXT NOT NULL, error TEXT, result TEXT,
 PRIMARY KEY(ws,id), UNIQUE(ws,idem), FOREIGN KEY(ws,posting) REFERENCES posting(ws,id),
 FOREIGN KEY(ws,snapshot) REFERENCES snapshot(ws,id), FOREIGN KEY(ws,profile) REFERENCES profile(ws,version)
);
CREATE UNIQUE INDEX IF NOT EXISTS one_active ON task(ws) WHERE status IN ('queued','running','saved');
CREATE TABLE IF NOT EXISTS attempt (
 ws TEXT NOT NULL, task TEXT NOT NULL, phase TEXT NOT NULL, response TEXT, digest TEXT,
 PRIMARY KEY(ws,task), FOREIGN KEY(ws,task) REFERENCES task(ws,id)
);
CREATE TABLE IF NOT EXISTS event (
 seq INTEGER PRIMARY KEY, ws TEXT NOT NULL, task TEXT NOT NULL, status TEXT NOT NULL, at TEXT NOT NULL,
 FOREIGN KEY(ws,task) REFERENCES task(ws,id)
);
CREATE TABLE IF NOT EXISTS ledger (
 ws TEXT NOT NULL, task TEXT NOT NULL, change TEXT NOT NULL,
 units INTEGER NOT NULL CHECK(units >= 0), at TEXT NOT NULL,
 PRIMARY KEY(ws,task,change), FOREIGN KEY(ws,task) REFERENCES task(ws,id)
);
CREATE TABLE IF NOT EXISTS evaluation (
 ws TEXT NOT NULL, id TEXT NOT NULL, task TEXT NOT NULL, posting TEXT NOT NULL,
 snapshot TEXT NOT NULL, policy TEXT NOT NULL REFERENCES policy(version), profile INTEGER NOT NULL,
 body TEXT NOT NULL, created TEXT NOT NULL, PRIMARY KEY(ws,id), UNIQUE(ws,task),
 FOREIGN KEY(ws,task) REFERENCES task(ws,id), FOREIGN KEY(ws,posting) REFERENCES posting(ws,id),
 FOREIGN KEY(ws,snapshot) REFERENCES snapshot(ws,id), FOREIGN KEY(ws,profile) REFERENCES profile(ws,version)
);
CREATE TABLE IF NOT EXISTS evidence (
 ws TEXT NOT NULL, evaluation TEXT NOT NULL, id TEXT NOT NULL, body TEXT NOT NULL,
 PRIMARY KEY(ws,evaluation,id), FOREIGN KEY(ws,evaluation) REFERENCES evaluation(ws,id)
);
CREATE TABLE IF NOT EXISTS projection (
 ws TEXT NOT NULL, evaluation TEXT NOT NULL, body TEXT NOT NULL,
 PRIMARY KEY(ws,evaluation), FOREIGN KEY(ws,evaluation) REFERENCES evaluation(ws,id)
);
CREATE TABLE IF NOT EXISTS draft (
 ws TEXT NOT NULL, id TEXT NOT NULL, posting TEXT NOT NULL, version INTEGER NOT NULL, task TEXT,
 text TEXT NOT NULL, selected TEXT NOT NULL, cited TEXT NOT NULL, edited INTEGER NOT NULL,
 created TEXT NOT NULL, PRIMARY KEY(ws,id,version), UNIQUE(ws,task,version),
 FOREIGN KEY(ws,posting) REFERENCES posting(ws,id), FOREIGN KEY(ws,task) REFERENCES task(ws,id)
);
CREATE INDEX IF NOT EXISTS evaluation_posting ON evaluation(ws,posting,created);
CREATE INDEX IF NOT EXISTS snapshot_posting ON snapshot(ws,posting,version);
CREATE INDEX IF NOT EXISTS draft_posting ON draft(ws,posting,created);
PRAGMA user_version=1;
COMMIT;
