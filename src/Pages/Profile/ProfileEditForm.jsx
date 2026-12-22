import React, { useEffect, useRef, useState } from 'react';
import {
  User as UserIcon,
  Save,
  X,
  Upload,
  MapPin,
  Home,
  Phone,
  Calendar,
  ShieldCheck,
} from 'lucide-react';

const MAX_IMAGE_SIZE_MB = 2;
const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const toDateInputValue = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
};

const ProfileEditForm = ({
  user,
  currentAvatar,
  onSave,
  onCancel,
  onError,
}) => {
  const fileInputRef = useRef(null);
  const blobUrlRef = useRef('');

  const [fullName, setFullName] = useState(user?.fullName || user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [city, setCity] = useState(user?.city || '');
  const [country, setCountry] = useState(user?.country || '');
  const [address, setAddress] = useState(user?.address || '');
  const [gender, setGender] = useState(user?.gender || '');
  const [dateOfBirth, setDateOfBirth] = useState(toDateInputValue(user?.dateOfBirth));
  const [nidOrPassport, setNidOrPassport] = useState(user?.nidOrPassport || '');
  const [emergencyContactName, setEmergencyContactName] = useState(
    user?.emergencyContactName || ''
  );
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(
    user?.emergencyContactPhone || ''
  );

  const [avatarFile, setAvatarFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(currentAvatar || '');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [saving, setSaving] = useState(false);

  const revokeBlobUrl = () => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current);
      blobUrlRef.current = '';
    }
  };

  useEffect(() => {
    setFullName(user?.fullName || user?.name || '');
    setPhone(user?.phone || '');
    setCity(user?.city || '');
    setCountry(user?.country || '');
    setAddress(user?.address || '');
    setGender(user?.gender || '');
    setDateOfBirth(toDateInputValue(user?.dateOfBirth));
    setNidOrPassport(user?.nidOrPassport || '');
    setEmergencyContactName(user?.emergencyContactName || '');
    setEmergencyContactPhone(user?.emergencyContactPhone || '');
    setAvatarFile(null);
    revokeBlobUrl();
    setPreviewUrl(currentAvatar || '');
    setAvatarFailed(false);
  }, [user, currentAvatar]);

  useEffect(() => {
    return () => revokeBlobUrl();
  }, []);

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    onError?.('');
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      onError?.('Please select a valid image file (JPG, PNG, or WebP).');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_IMAGE_SIZE_MB * 1024 * 1024) {
      onError?.(`Image size must be under ${MAX_IMAGE_SIZE_MB}MB.`);
      e.target.value = '';
      return;
    }

    const nextBlobUrl = URL.createObjectURL(file);
    revokeBlobUrl();
    blobUrlRef.current = nextBlobUrl;

    setAvatarFile(file);
    setPreviewUrl(nextBlobUrl);
    setAvatarFailed(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const trimmedName = fullName.trim();
    if (trimmedName.length < 2) {
      onError?.('Full name must be at least 2 characters.');
      return;
    }

    const payload = {
      fullName: trimmedName,
      ...(phone.trim() ? { phone: phone.trim() } : {}),
      ...(address.trim() ? { address: address.trim() } : {}),
      ...(city.trim() ? { city: city.trim() } : {}),
      ...(country.trim() ? { country: country.trim() } : {}),
      ...(gender.trim() ? { gender: gender.trim() } : {}),
      ...(dateOfBirth ? { dateOfBirth } : {}),
      ...(nidOrPassport.trim() ? { nidOrPassport: nidOrPassport.trim() } : {}),
      ...(emergencyContactName.trim()
        ? { emergencyContactName: emergencyContactName.trim() }
        : {}),
      ...(emergencyContactPhone.trim()
        ? { emergencyContactPhone: emergencyContactPhone.trim() }
        : {}),
    };

    setSaving(true);
    onError?.('');
    try {
      await onSave(payload, avatarFile);
    } catch {
      onError?.('Failed to update profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-col items-start gap-4 rounded-xl border border-base-300/80 bg-base-100 p-4 sm:flex-row sm:items-center">
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-base-300 bg-base-200">
          {previewUrl && !avatarFailed ? (
            <img
              src={previewUrl}
              alt="Avatar preview"
              referrerPolicy="no-referrer"
              onError={() => setAvatarFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-base-content/40">
              <UserIcon className="h-7 w-7" />
            </div>
          )}
        </div>
        <div className="flex-1 space-y-1.5">
          <p className="text-sm font-semibold">Profile Photo</p>
          <p className="text-xs text-base-content/65">
            Upload JPG, PNG, or WebP from your device (max {MAX_IMAGE_SIZE_MB}MB).
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleImageChange}
            className="hidden"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => fileInputRef.current?.click()}
              className="btn btn-outline btn-primary btn-xs sm:btn-sm gap-1.5"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Image
            </button>
            {avatarFile && (
              <span className="text-xs text-base-content/65">{avatarFile.name}</span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
            <UserIcon className="h-3.5 w-3.5 text-primary" />
            Full Name *
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            className="input input-bordered w-full bg-base-100 text-sm"
            required
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
            <Phone className="h-3.5 w-3.5 text-primary" />
            Phone
          </label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="e.g. +8801700000000"
            className="input input-bordered w-full bg-base-100 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            City
          </label>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. Dhaka"
            className="input input-bordered w-full bg-base-100 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            Country
          </label>
          <input
            type="text"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            placeholder="e.g. Bangladesh"
            className="input input-bordered w-full bg-base-100 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
            <Home className="h-3.5 w-3.5 text-primary" />
            Address
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House, Road, Area"
            className="input input-bordered w-full bg-base-100 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
            <Calendar className="h-3.5 w-3.5 text-primary" />
            Date of Birth
          </label>
          <input
            type="date"
            value={dateOfBirth}
            onChange={(e) => setDateOfBirth(e.target.value)}
            className="input input-bordered w-full bg-base-100 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
            Gender
          </label>
          <select
            value={gender}
            onChange={(e) => setGender(e.target.value)}
            className="select select-bordered w-full bg-base-100 text-sm"
          >
            <option value="">Select gender</option>
            <option value="MALE">Male</option>
            <option value="FEMALE">Female</option>
            <option value="OTHER">Other</option>
          </select>
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" />
            NID / Passport
          </label>
          <input
            type="text"
            value={nidOrPassport}
            onChange={(e) => setNidOrPassport(e.target.value)}
            placeholder="National ID or Passport no."
            className="input input-bordered w-full bg-base-100 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
            Emergency Contact Name
          </label>
          <input
            type="text"
            value={emergencyContactName}
            onChange={(e) => setEmergencyContactName(e.target.value)}
            placeholder="Contact person name"
            className="input input-bordered w-full bg-base-100 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-base-content/75">
            Emergency Contact Phone
          </label>
          <input
            type="tel"
            value={emergencyContactPhone}
            onChange={(e) => setEmergencyContactPhone(e.target.value)}
            placeholder="e.g. +8801800000000"
            className="input input-bordered w-full bg-base-100 text-sm"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2">
        <button
          type="submit"
          disabled={saving}
          className="btn btn-primary btn-sm gap-1.5 font-semibold"
        >
          <Save className="h-3.5 w-3.5" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="btn btn-ghost btn-sm gap-1 border border-base-300"
        >
          <X className="h-3.5 w-3.5" />
          Cancel
        </button>
      </div>
    </form>
  );
};

export default ProfileEditForm;
