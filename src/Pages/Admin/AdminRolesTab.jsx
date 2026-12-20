import React, { useState } from 'react';
import { UserPlus, Trash2, ShieldCheck } from 'lucide-react';

const ROLES = ['admin', 'manager', 'receptionist', 'room-keeper'];

const AdminRolesTab = ({
  members = [],
  onRoleChange,
  onAddMember,
  onRemoveMember,
  canManageStaff = true,
}) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('receptionist');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canManageStaff || !name.trim() || !email.trim()) return;

    onAddMember?.({
      id: `st-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
    });

    setName('');
    setEmail('');
    setRole('receptionist');
  };

  return (
    <div className="space-y-6">
      {canManageStaff && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-base-300 bg-base-200/45 p-5"
        >
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <ShieldCheck className="h-4 w-4 text-primary" />
            Assign Staff Member
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-4">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Full name"
              className="input input-bordered input-sm bg-base-100"
            />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              className="input input-bordered input-sm bg-base-100"
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="select select-bordered select-sm bg-base-100"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replace('-', ' ')}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="btn btn-primary btn-sm gap-1.5 font-semibold"
            >
              <UserPlus className="h-4 w-4" />
              Add Staff
            </button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100">
        <table className="table table-zebra text-sm">
          <thead>
            <tr className="bg-base-200/70 text-xs uppercase text-base-content/70">
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td className="font-semibold">{m.name}</td>
                <td className="text-base-content/70">{m.email}</td>
                <td>
                  <select
                    disabled={!canManageStaff}
                    value={m.role}
                    onChange={(e) => onRoleChange?.(m.id, e.target.value)}
                    className="select select-bordered select-xs bg-base-100 capitalize"
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r.replace('-', ' ')}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="text-right">
                  {canManageStaff && m.email !== 'mdhanjala016pc@gmail.com' && (
                    <button
                      type="button"
                      onClick={() => onRemoveMember?.(m.id)}
                      className="btn btn-ghost btn-xs text-error gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AdminRolesTab;
