import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2, MapPin } from 'lucide-react';

const AdminRoomsTab = ({ rooms, onAddRoom, onDeleteRoom }) => {
  const [title, setTitle] = useState('');
  const [type, setType] = useState('Hotel Suite');
  const [location, setLocation] = useState('');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !location.trim() || !price) return;

    onAddRoom({
      id: `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now()}`,
      title: title.trim(),
      type,
      location: location.trim(),
      price: Number(price),
      rating: 4.8,
      image:
        image.trim() ||
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=800&q=80',
    });

    setTitle('');
    setLocation('');
    setPrice('');
    setImage('');
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <motion.form
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-base-300 bg-base-200/45 p-6 lg:col-span-4"
      >
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Plus className="h-5 w-5 text-primary" />
          Add New Room
        </h2>

        <div>
          <label className="mb-1 block text-xs font-semibold text-base-content/75">
            Room Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Ocean View Suite"
            className="input input-bordered input-sm w-full bg-base-100 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-base-content/75">
            Stay Type
          </label>
          <select
            value={type}
            onChange={(e) => setType(e.target.value)}
            className="select select-bordered select-sm w-full bg-base-100 text-sm"
          >
            <option value="Hotel Suite">Hotel Suite</option>
            <option value="Hostel Pod">Hostel Pod</option>
            <option value="Boutique Loft">Boutique Loft</option>
            <option value="Family Room">Family Room</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-base-content/75">
            Location *
          </label>
          <input
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Cox's Bazar, Bangladesh"
            className="input input-bordered input-sm w-full bg-base-100 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-base-content/75">
            Price per night ($) *
          </label>
          <input
            type="number"
            min={1}
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="e.g. 95"
            className="input input-bordered input-sm w-full bg-base-100 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-base-content/75">
            Image URL (Optional)
          </label>
          <input
            type="url"
            value={image}
            onChange={(e) => setImage(e.target.value)}
            placeholder="https://images.unsplash.com/..."
            className="input input-bordered input-sm w-full bg-base-100 text-sm"
          />
        </div>

        <button type="submit" className="btn btn-primary btn-sm w-full font-semibold">
          <Plus className="h-4 w-4" />
          Add Room
        </button>
      </motion.form>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-8">
        {rooms.map((room) => (
          <div
            key={room.id}
            className="flex flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-xs"
          >
            <img src={room.image} alt={room.title} className="h-40 w-full object-cover" />
            <div className="flex flex-1 flex-col justify-between p-4">
              <div>
                <span className="badge badge-primary badge-outline badge-xs">{room.type}</span>
                <h3 className="mt-1 font-semibold">{room.title}</h3>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-base-content/65">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  {room.location}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-base-300/70 pt-3">
                <span className="text-base font-bold text-primary">
                  ${room.price}
                  <span className="text-xs font-normal text-base-content/60"> / night</span>
                </span>
                <button
                  type="button"
                  onClick={() => onDeleteRoom(room.id)}
                  className="btn btn-ghost btn-xs text-error"
                >
                  <Trash2 className="h-4 w-4" />
                  Remove
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminRoomsTab;
