"""SQLite transactions for the standalone product."""
from contextlib import closing, contextmanager
from datetime import UTC, datetime
from hashlib import sha256
from pathlib import Path
import json
import sqlite3
import uuid


def uid():
    return str(uuid.uuid4())


def now():
    return datetime.now(UTC).isoformat(timespec='microseconds')


def dump(obj):
    return json.dumps(obj, ensure_ascii=False, sort_keys=True, separators=(',', ':'), allow_nan=False)


def digest(text):
    return sha256(text.encode('utf-8')).hexdigest()


class Problem(Exception):
    def __init__(self, status, code, message):
        self.status, self.code, self.message = status, code, message
        super().__init__(code)


def found(row):
    if row is None:
        raise Problem(404, 'not_found', '找不到该工作区内的记录。')
    return row


class Database:
    def __init__(self, path):
        self.path = path

    def connect(self):
        cx = sqlite3.connect(self.path, timeout=5, isolation_level=None)
        cx.row_factory = sqlite3.Row
        cx.execute('PRAGMA foreign_keys=ON')
        return cx

    def initialize(self):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with closing(self.connect()) as cx:
            version = cx.execute('PRAGMA user_version').fetchone()[0]
            if version not in (0, 1, 2):
                raise RuntimeError('unsupported database version')
            if version == 0 and cx.execute("SELECT 1 FROM sqlite_master WHERE type='table'").fetchone():
                raise RuntimeError('non-product database')
            cx.execute('PRAGMA journal_mode=WAL')
            if version == 0:
                cx.executescript(Path(__file__).with_name('schema.sql').read_text(encoding='utf-8'))
            if version < 2:
                migration = Path(__file__).with_name('migrations') / '002_model_ledger.sql'
                cx.executescript(migration.read_text(encoding='utf-8'))

    @contextmanager
    def transaction(self, write=False):
        with closing(self.connect()) as cx:
            cx.execute('BEGIN IMMEDIATE' if write else 'BEGIN')
            try:
                yield cx
                cx.commit()
            except BaseException:
                cx.rollback()
                raise
