"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icon";
import { BookmarkButton } from "@/components/BookmarkButton";
import { ConfirmButton } from "@/components/ConfirmButton";
import { LibraryActionDialog } from "@/components/library/LibraryActionDialog";
import { objectMeta } from "@/lib/library/objectMeta";
import { searchLibrary, type LibrarySearchType, type LibrarySort, type SearchableLibraryItem } from "@/lib/library/search";
import type { LibraryItem } from "@/lib/library/list";
import type { BookmarkTarget } from "@/lib/bookmarks/schema";
import type { LibraryWorkspace, LibraryWorkspaceItem } from "@/lib/workspaces/repo";
import { createWorkspaceAction, deleteWorkspaceAction, renameWorkspaceAction, setWorkspaceItemAction } from "@/lib/workspaces/actions";

export type LibraryBrowserItem = SearchableLibraryItem & {
  href: string;
  visibility: LibraryItem["visibility"] | null;
  ownedItem: LibraryItem | null;
  favoriteTarget: BookmarkTarget | null;
  /** Stable keys that may already represent this canonical card in a workspace. */
  membershipKeys: string[];
};

const FILTERS: { id: LibrarySearchType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "template", label: "Templates" },
  { id: "prompt", label: "Prompts" },
  { id: "workflow", label: "Workflows" },
  { id: "skill", label: "Skills" },
  { id: "favorite", label: "Favorites" },
];
const PAGE_SIZE = 48;
const EMPTY_KEYS: ReadonlySet<string> = new Set();

function initialType(filter: string | null): LibrarySearchType {
  if (filter === "templates") return "template";
  if (filter === "prompts") return "prompt";
  if (filter === "workflows") return "workflow";
  if (filter === "skills") return "skill";
  if (filter === "favorites") return "favorite";
  return "all";
}

function LibraryModal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className={`library-modal${wide ? " library-modal-wide" : ""}`}
      aria-label={title}
      onClose={event => { if (!event.currentTarget.open) onClose(); }}
      onClick={(event) => {
        if (event.target === ref.current) onClose();
      }}
    >
      <div className="library-modal-card">
        <header className="library-modal-head">
          <div>
            <span>Workspace</span>
            <h2>{title}</h2>
          </div>
          <button type="button" className="library-modal-close" onClick={onClose} aria-label="Close">
            <Icon name="x" size={16} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

function ItemCard({ item, onManage, onOrganize }: {
  item: LibraryBrowserItem;
  onManage: () => void;
  onOrganize: () => void;
}) {
  const meta = objectMeta(item.objectType);
  const edit = item.ownedItem?.editHref;
  return (
    <article className={`shelf-item ${meta.tone}`}>
      <div className="shelf-type">
        <span><Icon name={meta.icon} size={16} /></span>
        {meta.label}
      </div>
      <div className="shelf-main">
        <h3><Link href={item.href}>{item.title}</Link></h3>
        <p>{item.preview || item.categoryLabel || item.sourceLabel || item.meta}</p>
      </div>
      <div className="shelf-info">
        {item.visibility && <span className={item.visibility}>
          <Icon name={item.visibility === "public" ? "globe" : "lock"} size={13} />
          {item.visibility === "public" ? "Public" : "Private"}
        </span>}
        <span>{item.ownedItem?.updatedLabel ?? item.meta}</span>
      </div>
      <div className="shelf-actions">
        {item.favoriteTarget && <BookmarkButton compact target={item.favoriteTarget} />}
        <button type="button" onClick={onOrganize} title="Organize in workspaces" aria-label={`Organize ${item.title}`}>
          <Icon name="folderPlus" size={16} />
        </button>
        {edit && <Link href={edit} title="Edit" aria-label={`Edit ${item.title}`}><Icon name="edit" size={15} /></Link>}
        {item.ownedItem && <button type="button" title="Manage" onClick={onManage} aria-label={`Manage ${item.title}`}>
          <Icon name="more" size={17} />
        </button>}
      </div>
    </article>
  );
}

function WorkspaceItemsModal({
  workspace,
  items,
  selectedKeys,
  pending,
  notice,
  onToggle,
  onClose,
}: {
  workspace: LibraryWorkspace;
  items: LibraryBrowserItem[];
  selectedKeys: ReadonlySet<string>;
  pending: boolean;
  notice: string | null;
  onToggle: (item: LibraryBrowserItem, included: boolean) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [type, setType] = useState<LibrarySearchType>("all");
  const matches = useMemo(() => searchLibrary(items, {
    query: deferredQuery,
    type,
    sort: "name",
  }), [deferredQuery, items, type]);
  const selectedCount = items.filter((item) =>
    item.membershipKeys.some((key) => selectedKeys.has(key))
  ).length;

  return (
    <LibraryModal title={`Items in ${workspace.name}`} onClose={onClose} wide>
      <div className="workspace-items-tools">
        <label className="workspace-items-search">
          <Icon name="search" size={16} />
          <span className="sr-only">Search library items</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your library" autoFocus />
          {query ? <button type="button" onClick={() => setQuery("")} aria-label="Clear item search"><Icon name="x" size={13} /></button> : null}
        </label>
        <div className="workspace-items-filters" aria-label="Filter items by type">
          {FILTERS.map((filter) => (
            <button key={filter.id} type="button" aria-pressed={type === filter.id} className={type === filter.id ? "is-active" : ""} onClick={() => setType(filter.id)}>
              {filter.label}
            </button>
          ))}
        </div>
        <p className="workspace-items-summary">{selectedCount} {selectedCount === 1 ? "item" : "items"} in this workspace</p>
      </div>
      <div className="workspace-assign-list">
        {matches.length === 0 ? <p>No items match this search.</p> : matches.map((item) => {
          const checked = item.membershipKeys.some((key) => selectedKeys.has(key));
          const meta = objectMeta(item.objectType);
          return (
            <label key={item.key} className="workspace-assign-row">
              <span>
                <span className="workspace-assign-icon" aria-hidden="true"><Icon name={meta.icon} size={14} /></span>
                <span className="workspace-assign-copy"><strong>{item.title}</strong><small>{meta.label}</small></span>
              </span>
              <input type="checkbox" checked={checked} disabled={pending} onChange={(event) => onToggle(item, event.target.checked)} />
            </label>
          );
        })}
      </div>
      {notice ? <p className="library-form-error" role="alert">{notice}</p> : null}
      <footer className="library-modal-foot">
        <button type="button" className="btn btn-primary btn-sm" disabled={pending} onClick={onClose}>Done</button>
      </footer>
    </LibraryModal>
  );
}

export function LibraryBrowser({ items, workspaces, memberships }: {
  items: LibraryBrowserItem[];
  workspaces: LibraryWorkspace[];
  memberships: LibraryWorkspaceItem[];
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const loadMoreRef = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const params = useSearchParams();
  const type = initialType(params.get("filter"));
  const sort: LibrarySort = params.get("sort") === "name" ? "name" : "recent";
  const listView = params.get("view") === "list";
  const workspaceId = workspaces.find(space => space.id === params.get("workspace"))?.id ?? null;
  const [organizeKey, setOrganizeKey] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [manageWorkspaceId, setManageWorkspaceId] = useState<string | null>(null);
  const [assignWorkspaceId, setAssignWorkspaceId] = useState<string | null>(null);
  const [activeManageKey, setActiveManageKey] = useState<string | null>(null);
  const [membershipState, setMembershipState] = useState(() => memberships);
  const [notice, setNotice] = useState<string | null>(null);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);
  const [pending, startTransition] = useTransition();

  useEffect(() => setMembershipState(memberships), [memberships]);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      const target = event.target as HTMLElement;
      const typing = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
      if ((event.key === "/" && !typing) || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k")) {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const membershipMap = useMemo(() => {
    const map = new Map<string, Set<string>>();
    for (const membership of membershipState) {
      const keys = map.get(membership.workspace_id) ?? new Set<string>();
      keys.add(membership.item_key);
      map.set(membership.workspace_id, keys);
    }
    return map;
  }, [membershipState]);
  const itemByKey = useMemo(() => new Map(items.map((item) => [item.key, item])), [items]);
  const scopedKeys = workspaceId ? membershipMap.get(workspaceId) ?? EMPTY_KEYS : null;
  const typeCounts = useMemo(() => {
    const counts = { all: 0, template: 0, prompt: 0, workflow: 0, skill: 0, favorite: 0 };
    for (const item of items) {
      if (scopedKeys && !item.membershipKeys.some(key => scopedKeys.has(key))) continue;
      counts.all++;
      counts[item.objectType] += 1;
      if (item.isFavorite) counts.favorite += 1;
    }
    return counts;
  }, [items, scopedKeys]);
  const workspaceCount = (id: string) => {
    const selected = membershipMap.get(id) ?? EMPTY_KEYS;
    return items.filter((item) => item.membershipKeys.some((key) => selected.has(key))).length;
  };

  const workspaceKeys = useMemo(
    () => {
      if (!workspaceId) return null;
      const selected = membershipMap.get(workspaceId) ?? EMPTY_KEYS;
      return new Set(
        items
          .filter((item) => item.membershipKeys.some((key) => selected.has(key)))
          .map((item) => item.key)
      );
    },
    [items, membershipMap, workspaceId]
  );
  const visible = useMemo(() => searchLibrary(items, {
    query: deferredQuery,
    type,
    sort,
    workspaceItemKeys: workspaceKeys,
  }), [deferredQuery, items, sort, type, workspaceKeys]);
  const displayed = visible.slice(0, visibleLimit);

  useEffect(() => setVisibleLimit(PAGE_SIZE), [deferredQuery, sort, type, workspaceId]);
  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || visibleLimit >= visible.length) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0]?.isIntersecting) {
        setVisibleLimit((current) => Math.min(current + PAGE_SIZE, visible.length));
      }
    }, { rootMargin: "360px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [visible.length, visibleLimit]);

  const activeOwned = activeManageKey ? itemByKey.get(activeManageKey)?.ownedItem ?? null : null;
  const activeWorkspace = workspaces.find((workspace) => workspace.id === manageWorkspaceId) ?? null;
  const assignWorkspace = workspaces.find((workspace) => workspace.id === assignWorkspaceId) ?? null;

  function change(patch: Record<string, string | null>) {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    window.history.replaceState(null, "", next.size ? "/my?" + next : "/my");
  }
  function chooseType(next: LibrarySearchType) {
    change({filter: next === "all" ? null : next + "s"});
  }

  const toggleMembership = (targetWorkspaceId: string, item: LibraryBrowserItem, included: boolean) => {
    const before = membershipState;
    const selected = membershipMap.get(targetWorkspaceId) ?? EMPTY_KEYS;
    const itemKeys = included
      ? [item.key]
      : item.membershipKeys.filter((key) => selected.has(key));
    if (itemKeys.length === 0) return;
    setMembershipState((current) => included
      ? [...current, { workspace_id: targetWorkspaceId, owner_id: "optimistic", item_key: item.key, created_at: new Date().toISOString() }]
      : current.filter((entry) => !(entry.workspace_id === targetWorkspaceId && itemKeys.includes(entry.item_key))));
    setNotice(null);
    startTransition(async () => {
      const results = await Promise.allSettled(itemKeys.map((itemKey) => {
        const formData = new FormData();
        formData.set("workspaceId", targetWorkspaceId);
        formData.set("itemKey", itemKey);
        formData.set("included", String(included));
        return setWorkspaceItemAction(formData);
      }));
      const error = results.map(result => result.status === "fulfilled"
        ? result.value.error : "Couldn’t confirm the change. Check your connection and try again.").find(Boolean);
      if (error) {
        setMembershipState(before);
        setNotice(error);
      }
    });
  };

  const organize = organizeKey ? itemByKey.get(organizeKey) : undefined;
  const scope = workspaces.find(space => space.id === workspaceId);
  const selectedFilter = FILTERS.find(filter => filter.id === type)!;
  const browse = type === "prompt" ? "/prompts" : type === "workflow" ? "/workflows" : type === "skill" ? "/skills" : "/templates";
  const hasFilters = !!query || (!!scope && type !== "all");
  const addItems = () => { setAssignWorkspaceId(workspaceId); setNotice(null); };
  return (
    <div className="library-shell">
      <aside className="library-sidebar" aria-label="Library navigation">
        <div className="library-side-group">
          <span className="library-side-label">Collections</span>
          {FILTERS.map(filter => (
            <button key={filter.id} type="button" aria-pressed={type === filter.id}
              className={`library-side-row${type === filter.id ? " is-active" : ""}`} onClick={() => chooseType(filter.id)}>
              <Icon name={filter.id === "all" ? "library" : filter.id === "favorite" ? "bookmark" : objectMeta(filter.id).icon} size={16} />
              <span>{filter.label}</span>
              <span>{typeCounts[filter.id]}</span>
            </button>
          ))}
        </div>
        <div className="library-side-group library-workspaces">
          <span className="library-side-label">Workspaces</span>
          {workspaces.length === 0 && <p className="library-no-workspaces">Group items by project or client.</p>}
          {workspaces.map(workspace => (
            <div key={workspace.id} className={`library-workspace-row${workspaceId === workspace.id ? " is-active" : ""}`}>
              <button type="button" aria-pressed={workspaceId === workspace.id} className="library-workspace-select"
                onClick={() => change({workspace: workspace.id === workspaceId ? null : workspace.id})}>
                <Icon name="folder" size={15} />
                <span>{workspace.name}</span>
                <small>{workspaceCount(workspace.id)}</small>
              </button>
              <button type="button" className="library-workspace-more" onClick={() => setManageWorkspaceId(workspace.id)} aria-label={`Manage ${workspace.name}`}>
                <Icon name="more" size={15} />
              </button>
            </div>
          ))}
          <button type="button" className="library-new-workspace" onClick={() => setCreateOpen(true)}><Icon name="plus" size={14} /> New workspace</button>
        </div>
      </aside>

      <section className="library-results" aria-label="Library items">
        <div className="library-commandbar">
          <div className="library-search">
            <Icon name="search" size={18} />
            <input ref={searchRef} aria-label="Search your library" value={query} onChange={(event) => setQuery(event.target.value)}
              placeholder="Search your library" onKeyDown={event => { if (event.key === "Escape") setQuery(""); }} />
            {query ? <button type="button" onClick={() => {setQuery(""); searchRef.current?.focus();}} aria-label="Clear search"><Icon name="x" size={14} /></button> : <kbd>Ctrl K</kbd>}
          </div>
          <label className="library-sort">
            <Icon name="sort" size={16} />
            <select aria-label="Sort library" value={sort} onChange={event => change({sort: event.target.value === "name" ? "name" : null})}>
              <option value="recent">Most recent</option>
              <option value="name">Name A–Z</option>
            </select>
          </label>
          <div className="shelf-view" role="group" aria-label="Library layout">
            <button type="button" title="Grid view" aria-label="Grid view" aria-pressed={!listView} onClick={() => change({view: null})}><Icon name="grid" size={16} /></button>
            <button type="button" title="List view" aria-label="List view" aria-pressed={listView} onClick={() => change({view: "list"})}><Icon name="rows" size={16} /></button>
          </div>
        </div>
        <div className="library-mobile-filters">
          <select aria-label="Content type" value={type} onChange={event => chooseType(event.target.value as LibrarySearchType)}>
            {FILTERS.map(filter => <option key={filter.id} value={filter.id}>{filter.label} ({typeCounts[filter.id]})</option>)}
          </select>
          <select aria-label="Workspace" value={workspaceId ?? ""} onChange={event => {
            if (event.target.value === "create") setCreateOpen(true);
            else change({workspace: event.target.value || null});
          }}>
            <option value="">All workspaces</option>
            {workspaces.map(space => <option key={space.id} value={space.id}>{space.name}</option>)}
            <option value="create">+ New workspace</option>
          </select>
        </div>

        <div className="library-results-head">
          <h2>{scope ? scope.name : type === "all" ? "All items" : selectedFilter.label}
            <small role="status">{visible.length} {visible.length === 1 ? "item" : "items"}</small>
          </h2>
          {!scope && type === "skill" && (
            <Link className="btn btn-ghost btn-sm" href="/build/skill">
              <Icon name="plus" size={14} /> Import Skill
            </Link>
          )}
          {scope && (
            <div className="library-results-actions">
              <button type="button" className="library-add-items" onClick={addItems}>
                <Icon name="plus" size={14} /> Add items
              </button>
              <button type="button" className="btn btn-ghost btn-sm" aria-label="Workspace settings" onClick={() => setManageWorkspaceId(scope.id)}><Icon name="settings2" size={16} /></button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => change({workspace: null})}>Exit workspace</button>
            </div>
          )}
        </div>

        {visible.length ? (
          <div className={`shelf-items${listView ? " shelf-rows" : ""}`}>
            {displayed.map(item => <ItemCard key={item.key} item={item}
              onManage={() => setActiveManageKey(item.key)}
              onOrganize={() => { setNotice(null); setOrganizeKey(item.key); }} />)}
          </div>
        ) : (
          <div className="library-zero">
            {hasFilters ? <span><Icon name="search" size={20} /></span> :
              <img src="/art/library.png" width="172" height="141" alt="" />}
            <h3>{hasFilters ? "No matching items" : scope ? "This workspace is empty" :
              type === "favorite" ? "No Favorites yet" : type === "all" ? "Start your library" : "No " + selectedFilter.label + " yet"}</h3>
            <p>{hasFilters ? "Try a different search or clear the filters." :
              scope && items.length ? "Group existing items here. They’ll stay in My Library." :
              type === "skill" ? "Add a Skill from GitHub or browse Anthropic’s collection." :
              "Bookmark a favorite in the catalog or create something of your own."}</p>
            {hasFilters ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setQuery(""); chooseType("all"); }}>Clear filters</button>
              : scope && items.length ? <button type="button" className="btn btn-primary btn-sm" onClick={addItems}>Choose items</button>
              : <Link className="btn btn-primary btn-sm" href={browse}>Browse {browse.slice(1,2).toUpperCase()+browse.slice(2)} <Icon name="arrow-right" size={14} /></Link>}
          </div>
        )}
        {visibleLimit < visible.length ? (
          <button ref={loadMoreRef} type="button" className="library-load-more" onClick={() => setVisibleLimit((current) => current + PAGE_SIZE)}>
            Load more <span>{visible.length - visibleLimit} remaining</span>
          </button>
        ) : null}
      </section>

      {activeOwned ? <LibraryActionDialog key={activeOwned.key} item={activeOwned} onClose={() => setActiveManageKey(null)} /> : null}

      {assignWorkspace ? (
        <WorkspaceItemsModal
          workspace={assignWorkspace}
          items={items}
          selectedKeys={membershipMap.get(assignWorkspace.id) ?? EMPTY_KEYS}
          pending={pending}
          notice={notice}
          onToggle={(item, included) => toggleMembership(assignWorkspace.id, item, included)}
          onClose={() => { setAssignWorkspaceId(null); setNotice(null); }}
        />
      ) : null}

      {organize && !createOpen && (
        <LibraryModal title={organize.title} onClose={() => setOrganizeKey(null)}>
          <div className="workspace-assign-list">
            {!workspaces.length && <p>Create a workspace to group related items.</p>}
            {workspaces.map(space => (
              <label key={space.id} className="workspace-assign-row">
                <span><Icon name="folder" size={16} /><strong>{space.name}</strong></span>
                <input type="checkbox" disabled={pending}
                  checked={organize.membershipKeys.some(key => membershipMap.get(space.id)?.has(key))}
                  onChange={event => toggleMembership(space.id, organize, event.target.checked)} />
              </label>
            ))}
          </div>
          {notice && <p role="alert" className="library-form-error">{notice}</p>}
          <footer className="library-modal-foot">
            <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => setCreateOpen(true)}>New workspace</button>
            <button type="button" className="btn btn-primary btn-sm" disabled={pending} onClick={() => setOrganizeKey(null)}>Done</button>
          </footer>
        </LibraryModal>
      )}

      {createOpen ? (
        <WorkspaceCreateModal onClose={() => setCreateOpen(false)} onCreated={id => {
          setCreateOpen(false);
          if (organize) toggleMembership(id, organize, true);
          else {
            setQuery("");
            change({workspace: id, filter: null});
          }
        }} />
      ) : null}

      {activeWorkspace ? (
        <WorkspaceManageModal workspace={activeWorkspace} onClose={() => setManageWorkspaceId(null)}
          onDeleted={() => { if (workspaceId === activeWorkspace.id) change({ workspace: null }); }} />
      ) : null}
    </div>
  );
}

function WorkspaceCreateModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <LibraryModal title="Create workspace" onClose={onClose}>
      <form className="workspace-form" onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
          const result = await createWorkspaceAction({}, data);
          if (result.error) setError(result.error);
          else if (result.id) onCreated(result.id);
        });
      }}>
        <label><span>Name</span><input name="name" required maxLength={60} autoFocus placeholder="Client launches" /></label>
        <p>Use workspaces for projects, clients, or recurring tasks.</p>
        {error ? <p className="library-form-error" role="alert">{error}</p> : null}
        <footer className="library-modal-foot"><button type="button" className="btn btn-ghost btn-sm" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary btn-sm" disabled={pending}>{pending ? "Creating..." : "Create workspace"}</button></footer>
      </form>
    </LibraryModal>
  );
}

function WorkspaceManageModal({ workspace, onClose, onDeleted }: { workspace: LibraryWorkspace; onClose: () => void; onDeleted: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <LibraryModal title="Workspace settings" onClose={onClose}>
      <form className="workspace-form" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(async () => {
          const result = await renameWorkspaceAction({}, data);
          if (result.error) setError(result.error);
          else onClose();
        });
      }}>
        <input type="hidden" name="workspaceId" value={workspace.id} />
        <label><span>Name</span><input name="name" required maxLength={60} defaultValue={workspace.name} /></label>
        {error ? <p className="library-form-error" role="alert">{error}</p> : null}
        <footer className="library-modal-foot"><button type="submit" className="btn btn-primary btn-sm" disabled={pending}>{pending ? "Saving..." : "Save name"}</button></footer>
      </form>
      <div className="workspace-danger">
        <div><strong>Delete workspace</strong><p>Items stay in your library.</p></div>
        <form action={async data => {
          const result = await deleteWorkspaceAction(data);
          if (result.error) setError(result.error);
          else { onDeleted(); onClose(); }
        }}><input type="hidden" name="workspaceId" value={workspace.id} /><ConfirmButton label="Delete workspace" confirmLabel="Confirm delete" /></form>
      </div>
    </LibraryModal>
  );
}
