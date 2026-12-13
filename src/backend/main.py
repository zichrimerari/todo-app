from typing import Annotated

from fastapi import FastAPI, HTTPException, Response
from pydantic import BaseModel, StringConstraints
from sqlalchemy import delete, insert, literal, select, update

from .auth import User
from .database import engine, items, lists

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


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
            group = result.setdefault(
                row.id, {"id": row.id, "name": row.name, "items": []}
            )
            if row.item_id is not None:
                group["items"].append(
                    {"id": row.item_id, "text": row.text, "done": row.done}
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
