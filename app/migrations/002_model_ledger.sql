BEGIN IMMEDIATE;
CREATE TABLE model_cost (
 ws TEXT NOT NULL,
 task TEXT NOT NULL,
 day TEXT NOT NULL,
 session_digest TEXT NOT NULL,
 scope TEXT NOT NULL CHECK(scope IN ('product','eval')),
 phase TEXT NOT NULL CHECK(phase IN ('reserved','settled','released','unknown')),
 reserved_micro INTEGER NOT NULL CHECK(reserved_micro > 0),
 billed_micro INTEGER CHECK(billed_micro >= 0),
 binding TEXT NOT NULL,
 input_bound INTEGER NOT NULL,
 output_bound INTEGER NOT NULL,
 metadata TEXT NOT NULL,
 PRIMARY KEY(ws,task),
 FOREIGN KEY(ws,task) REFERENCES task(ws,id)
);
CREATE INDEX model_cost_day ON model_cost(day,phase);
CREATE INDEX model_cost_session ON model_cost(session_digest,phase);
CREATE TABLE model_breaker (
 id INTEGER PRIMARY KEY CHECK(id=1),
 reason TEXT NOT NULL,
 updated TEXT NOT NULL
);
CREATE TABLE draft_provenance (
 ws TEXT NOT NULL, id TEXT NOT NULL, version INTEGER NOT NULL,
 body TEXT NOT NULL, PRIMARY KEY(ws,id,version),
 FOREIGN KEY(ws,id,version) REFERENCES draft(ws,id,version)
);
PRAGMA user_version=2;
COMMIT;
