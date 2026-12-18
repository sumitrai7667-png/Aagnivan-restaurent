"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, UserMinus, UserCheck } from "lucide-react";
import { api, ApiClientError } from "@/lib/api-client";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/toast";
import { formatDateTime } from "@/lib/utils";

type Staff = { id: string; full_name: string; email: string; role: string; is_active: number; last_login_at: string | null };

const ROLE_LABEL: Record<string, string> = {
  owner: "Owner / Super admin",
  manager: "Manager",
  front_desk: "Front desk",
  kitchen: "Kitchen",
  delivery: "Delivery",
};

const ROLE_HELP: Record<string, string> = {
  owner: "Everything, including staff, settings and refunds.",
  manager: "Orders, menu, reservations, coupons, delivery and reports.",
  front_desk: "Reservations, check-ins and order visibility.",
  kitchen: "Kitchen board and order status only.",
  delivery: "Delivery board and delivery status only.",
};

export function StaffManager({ initial, currentUserId }: { initial: Staff[]; currentUserId: string }) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const [staff, setStaff] = React.useState(initial);
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [fields, setFields] = React.useState<Record<string, string>>({});

  const create = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setFields({});
    const form = new FormData(event.currentTarget);
    setPending(true);
    try {
      const result = await api<{ staff: Staff[] }>("/api/admin/staff", {
        method: "POST",
        body: {
          fullName: String(form.get("fullName") ?? ""),
          email: String(form.get("email") ?? ""),
          password: String(form.get("password") ?? ""),
          role: String(form.get("role") ?? "front_desk"),
        },
      });
      setStaff(result.staff);
      setOpen(false);
      success("Staff account created", "Share the password securely and ask them to change it after signing in.");
      router.refresh();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
        setFields(err.fields ?? {});
      } else setError("Could not create the account.");
    } finally {
      setPending(false);
    }
  };

  const update = async (member: Staff, body: Record<string, unknown>) => {
    try {
      const result = await api<{ staff: Staff[] }>("/api/admin/staff", { method: "PATCH", body: { id: member.id, ...body } });
      setStaff(result.staff);
      router.refresh();
    } catch (err) {
      toastError("Could not update", err instanceof ApiClientError ? err.message : "");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-ash">Team</p>
          <h1 className="mt-1 font-display text-[clamp(1.5rem,2.6vw,2rem)] font-extrabold uppercase tracking-tight">Staff &amp; roles</h1>
          <p className="mt-1 text-[11.5px] text-ash">{staff.filter((s) => s.is_active === 1).length} active staff account(s)</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setOpen(true)}>
          <Plus className="h-3.5 w-3.5" aria-hidden /> Add staff
        </Button>
      </div>

      <div className="overflow-x-auto border-2 border-ink bg-white">
        <table className="w-full min-w-[720px] text-left text-[12px]">
          <thead className="bg-ink text-ivory">
            <tr className="text-[9px] uppercase tracking-[0.12em]">
              <th className="px-3 py-2 font-semibold">Name</th>
              <th className="px-2 py-2 font-semibold">Role</th>
              <th className="px-2 py-2 font-semibold">Last sign-in</th>
              <th className="px-2 py-2 font-semibold">Status</th>
              <th className="px-3 py-2 text-right font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {staff.map((member) => (
              <tr key={member.id} className="border-b border-ink/8 last:border-0">
                <td className="px-3 py-2">
                  <p className="font-semibold">{member.full_name}{member.id === currentUserId ? " (you)" : ""}</p>
                  <p className="text-[10.5px] text-ash">{member.email}</p>
                </td>
                <td className="px-2 py-2">
                  <select
                    value={member.role}
                    onChange={(e) => update(member, { role: e.target.value })}
                    aria-label={`Role for ${member.full_name}`}
                    className="h-8 border border-ink/25 bg-white px-1.5 text-[11px]"
                    disabled={member.id === currentUserId}
                  >
                    {Object.entries(ROLE_LABEL).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <p className="mt-0.5 max-w-[220px] text-[9.5px] leading-tight text-ash">{ROLE_HELP[member.role]}</p>
                </td>
                <td className="px-2 py-2 text-[10.5px] text-ash">{member.last_login_at ? formatDateTime(member.last_login_at) : "never"}</td>
                <td className="px-2 py-2">
                  <Badge tone={member.is_active ? "green" : "slate"}>{member.is_active ? "Active" : "Disabled"}</Badge>
                </td>
                <td className="px-3 py-2 text-right">
                  <button
                    onClick={() => update(member, { isActive: member.is_active !== 1 })}
                    disabled={member.id === currentUserId}
                    className="inline-flex items-center gap-1 border border-ink/25 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.08em] disabled:opacity-40"
                  >
                    {member.is_active ? <UserMinus className="h-3 w-3" aria-hidden /> : <UserCheck className="h-3 w-3" aria-hidden />}
                    {member.is_active ? "Disable" : "Enable"}
                  </button>
                </td>
              </tr>
            ))}
            {!staff.length ? (
              <tr>
                <td colSpan={5} className="px-3 py-10 text-center text-[12px] text-ash">
                  No staff accounts. The owner account is created during setup.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add a staff account" size="md">
        <form onSubmit={create} className="space-y-3" noValidate>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="s-name" required>Full name</Label>
              <Input id="s-name" name="fullName" required invalid={Boolean(fields.fullName)} />
              <p className="text-[10px] text-red-700">{fields.fullName}</p>
            </div>
            <div>
              <Label htmlFor="s-email" required>E-mail (login)</Label>
              <Input id="s-email" name="email" type="email" required invalid={Boolean(fields.email)} />
              <p className="text-[10px] text-red-700">{fields.email}</p>
            </div>
            <div>
              <Label htmlFor="s-password" required>Temporary password</Label>
              <Input id="s-password" name="password" type="text" required invalid={Boolean(fields.password)} />
              <p className="text-[10px] text-red-700">{fields.password}</p>
              <p className="hint">At least 10 characters with a letter and a number.</p>
            </div>
            <div>
              <Label htmlFor="s-role" required>Role</Label>
              <Select id="s-role" name="role" defaultValue="front_desk">
                <option value="manager">Manager</option>
                <option value="front_desk">Front desk</option>
                <option value="kitchen">Kitchen</option>
                <option value="delivery">Delivery</option>
                <option value="owner">Owner</option>
              </Select>
            </div>
          </div>
          {error ? <p className="text-[12px] font-medium text-red-700">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null} Create account
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
