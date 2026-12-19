"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound, Loader2, Save, UserPlus } from "lucide-react";
import { createUserAction, setUserPasswordAction, toggleRolePermissionAction, updateUserAction } from "@/app/admin/actions/users";
import { Field, inputClass } from "@/components/ui/form";
import { Button } from "@/components/ui/primitives";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

type Opt = { value: string; label: string };
type Msg = { ok: boolean; text: string } | null;

function Status({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p role={msg.ok ? "status" : "alert"} className={cn("flex items-center gap-1.5 text-sm font-bold", msg.ok ? "text-green-300" : "text-red-300")}>
      {msg.ok && <CheckCircle2 size={16} />} {msg.text}
    </p>
  );
}

export function CreateUserForm({ roles }: { roles: Opt[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const [v, setV] = useState({ email: "", full_name: "", role_key: "news_editor", password: "" });
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await createUserAction(v as Parameters<typeof createUserAction>[0]);
          setMsg(res.ok ? { ok: true, text: "تم إنشاء الحساب. شارك كلمة المرور مع صاحبها بطريقة آمنة واطلب تغييرها." } : { ok: false, text: res.error });
          if (res.ok) {
            setV({ email: "", full_name: "", role_key: v.role_key, password: "" });
            router.refresh();
          }
        });
      }}
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      <Field label="البريد الإلكتروني" htmlFor="nu-email" required>
        <input id="nu-email" type="email" dir="ltr" autoComplete="off" value={v.email} onChange={(e) => setV({ ...v, email: e.target.value })} className={inputClass} />
      </Field>
      <Field label="الاسم" htmlFor="nu-name">
        <input id="nu-name" value={v.full_name} onChange={(e) => setV({ ...v, full_name: e.target.value })} className={inputClass} />
      </Field>
      <Field label="الدور" htmlFor="nu-role" required>
        <select id="nu-role" value={v.role_key} onChange={(e) => setV({ ...v, role_key: e.target.value })} className={cn(inputClass, "appearance-auto")}>
          {roles.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </Field>
      <Field label="كلمة مرور مبدئية" htmlFor="nu-pass" required hint="10 أحرف على الأقل، حروف وأرقام">
        <input id="nu-pass" type="password" dir="ltr" autoComplete="new-password" value={v.password} onChange={(e) => setV({ ...v, password: e.target.value })} className={inputClass} />
      </Field>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2 xl:col-span-4">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 size={18} className="animate-spin" /> : <UserPlus size={18} />} إنشاء الحساب
        </Button>
        <Status msg={msg} />
      </div>
    </form>
  );
}

type User = { id: string; email: string; full_name: string | null; role_key: string | null; is_active: boolean; last_sign_in_at: string | null };

function UserRow({ user, roles, self }: { user: User; roles: Opt[]; self: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const [role, setRole] = useState(user.role_key ?? "");
  const [active, setActive] = useState(user.is_active);
  const dirty = role !== (user.role_key ?? "") || active !== user.is_active;
  return (
    <tr className="border-t border-line/60 align-top">
      <td className="p-2">
        <p className="font-bold">{user.full_name || "—"}{self && <span className="ms-2 text-xs text-accent">(أنت)</span>}</p>
        <p className="text-xs text-muted" dir="ltr">{user.email}</p>
      </td>
      <td className="p-2">
        <select aria-label="الدور" value={role} disabled={self} onChange={(e) => setRole(e.target.value)} className={cn(inputClass, "appearance-auto px-2 py-1.5")}>
          <option value="">— بدون صلاحية —</option>
          {roles.map((r) => (
            <option key={r.value} value={r.value}>{r.label}</option>
          ))}
        </select>
      </td>
      <td className="p-2">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={active} disabled={self} onChange={(e) => setActive(e.target.checked)} className="accent-[var(--brand)]" /> نشط
        </label>
      </td>
      <td className="p-2 text-xs text-muted">{user.last_sign_in_at ? formatDateTime(user.last_sign_in_at, "ar") : "لم يسجل الدخول"}</td>
      <td className="p-2">
        <div className="flex flex-wrap justify-end gap-1.5">
          {dirty && (
            <Button
              type="button"
              size="sm"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await updateUserAction(user.id, { role_key: role || null, is_active: active });
                  setMsg(res.ok ? { ok: true, text: "تم الحفظ" } : { ok: false, text: res.error });
                  if (res.ok) router.refresh();
                })
              }
            >
              <Save size={14} /> حفظ
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => {
              const pw = window.prompt(`كلمة مرور جديدة لـ ${user.email} (10 أحرف على الأقل، حروف وأرقام)`);
              if (!pw) return;
              start(async () => {
                const res = await setUserPasswordAction(user.id, pw);
                setMsg(res.ok ? { ok: true, text: "تم تغيير كلمة المرور" } : { ok: false, text: res.error });
              });
            }}
          >
            <KeyRound size={14} /> كلمة المرور
          </Button>
        </div>
        <div className="mt-1 flex justify-end"><Status msg={msg} /></div>
      </td>
    </tr>
  );
}

export function UsersTable({ users, roles, currentUserId }: { users: User[]; roles: Opt[]; currentUserId: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-sm">
        <thead className="text-xs text-muted">
          <tr>
            <th className="p-2 text-start font-bold">المستخدم</th>
            <th className="p-2 text-start font-bold">الدور</th>
            <th className="p-2 text-start font-bold">الحالة</th>
            <th className="p-2 text-start font-bold">آخر دخول</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <UserRow key={u.id} user={u} roles={roles} self={u.id === currentUserId} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function PermissionMatrix({ roles, permissions, granted }: { roles: { key: string; name: string }[]; permissions: { key: string; description: string }[]; granted: string[] }) {
  const router = useRouter();
  const [set, setSet] = useState(() => new Set(granted));
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Msg>(null);
  const toggle = (role: string, perm: string) => {
    const k = `${role}:${perm}`;
    const on = !set.has(k);
    start(async () => {
      const res = await toggleRolePermissionAction(role, perm, on);
      if (res.ok) {
        setSet((s) => {
          const n = new Set(s);
          if (on) n.add(k);
          else n.delete(k);
          return n;
        });
        setMsg({ ok: true, text: "تم تحديث الصلاحيات" });
        router.refresh();
      } else setMsg({ ok: false, text: res.error });
    });
  };
  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-xs">
          <thead>
            <tr>
              <th className="p-2 text-start font-bold text-muted">الصلاحية</th>
              {roles.map((r) => (
                <th key={r.key} className="p-2 font-bold">{r.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {permissions.map((p) => (
              <tr key={p.key} className="border-t border-line/60">
                <td className="p-2">
                  <code className="font-bold" dir="ltr">{p.key}</code>
                  <span className="block text-muted" dir="ltr">{p.description}</span>
                </td>
                {roles.map((r) => (
                  <td key={r.key} className="p-2 text-center">
                    <input
                      type="checkbox"
                      aria-label={`${r.name}: ${p.key}`}
                      checked={set.has(`${r.key}:${p.key}`)}
                      disabled={pending || r.key === "super_admin"}
                      onChange={() => toggle(r.key, p.key)}
                      className="h-4 w-4 accent-[var(--brand)]"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-3 min-h-5"><Status msg={msg} /></div>
    </div>
  );
}
