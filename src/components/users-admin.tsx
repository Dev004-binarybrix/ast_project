"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import { createUserAction, deleteUserAction, resetPasswordAction, setEnabledAction, type ActionState } from "@/lib/actions";
import { formatSignIn, initials } from "@/lib/format";
import { ACCOUNT_BRANCHES, type PublicUser } from "@/lib/types";

export function UsersAdmin({ users, currentId }: { users: PublicUser[]; currentId: string }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [branch, setBranch] = useState("all");
  const [creating, setCreating] = useState(false);
  const [resetId, setResetId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ message: string; enabled: boolean } | null>(null);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return users.filter((user) => {
      const matchesText = !needle || user.name.toLowerCase().includes(needle) || user.username.includes(needle);
      const matchesStatus = status === "all" || (status === "active" ? user.enabled : !user.enabled);
      const matchesBranch = branch === "all" || user.branch === branch;
      return matchesText && matchesStatus && matchesBranch;
    });
  }, [users, query, status, branch]);

  const activeCount = users.filter((user) => user.enabled).length;
  const resetUser = users.find((user) => user.id === resetId) ?? null;
  const deleteUser = users.find((user) => user.id === deleteId) ?? null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-semibold leading-tight text-[#242424]">Users</h1>
          <p className="mt-1 text-sm text-[#616161]">
            Create, enable, disable and delete staff accounts. {users.length} users, {activeCount} active.
          </p>
        </div>
        <button type="button" onClick={() => setCreating(true)} className="h-8 rounded-[4px] bg-[#0f6cbd] px-3 text-sm font-semibold text-white hover:bg-[#115ea3]">
          + Create user
        </button>
      </div>
      <div className="overflow-hidden rounded-[4px] border border-[#e1e1e1] bg-white">
      <div className="flex flex-wrap gap-2 px-5 py-3">
        <label className="relative">
          <span className="sr-only">Search users</span>
          <svg className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#616161]" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
            <circle cx="7" cy="7" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.4" />
            <path d="M10.2 10.2L13.5 13.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search users"
            className="h-8 w-64 rounded-[4px] border border-[#d1d1d1] py-0 pl-8 pr-3 text-sm placeholder:text-[#8a8a8a]"
          />
        </label>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Status" className="h-8 rounded-[4px] border border-[#d1d1d1] bg-white px-2 text-sm">
          <option value="all">Status: All</option>
          <option value="active">Status: Active</option>
          <option value="disabled">Status: Disabled</option>
        </select>
        <select value={branch} onChange={(event) => setBranch(event.target.value)} aria-label="Branch" className="h-8 rounded-[4px] border border-[#d1d1d1] bg-white px-2 text-sm">
          <option value="all">Branch: All</option>
          {ACCOUNT_BRANCHES.map((item) => (
            <option key={item} value={item}>Branch: {item}</option>
          ))}
        </select>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="text-xs text-[#424242]">
            <tr className="border-y border-[#e1e1e1] bg-[#ebebeb]">
              <th className="bg-[#ebebeb] px-5 py-3 font-medium">Name</th>
              <th className="bg-[#ebebeb] px-3 py-3 font-medium">Username</th>
              <th className="bg-[#ebebeb] px-3 py-3 font-medium">Branch</th>
              <th className="bg-[#ebebeb] px-3 py-3 font-medium">Status</th>
              <th className="bg-[#ebebeb] px-3 py-3 font-medium">Last sign-in</th>
              <th className="bg-[#ebebeb] px-5 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((user) => (
              <tr key={user.id} className="border-b border-[#f5f5f5] last:border-0">
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-2">
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-[#f0f0f0] text-[10px] font-semibold">{initials(user.name)}</span>
                    <span>
                      <span className="block font-medium">{user.name}</span>
                      <span className="block text-[11px] capitalize text-[#8a8a8a]">{user.role}</span>
                    </span>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-[#424242]">{user.username}</td>
                <td className="px-3 py-2.5">{user.branch}</td>
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f3f3] px-2 py-0.5 text-xs font-medium text-[#242424]">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${user.enabled ? "bg-[#0e700e]" : "bg-[#a0a0a0]"}`} />
                    {user.enabled ? "Active" : "Disabled"}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-[#424242]">{formatSignIn(user.lastSignIn)}</td>
                <td className="px-5 py-2.5">
                  <div className="flex items-center gap-3">
                    {user.id === currentId ? (
                      <span className="text-[#8a8a8a]">You</span>
                    ) : (
                      <EnableToggle user={user} onDone={setNotice} />
                    )}
                    <button type="button" className="font-medium text-[#0f6cbd] hover:underline" onClick={() => setResetId(user.id)}>
                      Reset
                    </button>
                    {user.id !== currentId ? (
                      <button type="button" className="font-medium text-[#c4314b] hover:underline" onClick={() => setDeleteId(user.id)}>
                        Delete
                      </button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-8 text-center text-sm text-[#616161]">No users match those filters.</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
      </div>
      {creating ? <CreateDialog onClose={() => setCreating(false)} /> : null}
      {resetUser ? <ResetDialog user={resetUser} onClose={() => setResetId(null)} /> : null}
      {deleteUser ? <DeleteDialog user={deleteUser} onClose={() => setDeleteId(null)} /> : null}
      {notice ? <SuccessNotice notice={notice} onClose={() => setNotice(null)} /> : null}
    </section>
  );
}

function EnableToggle({ user, onDone }: { user: PublicUser; onDone: (notice: { message: string; enabled: boolean }) => void }) {
  const [state, action, pending] = useActionState(setEnabledAction, null);
  useEffect(() => {
    if (state?.ok && state.message && typeof state.enabled === "boolean") {
      onDone({ message: state.message, enabled: state.enabled });
    }
  }, [state, onDone]);
  return (
    <form action={action}>
      <input type="hidden" name="id" value={user.id} />
      <input type="hidden" name="enabled" value={user.enabled ? "false" : "true"} />
      <button type="submit" disabled={pending} className="font-medium text-[#0f6cbd] hover:underline disabled:opacity-60">
        {pending ? (user.enabled ? "Disabling…" : "Enabling…") : user.enabled ? "Disable" : "Enable"}
      </button>
      {state?.error ? <span className="ml-2 text-xs text-[#c4314b]">{state.error}</span> : null}
    </form>
  );
}

function temporaryPassword() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const pick = (length: number) => Array.from({ length }, () => alphabet[Math.floor(Math.random() * alphabet.length)]).join("");
  return `${pick(2)}-${pick(5)}-${pick(2)}`;
}

function CreateDialog({ onClose }: { onClose: () => void }) {
  const [state, action, pending] = useActionState(createUserAction, null);
  const [password] = useState(temporaryPassword);
  const [enabled, setEnabled] = useState(true);
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);
  return (
    <Dialog title="Create user" onClose={onClose} closeButton>
      <form action={action} className="mt-4 space-y-3">
        <Field label="Full name" name="name" placeholder="e.g. Jilani" />
        <Field label="Username or email" name="username" placeholder="e.g. jilani" autoComplete="off" />
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-[#242424]">Branch</span>
          <select name="branch" required defaultValue="" className="h-9 w-full rounded-[4px] border border-[#d1d1d1] bg-white px-2 text-[#242424]">
            <option value="" disabled>Select branch</option>
            {ACCOUNT_BRANCHES.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm">
          <span className="mb-1 block font-medium text-[#242424]">Temporary password</span>
          <input name="password" value={password} readOnly className="h-9 w-full rounded-[4px] border border-[#d1d1d1] px-3 text-[#616161]" />
        </label>
        <input type="hidden" name="enabled" value={enabled ? "true" : "false"} />
        <button type="button" role="switch" aria-checked={enabled} onClick={() => setEnabled((value) => !value)} className="flex items-center gap-2 text-[#242424]">
          <span className={`relative h-4 w-7 rounded-full ${enabled ? "bg-[#0f6cbd]" : "bg-[#c8c8c8]"}`}>
            <span className={`absolute top-0.5 h-3 w-3 rounded-full bg-white transition-[left] ${enabled ? "left-3.5" : "left-0.5"}`} />
          </span>
          <span className="text-[11px] leading-4">Account enabled</span>
        </button>
        <p className="text-xs text-[#616161]">No roles or permissions for now; every user gets the same search access.</p>
        {state?.error ? <p className="text-sm text-[#c4314b]">{state.error}</p> : null}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="h-8 rounded-[4px] border border-[#d1d1d1] bg-white px-3 text-sm">Cancel</button>
          <button type="submit" disabled={pending} className="h-8 rounded-[4px] bg-[#0f6cbd] px-3 text-sm font-semibold text-white disabled:opacity-60">
            {pending ? "Creating…" : "Create user"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function ResetDialog({ user, onClose }: { user: PublicUser; onClose: () => void }) {
  const [state, action, pending] = useActionState(resetPasswordAction, null);
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);
  return (
    <Dialog title={`Reset password for ${user.name}`} onClose={onClose}>
      <form action={action} className="mt-4 space-y-3">
        <input type="hidden" name="id" value={user.id} />
        <Field label="New password" name="password" type="password" autoComplete="new-password" />
        {state?.error ? <p className="text-sm text-[#c4314b]">{state.error}</p> : null}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="h-8 rounded-[4px] border border-[#d1d1d1] px-3 text-sm">Cancel</button>
          <button type="submit" disabled={pending} className="h-8 rounded-[4px] bg-[#0f6cbd] px-3 text-sm font-semibold text-white disabled:opacity-60">
            {pending ? "Saving…" : "Save password"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function DeleteDialog({ user, onClose }: { user: PublicUser; onClose: () => void }) {
  const [state, action, pending] = useActionState(deleteUserAction, null as ActionState);
  useEffect(() => {
    if (state?.ok) onClose();
  }, [state, onClose]);
  return (
    <Dialog title={`Delete ${user.name}?`} onClose={onClose}>
      <p className="mt-2 text-sm text-[#424242]">They will no longer be able to sign in. This does not change stock history.</p>
      <form action={action} className="mt-4">
        <input type="hidden" name="id" value={user.id} />
        {state?.error ? <p className="mb-2 text-sm text-[#c4314b]">{state.error}</p> : null}
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="h-8 rounded-[4px] border border-[#d1d1d1] px-3 text-sm">Cancel</button>
          <button type="submit" disabled={pending} className="h-8 rounded-[4px] bg-[#c4314b] px-3 text-sm font-semibold text-white disabled:opacity-60">
            {pending ? "Deleting…" : "Delete"}
          </button>
        </div>
      </form>
    </Dialog>
  );
}

function SuccessNotice({ notice, onClose }: { notice: { message: string; enabled: boolean }; onClose: () => void }) {
  const enabled = notice.enabled;
  const [leaving, setLeaving] = useState(false);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    let hideTimer = 0;
    let leaveTimer = 0;
    let closed = false;
    const dismiss = () => {
      if (closed) return;
      closed = true;
      setLeaving(true);
      window.clearTimeout(hideTimer);
      leaveTimer = window.setTimeout(() => closeRef.current(), 180);
    };
    hideTimer = window.setTimeout(dismiss, 3200);
    document.addEventListener("pointerdown", dismiss);
    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(leaveTimer);
      document.removeEventListener("pointerdown", dismiss);
    };
  }, [notice.message, notice.enabled]);

  return (
    <div className="pointer-events-none fixed right-5 top-[4.75rem] z-50 flex justify-end">
      <div
        role="status"
        aria-live="polite"
        className={`success-notice pointer-events-auto flex w-[min(100vw-2.5rem,380px)] items-start gap-3 overflow-hidden rounded-[12px] border border-[#e6e6e6] bg-white px-4 py-3.5 shadow-[0_16px_40px_rgba(0,0,0,0.16)] ${leaving ? "success-notice-out" : ""}`}
      >
        <span className={`mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full ${enabled ? "bg-[#e8f5e9] text-[#0e700e]" : "bg-[#f3f3f3] text-[#616161]"}`}>
          {enabled ? (
            <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true">
              <path d="M5.2 11.4l3.6 3.6 8-8.2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 22 22" aria-hidden="true">
              <circle cx="11" cy="11" r="7.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
              <path d="M7.2 11h7.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-[#242424]">{enabled ? "User enabled" : "User disabled"}</p>
          <p className="mt-0.5 text-sm leading-5 text-[#616161]">{notice.message}</p>
        </div>
        <span className={`success-notice-bar absolute inset-x-0 bottom-0 h-0.5 ${enabled ? "bg-[#0e700e]" : "bg-[#8a8a8a]"}`} />
      </div>
    </div>
  );
}

function Dialog({ title, onClose, closeButton = false, children }: { title: string; onClose: () => void; closeButton?: boolean; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/40 p-4" onMouseDown={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="dialog-title" className="w-full max-w-[420px] rounded-[8px] bg-white p-5 shadow-[0_16px_40px_rgba(0,0,0,0.2)]" onMouseDown={(event) => event.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <h2 id="dialog-title" className="text-lg font-semibold text-[#242424]">{title}</h2>
          {closeButton ? (
            <button type="button" onClick={onClose} aria-label="Close" className="grid h-7 w-7 place-items-center rounded-[4px] text-lg leading-none text-[#616161] hover:bg-[#f5f5f5]">×</button>
          ) : null}
        </div>
        {children}
      </div>
    </div>
  );
}

function Field({ label, name, type = "text", autoComplete, placeholder }: { label: string; name: string; type?: string; autoComplete?: string; placeholder?: string }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-[#242424]">{label}</span>
      <input name={name} type={type} required autoComplete={autoComplete} placeholder={placeholder} className="h-9 w-full rounded-[4px] border border-[#d1d1d1] px-3 placeholder:text-[#8a8a8a]" />
    </label>
  );
}
