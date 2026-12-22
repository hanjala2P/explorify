import React from 'react';
import { Users, Baby, PawPrint } from 'lucide-react';

export default function GuestDetailsSection({
  primaryGuest,
  setPrimaryGuest,
  adults = 1,
  childrenCount = 0,
  pets = 0,
  extraAdults = [],
  setExtraAdults,
  childGuests = [],
  setChildGuests,
}) {
  const updateExtraAdult = (idx, field, value) => {
    if (!setExtraAdults) return;
    setExtraAdults((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  const updateChildGuest = (idx, field, value) => {
    if (!setChildGuests) return;
    setChildGuests((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, [field]: value } : item))
    );
  };

  return (
    <div className="space-y-4 border-t border-base-300/70 pt-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 text-sm font-bold">
          <Users className="h-4 w-4 text-base-content/70" />
          Guest Details
        </h3>
        <span className="text-xs text-base-content/60">
          {adults} Adult{adults > 1 ? 's' : ''}
          {childrenCount > 0 ? ` · ${childrenCount} Child` : ''}
          {pets > 0 ? ` · ${pets} Pet` : ''}
        </span>
      </div>

      {/* Primary Guest (auto-filled from account, editable) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-base-content/75">
            Primary Guest Name <span className="text-error">*</span>
          </span>
          <input
            type="text"
            required
            value={primaryGuest?.name || ''}
            onChange={(e) =>
              setPrimaryGuest?.((prev) => ({ ...prev, name: e.target.value }))
            }
            placeholder="Full name"
            className="input input-bordered input-sm bg-base-100"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-base-content/75">
            Phone Number <span className="text-error">*</span>
          </span>
          <input
            type="tel"
            required
            value={primaryGuest?.phone || ''}
            onChange={(e) =>
              setPrimaryGuest?.((prev) => ({ ...prev, phone: e.target.value }))
            }
            placeholder="+880 17..."
            className="input input-bordered input-sm bg-base-100"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-base-content/75">Email</span>
          <input
            type="email"
            value={primaryGuest?.email || ''}
            onChange={(e) =>
              setPrimaryGuest?.((prev) => ({ ...prev, email: e.target.value }))
            }
            placeholder="name@example.com"
            className="input input-bordered input-sm bg-base-100"
          />
        </label>
      </div>

      {/* Companions: Extra Adults (Name required, Phone & optional ID) */}
      {extraAdults.length > 0 && (
        <div className="space-y-2.5 rounded-xl border border-base-300/70 bg-base-200/40 p-3.5">
          <p className="text-xs font-semibold text-base-content/80">
            Companions — Additional Adults ({extraAdults.length})
          </p>
          <div className="space-y-2.5">
            {extraAdults.map((adult, idx) => (
              <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-12">
                <input
                  type="text"
                  required
                  value={adult.fullName || ''}
                  onChange={(e) => updateExtraAdult(idx, 'fullName', e.target.value)}
                  placeholder={`Adult ${idx + 2} name *`}
                  className="input input-bordered input-xs h-9 bg-base-100 sm:col-span-4"
                />
                <input
                  type="tel"
                  value={adult.phone || ''}
                  onChange={(e) => updateExtraAdult(idx, 'phone', e.target.value)}
                  placeholder="+880 17..."
                  className="input input-bordered input-xs h-9 bg-base-100 sm:col-span-3"
                />
                <select
                  value={adult.idType || 'NID'}
                  onChange={(e) => updateExtraAdult(idx, 'idType', e.target.value)}
                  className="select select-bordered select-xs h-9 bg-base-100 sm:col-span-2"
                >
                  <option value="NID">NID</option>
                  <option value="PASSPORT">Passport</option>
                  <option value="DRIVING_LICENSE">Driving License</option>
                </select>
                <input
                  type="text"
                  value={adult.idNumber || ''}
                  onChange={(e) => updateExtraAdult(idx, 'idNumber', e.target.value)}
                  placeholder="ID (optional)"
                  className="input input-bordered input-xs h-9 bg-base-100 sm:col-span-3"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Companions: Children (Name & Age) */}
      {childrenCount > 0 && (
        <div className="space-y-2.5 rounded-xl border border-base-300/70 bg-base-200/40 p-3.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-base-content/80">
            <Baby className="h-3.5 w-3.5" />
            Companions — Children ({childrenCount})
          </p>
          <div className="space-y-2">
            {Array.from({ length: childrenCount }).map((_, idx) => {
              const child = childGuests[idx] || { name: '', age: '' };
              return (
                <div key={idx} className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <input
                    type="text"
                    value={child.name || ''}
                    onChange={(e) => updateChildGuest(idx, 'name', e.target.value)}
                    placeholder={`Child ${idx + 1} name`}
                    className="input input-bordered input-xs h-9 bg-base-100 sm:col-span-2"
                  />
                  <input
                    type="number"
                    min={0}
                    max={17}
                    value={child.age ?? ''}
                    onChange={(e) => updateChildGuest(idx, 'age', e.target.value)}
                    placeholder="Age"
                    className="input input-bordered input-xs h-9 bg-base-100"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}

      {pets > 0 && (
        <div className="flex flex-wrap gap-3 text-xs text-base-content/70">
          <span className="inline-flex items-center gap-1 rounded-lg bg-base-200/70 px-2.5 py-1">
            <PawPrint className="h-3.5 w-3.5" />
            {pets} pet{pets > 1 ? 's' : ''}
          </span>
        </div>
      )}
    </div>
  );
}
