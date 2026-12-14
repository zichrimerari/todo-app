"use client";

import { useAuth, useClerk, useUser } from "@clerk/nextjs";
import {
  Check,
  Layers,
  ListChecks,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Item = { id: number; text: string; done: boolean };
type Group = { id: number; name: string; items: Item[] };
const openCount = (list: Group) =>
  list.items.filter((item) => !item.done).length;

function Logo() {
  return (
    <strong className="logo">
      <span>
        <Check strokeWidth={3.5} />
      </span>
      Tidy
    </strong>
  );
}

export default function WorkspacePage() {
  const { userId } = useAuth();
  return userId ? <Workspace key={userId} /> : null;
}

function Paper() {
  return (
    <svg width="162" height="134" viewBox="0 0 162 134" aria-hidden="true">
      <ellipse cx="80" cy="118" rx="62" ry="8" fill="#e7eae0" />
      <g
        stroke="#214e44"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path
          d="M45 111Q16 104 17 76Q43 79 45 111M116 111Q119 78 147 73Q143 102 116 111"
          fill="#95c9a9"
        />
        <rect
          x="46"
          y="21"
          width="78"
          height="94"
          rx="9"
          fill="#f7be64"
          transform="rotate(9 85 68)"
        />
        <g transform="rotate(-8 76 69)">
          <rect x="36" y="19" width="79" height="96" rx="9" fill="white" />
          <rect x="60" y="13" width="31" height="13" rx="5" fill="#91c6a7" />
          {[45, 67, 89].map((y) => (
            <g key={y} transform={`translate(49 ${y})`}>
              <rect
                width="11"
                height="11"
                rx="3"
                fill={y === 45 ? "#91c6a7" : "white"}
              />
              <path d="M20 5h31" />
            </g>
          ))}
          <path d="m50 48 5 5 10-12" />
        </g>
        <path
          d="M132 16q0 11 10 11-10 0-10 11 0-11-10-11 10 0 10-11Z"
          fill="#f7be64"
        />
      </g>
    </svg>
  );
}

function Workspace() {
  const { getToken } = useAuth();
  const { signOut } = useClerk();
  const { user } = useUser();
  const [lists, setLists] = useState<Group[]>();
  const [selected, select] = useState<number>();
  const [dialog, show] = useState<
    "New list" | "Rename list" | "Delete list" | "Edit task"
  >();
  const [editing, edit] = useState<Item>();
  const [busy, setBusy] = useState(false);
  const syncing = useRef(false);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const list = lists?.find((l) => l.id === selected) ?? lists?.[0];

  async function request(path: string, method = "GET", data?: object) {
    const token = await getToken();
    if (!token) throw Error("Session expired. Please sign in again.");
    const response = await fetch("/api/" + path, {
      method,
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(data),
      cache: "no-store",
    });
    if (!response.ok)
      throw Error(
        response.status === 401
          ? "Session expired. Refresh to sign in."
          : response.status === 404
            ? "This list or task no longer exists. Refresh the page."
            : method === "GET"
              ? "Check your connection or try again in a moment."
              : "Couldn’t save your changes. Please try again.",
      );
    if (response.status !== 204) return response.json();
  }

  async function sync(action?: () => Promise<void>) {
    if (syncing.current) return;
    syncing.current = true;
    setBusy(true);
    setError("");
    let loadingLists = false;
    try {
      await action?.();
      show(undefined);
      loadingLists = true;
      setLists(await request("lists"));
    } catch (e) {
      if (loadingLists) setLists(undefined);
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      syncing.current = false;
      setBusy(false);
    }
  }
  useEffect(() => {
    void sync();
  }, []);

  function submit(value: string) {
    if (dialog !== "Delete list" && !value)
      return setError("Please enter some text.");
    void sync(async () => {
      if (dialog === "New list") {
        select(await request("lists", "POST", { name: value }));
        setDraft("");
      } else if (dialog === "Edit task" && editing) {
        await request("items/" + editing.id, "PUT", {
          text: value,
          done: editing.done,
        });
      } else if (list) {
        const path = "lists/" + list.id;
        if (dialog === "Rename list")
          await request(path, "PATCH", { name: value });
        else if (dialog === "Delete list") {
          await request(path, "DELETE");
          setDraft("");
        } else {
          await request(path + "/items", "POST", { text: value });
          setDraft("");
        }
      }
    });
  }
  const warning = error && <p role="alert">{error}</p>;
  const deleting = dialog === "Delete list";
  return (
    <>
      <header>
        <div>
          <Logo />
          <span className="account">
            {user?.primaryEmailAddress?.emailAddress}
          </span>
          <button onClick={() => void signOut({ redirectUrl: "/login" })}>
            <LogOut />
            Log out
          </button>
        </div>
      </header>
      <main className="workspace">
        <aside>
          <h2>My lists</h2>
          <nav>
            {lists?.map((l) => (
              <button
                key={l.id}
                disabled={busy}
                aria-current={l === list}
                onClick={() => {
                  select(l.id);
                  setDraft("");
                  setError("");
                }}
              >
                <Layers />
                <span>{l.name}</span>
                <b>{openCount(l)}</b>
              </button>
            ))}
          </nav>
          <button
            className="new"
            disabled={busy || !lists}
            onClick={() => show("New list")}
          >
            <Plus />
            New list
          </button>
        </aside>
        <section>
          {lists && !dialog && warning}
          {!lists ? (
            <div className="empty">
              {error ? (
                <>
                  <h1>We couldn’t load your lists</h1>
                  <p role="status">{error}</p>
                  <button className="primary" onClick={() => sync()}>
                    Try again
                  </button>
                </>
              ) : (
                <p role="status">Loading lists…</p>
              )}
            </div>
          ) : !list ? (
            <div className="empty">
              <Paper />
              <h1>Create your first list</h1>
              <p>Give your tasks a place to land.</p>
              <button
                className="primary"
                disabled={busy}
                onClick={() => show("New list")}
              >
                <Plus />
                New list
              </button>
            </div>
          ) : (
            <>
              <div className="row title">
                <h1>{list.name}</h1>
                <button
                  disabled={busy}
                  title="Rename list"
                  onClick={() => show("Rename list")}
                >
                  <Pencil />
                </button>
                <button
                  disabled={busy}
                  title="Delete list"
                  onClick={() => show("Delete list")}
                >
                  <Trash2 />
                </button>
              </div>
              <small>{openCount(list)} open</small>
              <form
                className="composer"
                onSubmit={(e) => {
                  e.preventDefault();
                  submit(draft.trim());
                }}
              >
                <input
                  aria-label="New task"
                  required
                  maxLength={500}
                  placeholder="Add a task…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  disabled={busy}
                />
                <button className="primary" disabled={busy}>
                  <Plus />
                  Add
                </button>
              </form>
              {!list.items.length && (
                <div className="empty short">
                  <ListChecks />
                  No tasks yet
                </div>
              )}
              {list.items.map((item) => (
                <div className="row task" key={item.id}>
                  <label>
                    <input
                      type="checkbox"
                      checked={item.done}
                      disabled={busy}
                      onChange={() =>
                        sync(() =>
                          request("items/" + item.id, "PUT", {
                            text: item.text,
                            done: !item.done,
                          }),
                        )
                      }
                    />
                    <span>{item.text}</span>
                  </label>
                  <button
                    title="Edit task"
                    disabled={busy}
                    onClick={() => {
                      edit(item);
                      show("Edit task");
                    }}
                  >
                    <Pencil />
                  </button>
                  <button
                    title="Delete task"
                    disabled={busy}
                    onClick={() =>
                      sync(() => request("items/" + item.id, "DELETE"))
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
            </>
          )}
        </section>
      </main>
      {dialog && (
        <dialog
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onCancel={(e) => {
            if (busy) e.preventDefault();
            else {
              show(undefined);
              setError("");
            }
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submit(
                String(new FormData(e.currentTarget).get("value") ?? "").trim(),
              );
            }}
          >
            <div className="row">
              <h2>{dialog}</h2>
              <button
                title="Cancel"
                type="button"
                disabled={busy}
                onClick={() => {
                  show(undefined);
                  setError("");
                }}
              >
                <X />
              </button>
            </div>
            {deleting ? (
              <p>
                Delete “{list?.name}” and all its tasks? This can’t be undone.
              </p>
            ) : (
              <input
                name="value"
                aria-label={dialog}
                autoFocus
                required
                placeholder={dialog === "Edit task" ? "Task" : "List name"}
                maxLength={dialog === "Edit task" ? 500 : 80}
                defaultValue={
                  dialog === "Edit task"
                    ? editing?.text
                    : dialog === "Rename list"
                      ? list?.name
                      : ""
                }
              />
            )}
            {warning}
            <button className={deleting ? "danger" : "primary"} disabled={busy}>
              {deleting
                ? "Delete list"
                : dialog === "New list"
                  ? "Create list"
                  : "Save changes"}
            </button>
          </form>
        </dialog>
      )}
    </>
  );
}
