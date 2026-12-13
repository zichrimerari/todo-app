import base64
import os
from functools import lru_cache
from typing import Annotated

import jwt
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, StringConstraints
from sqlalchemy import (
    Boolean,
    Column,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    create_engine,
    delete,
    event,
    insert,
    literal,
    select,
    update,
)

load_dotenv()
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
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


@lru_cache
def initialize():
    schema.create_all(engine)


@lru_cache
def clerk():
    key = os.getenv("NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY", "")
    if not key.startswith(("pk_test_", "pk_live_")):
        raise HTTPException(503, "Clerk is not configured")
    domain = base64.b64decode(key.split("_", 2)[2] + "==").decode().removesuffix("$")
    issuer = "https://" + domain
    return issuer, jwt.PyJWKClient(issuer + "/.well-known/jwks.json", timeout=5)


def owner(auth: HTTPAuthorizationCredentials = Depends(HTTPBearer())):
    issuer, keys = clerk()
    origin = (
        os.getenv("APP_ORIGIN")
        or "https://" + os.environ["VERCEL_PROJECT_PRODUCTION_URL"]
    )
    try:
        key = keys.get_signing_key_from_jwt(auth.credentials)
        claims = jwt.decode(
            auth.credentials,
            key.key,
            algorithms=["RS256"],
            issuer=issuer,
            options={"require": ["exp", "iat", "nbf", "sub", "sid", "azp"]},
        )
    except jwt.PyJWKClientConnectionError:
        raise HTTPException(503, "Unable to check session")
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid or expired session")
    if claims["azp"] != origin or claims.get("sts") == "pending":
        raise HTTPException(403, "Session not allowed")
    initialize()
    return claims["sub"]


User = Annotated[str, Depends(owner)]


class ListName(BaseModel):
    name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)
    ]


class Task(BaseModel):
    text: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=1, max_length=500)
    ]


class Change(Task):
    done: bool


@app.middleware("http")
async def prevent_cache(request, call_next):
    response = await call_next(request)
    response.headers["Cache-Control"] = "private, no-store"
    return response


@app.get("/api/lists")
def read(user: User):
    query = (
        select(
            lists.c.id,
            lists.c.name,
            items.c.id.label("item_id"),
            items.c.text,
            items.c.done,
        )
        .select_from(lists.outerjoin(items))
        .where(lists.c.owner == user)
        .order_by(lists.c.id, items.c.id)
    )
    result = {}
    with engine.connect() as db:
        for row in db.execute(query):
            group = result.setdefault(row.id, dict(id=row.id, name=row.name, items=[]))
            if row.item_id is not None:
                group["items"].append(
                    dict(id=row.item_id, text=row.text, done=row.done)
                )
    return list(result.values())


def write(statement):
    with engine.begin() as db:
        if db.execute(statement).rowcount == 0:
            raise HTTPException(404, "List or task not found")
    return Response(status_code=204)


@app.post("/api/lists")
def create(data: ListName, user: User):
    with engine.begin() as db:
        return db.scalar(
            insert(lists).values(owner=user, name=data.name).returning(lists.c.id)
        )


def owned(user, list_id):
    return (lists.c.owner == user) & (lists.c.id == list_id)


@app.patch("/api/lists/{list_id}")
def rename(list_id: int, data: ListName, user: User):
    return write(update(lists).where(owned(user, list_id)).values(name=data.name))


@app.delete("/api/lists/{list_id}")
def remove(list_id: int, user: User):
    return write(delete(lists).where(owned(user, list_id)))


@app.post("/api/lists/{list_id}/items")
def add(list_id: int, data: Task, user: User):

    source = select(lists.c.id, literal(data.text), literal(False)).where(
        owned(user, list_id)
    )
    return write(insert(items).from_select(["list_id", "text", "done"], source))


def mine(user, item_id):
    return (items.c.id == item_id) & items.c.list_id.in_(
        select(lists.c.id).where(lists.c.owner == user)
    )


@app.put("/api/items/{item_id}")
def change(item_id: int, data: Change, user: User):
    return write(update(items).where(mine(user, item_id)).values(**data.model_dump()))


@app.delete("/api/items/{item_id}")
def discard(item_id: int, user: User):
    return write(delete(items).where(mine(user, item_id)))
