import React, { useState } from 'react';
import { Plus, Trash2, MapPin, Star } from 'lucide-react';

const STAY_TYPES = ['Hotel Suite', 'Hostel Stay', 'Boutique Stay'];

const AdminRoomsTab = ({
  rooms = [],
  onAddRoom,
  onDeleteRoom,
  canAddRoom = true,
  canDeleteRoom = true,
}) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Hotel Suite');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [guests, setGuests] = useState('2');
  const [beds, setBeds] = useState('1 Queen Bed');
  const [image, setImage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canAddRoom || !title.trim() || !location.trim()) return;

    onAddRoom?.({
      id: `room-${Date.now()}`,
      title: title.trim(),
      type,
      location: location.trim(),
      price: Math.max(1, Number(price) || 50),
      guests: Math.max(1, Number(guests) || 1),
      beds: beds.trim() || '1 Queen Bed',
      rating: 4.8,
      available: true,
      housekeepingStatus: 'Clean',
      image:
        image.trim() ||
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    });

    setTitle('');
    setLocation('');
    setPrice('');
    setGuests('2');
    setBeds('1 Queen Bed');
    setImage('');
  };

  return (
    <div className="space-y-6">
      {canAddRoom && (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-base-300 bg-base-200/45 p-5"
        >
          <h2 className="text-base font-semibold">Add New Room</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Room title (e.g. Ocean Suite)"
              className="input input-bordered input-sm bg-base-100"
            />
            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="select select-bordered select-sm bg-base-100"
            >
              {STAY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location (e.g. Cox's Bazar)"
              className="input input-bordered input-sm bg-base-100"
            />
            <input
              type="number"
              min={1}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price / night ($)"
              className="input input-bordered input-sm bg-base-100"
            />
            <input
              type="number"
              min={1}
              max={20}
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              placeholder="Max guests"
              className="input input-bordered input-sm bg-base-100"
            />
            <input
              type="text"
              value={beds}
              onChange={(e) => setBeds(e.target.value)}
              placeholder="Beds (e.g. 1 King Bed)"
              className="input input-bordered input-sm bg-base-100"
            />
            <input
              type="url"
              value={image}
              onChange={(e) => setImage(e.target.value)}
              placeholder="Image URL (optional)"
              className="input input-bordered input-sm bg-base-100"
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm gap-1.5 font-semibold"
            >
              <Plus className="h-4 w-4" />
              Add Room
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => (
          <div
            key={room.id}
            className="overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-xs"
          >
            <div className="relative h-40 overflow-hidden bg-base-200">
              <img
                src={room.image}
                alt={room.title}
                className="h-full w-full object-cover"
              />
              <span className="badge badge-neutral absolute left-3 top-3 text-xs">
                {room.type}
              </span>
            </div>

            <div className="space-y-2.5 p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{room.title}</h3>
                  <p className="flex items-center gap-1 text-xs text-base-content/65">
                    <MapPin className="h-3.5 w-3.5 text-primary" />
                    {room.location}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-semibold">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {room.rating || 4.8}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="badge badge-outline badge-xs">
                  {room.housekeepingStatus || 'Clean'}
                </span>
                <span
                  className={`badge badge-xs ${
                    room.available === false ? 'badge-error badge-outline' : 'badge-success badge-outline'
                  }`}
                >
                  {room.available === false ? 'Unavailable' : 'Available'}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-base-300/70 pt-3">
                <div>
                  <span className="text-base font-bold text-primary">${room.price}</span>
                  <span className="text-xs text-base-content/60"> / night</span>
                </div>

                {canDeleteRoom && (
                  <button
                    type="button"
                    onClick={() => onDeleteRoom?.(room.id)}
                    className="btn btn-ghost btn-xs text-error gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminRoomsTab;
