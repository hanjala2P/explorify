import React, { useState } from 'react';
import { UserCog, UserPlus, Trash2 } from 'lucide-react';

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin', badge: 'badge-error' },
  { value: 'manager', label: 'Manager', badge: 'badge-primary' },
  { value: 'receptionist', label: 'Receptionist', badge: 'badge-info' },
  { value: 'room-keeper', label: 'Room Keeper', badge: 'badge-warning' },
  { value: 'guest', label: 'Guest', badge: 'badge-ghost' },
];

const getRoleBadge = (role) => {
  return ROLE_OPTIONS.find((r) => r.value === role)?.badge || 'badge-ghost';
};

const AdminRolesTab = ({ members, onRoleChange, onAddMember, onRemoveMember }) => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('receptionist');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;

    onAddMember({
      id: `staff-${Date.now()}`,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role,
    });

    setName('');
    setEmail('');
    setRole('receptionist');
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Add Staff / Assign Role Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-base-300 bg-base-200/45 p-6 lg:col-span-4"
      >
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <UserPlus className="h-5 w-5 text-primary" />
          Assign Staff Role
        </h2>
        <p className="text-xs text-base-content/70">
          Add a team member and assign their role (Manager, Receptionist, Room Keeper, etc.).
        </p>

        <div>
          <label className="mb-1 block text-xs font-semibold text-base-content/75">
            Full Name *
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Kamal Uddin"
            className="input input-bordered input-sm w-full bg-base-100 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-base-content/75">
            Email Address *
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="kamal@explorify.stay"
            className="input input-bordered input-sm w-full bg-base-100 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-base-content/75">
            Role
          </label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value)}
            className="select select-bordered select-sm w-full bg-base-100 text-sm"
          >
            {ROLE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <button type="submit" className="btn btn-primary btn-sm w-full font-semibold">
          <UserCog className="h-4 w-4" />
          Save & Assign Role
        </button>
      </form>

      {/* Team & Roles Table */}
      <div className="overflow-x-auto rounded-2xl border border-base-300 bg-base-100 lg:col-span-8">
        <table className="table table-zebra w-full text-sm">
          <thead>
            <tr className="bg-base-200/70 text-xs uppercase tracking-wider text-base-content/70">
              <th>Name</th>
              <th>Email</th>
              <th>Current Role</th>
              <th>Change Role</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {members.map((member) => (
              <tr key={member.id}>
                <td className="font-semibold">{member.name}</td>
                <td className="text-xs text-base-content/70">{member.email}</td>
                <td>
                  <span className={`badge badge-sm font-semibold capitalize ${getRoleBadge(member.role)}`}>
                    {member.role.replace('-', ' ')}
                  </span>
                </td>
                <td>
                  <select
                    value={member.role}
                    onChange={(e) => onRoleChange(member.id, e.target.value)}
                    className="select select-bordered select-xs bg-base-100"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <button
                    type="button"
                    onClick={() => onRemoveMember(member.id)}
                    className="btn btn-ghost btn-xs text-error"
                    title="Remove member"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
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
