import os
from functools import lru_cache
from threading import Lock

from dotenv import load_dotenv
from sqlalchemy import (
    Boolean,
    Column,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    create_engine,
    event,
)

load_dotenv()
url = os.getenv("DATABASE_URL")
if not url and os.getenv("VERCEL"):
    raise RuntimeError("Configure DATABASE_URL")
engine = create_engine(
    (url or "sqlite:///tasks.sqlite3").replace(
        "postgresql://", "postgresql+psycopg://", 1
    ),
    pool_pre_ping=True,
)

if engine.dialect.name == "sqlite":

    @event.listens_for(engine, "connect")
    def enable_cascade(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")


schema = MetaData()
lists = Table(
    "lists",
    schema,
    Column("id", Integer, primary_key=True),
    Column("owner", String, index=True, nullable=False),
    Column("name", String, nullable=False),
)
items = Table(
    "items",
    schema,
    Column("id", Integer, primary_key=True),
    Column(
        "list_id",
        ForeignKey("lists.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    ),
    Column("text", String, nullable=False),
    Column("done", Boolean, default=False, nullable=False),
)


_schema_lock = Lock()


@lru_cache
def initialize():
    # Concurrent first requests can both miss the cache before either returns.
    with _schema_lock:
        schema.create_all(engine)
