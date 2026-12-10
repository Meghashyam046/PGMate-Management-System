import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Trash2, Upload, Image as ImageIcon, Pencil } from 'lucide-react';
import { DashboardLayout } from '../../layouts/DashboardLayout';
import { Modal } from '../../components/Modal';
import { EmptyState } from '../../components/EmptyState';
import { useAuth } from '../../context/AuthContext';
import { photoService } from '../../services/pgmate.service';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import type { PhotoCategory, PhotoItem } from '../../types';

const CATEGORY_TABS = ['All', 'Exterior', 'Rooms', 'Dining', 'Amenities'] as const;
const CATEGORIES: PhotoCategory[] = ['Exterior', 'Rooms', 'Dining', 'Amenities'];

const resizeImageToDataUrl = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
};

export const GalleryPage: React.FC = () => {
  const { user } = useAuth();
  const isOwner = user?.role === 'owner';

  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoItem | null>(null);

  // Add / Change photo modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState<PhotoItem | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PhotoCategory>('Rooms');
  const [caption, setCaption] = useState('');
  const [uploadMode, setUploadMode] = useState<'file' | 'url'>('file');
  const [imageUrl, setImageUrl] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const loadPhotos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await photoService.getAll();
      setPhotos(list);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load PG gallery photos.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPhotos();
  }, [loadPhotos]);

  const openAddModal = () => {
    setEditingPhoto(null);
    setTitle('');
    setCategory('Rooms');
    setCaption('');
    setUploadMode('file');
    setImageUrl('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (photo: PhotoItem) => {
    setEditingPhoto(photo);
    setTitle(photo.title);
    setCategory(photo.category);
    setCaption(photo.caption);
    setUploadMode(photo.imageUrl.startsWith('https://') ? 'url' : 'file');
    setImageUrl(photo.imageUrl);
    setFormError('');
    setModalOpen(true);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    if (!file.type.startsWith('image/')) {
      setFormError('Please select a PNG, JPG, or WebP image file.');
      return;
    }
    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setImageUrl(dataUrl);
    } catch (err) {
      setFormError(extractErrorMessage(err, 'Could not process image file.'));
    }
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!imageUrl.trim()) {
      setFormError('Please upload a photo or enter an HTTPS image URL.');
      return;
    }

    setSaving(true);
    setSuccess('');
    try {
      if (editingPhoto) {
        const updated = await photoService.update(editingPhoto._id, {
          title: title.trim(),
          category,
          caption: caption.trim() || 'PG property photo',
          imageUrl: imageUrl.trim(),
        });
        if (lightboxPhoto?._id === editingPhoto._id) {
          setLightboxPhoto(updated);
        }
        setSuccess(`Updated photo "${updated.title}".`);
      } else {
        const created = await photoService.add({
          title: title.trim(),
          category,
          caption: caption.trim() || 'PG property photo',
          imageUrl: imageUrl.trim(),
        });
        setSuccess(`Added new photo "${created.title}".`);
      }

      setModalOpen(false);
      setEditingPhoto(null);
      await loadPhotos();
    } catch (err) {
      setFormError(
        extractErrorMessage(err, editingPhoto ? 'Unable to update photo.' : 'Unable to add photo.')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setError('');
    setSuccess('');
    try {
      await photoService.remove(id);
      if (lightboxPhoto?._id === id) setLightboxPhoto(null);
      await loadPhotos();
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to remove photo.'));
    }
  };

  const filtered = photos.filter((p) =>
    categoryFilter === 'All' ? true : p.category === categoryFilter
  );

  return (
    <DashboardLayout
      title="PG Photo Gallery"
      breadcrumb={`PGMate / ${isOwner ? 'Owner' : 'Tenant'} / PG Photos`}
      primaryAction={
        isOwner ? (
          <button
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Photo</span>
          </button>
        ) : undefined
      }
    >
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-white p-1 border border-slate-200">
          {CATEGORY_TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setCategoryFilter(tab)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === tab
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <p className="text-xs font-medium text-slate-500 tabular-nums">
          Showing {filtered.length} of {photos.length} photos
          {isOwner ? ' · Click "Change" on any photo to replace or edit it' : ''}
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No photos in this category"
          description="Add photos of rooms, dining hall, or amenities to showcase your PG residence."
          action={
            isOwner ? (
              <button
                type="button"
                onClick={openAddModal}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
              >
                Add New Photo
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((photo) => (
            <article
              key={photo._id}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition-shadow hover:shadow-md"
            >
              <button
                type="button"
                onClick={() => setLightboxPhoto(photo)}
                className="relative block aspect-[4/3] w-full overflow-hidden bg-slate-100 text-left"
              >
                <img
                  src={photo.imageUrl}
                  alt={photo.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3 text-xs font-semibold text-white">
                  {photo.category} {photo.isSample ? '· Sample Photo' : ''}
                </span>
              </button>

              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold text-slate-900">
                      {photo.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {photo.caption}
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <p className="font-mono text-[11px] text-slate-400 tabular-nums">
                    Added {formatDate(photo.createdAt)}
                  </p>
                  {isOwner && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditModal(photo)}
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Change</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(photo._id)}
                        title="Delete photo"
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Change Photo Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          setModalOpen(false);
          setEditingPhoto(null);
        }}
        title={editingPhoto ? 'Change PG Photo' : 'Add New PG Photo'}
        subtitle={
          editingPhoto
            ? 'Replace this photo with a new upload/URL or update its title and caption.'
            : 'Upload a photo from your device or paste a secure HTTPS image link.'
        }
      >
        {formError && (
          <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {formError}
          </div>
        )}

        <form onSubmit={handleSavePhoto} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700">Photo Title</label>
              <input
                type="text"
                required
                minLength={2}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Deluxe Single Room"
                className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PhotoCategory)}
                className="mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700">Caption</label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Spacious room with attached balcony and study desk"
              className="mt-1.5 block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
            />
          </div>

          {/* Upload mode selector */}
          <div>
            <div className="mb-2 flex items-center gap-2 rounded-lg bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setUploadMode('file');
                  if (!editingPhoto) setImageUrl('');
                }}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  uploadMode === 'file' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Upload New Image
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadMode('url');
                  if (!editingPhoto) setImageUrl('');
                }}
                className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  uploadMode === 'url' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Paste Image URL
              </button>
            </div>

            {uploadMode === 'file' ? (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-indigo-300 bg-indigo-50/40 px-4 py-5 text-center hover:bg-indigo-50">
                <Upload className="h-6 w-6 text-indigo-600" />
                <span className="mt-2 text-xs font-medium text-slate-700">
                  {imageUrl
                    ? 'Image loaded — click to choose a different file'
                    : 'Click to choose PNG, JPG, or WebP'}
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            ) : (
              <input
                type="url"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="https://example.com/room-photo.jpg"
                className="block w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-600 focus:outline-none"
              />
            )}
          </div>

          {imageUrl && (
            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <img
                src={imageUrl}
                alt="Preview"
                referrerPolicy="no-referrer"
                className="h-40 w-full object-cover"
              />
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={() => {
                setModalOpen(false);
                setEditingPhoto(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <ImageIcon className="h-4 w-4" />
              <span>{saving ? 'Saving...' : editingPhoto ? 'Update Photo' : 'Save Photo'}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Lightbox Modal */}
      <Modal
        open={Boolean(lightboxPhoto)}
        onClose={() => setLightboxPhoto(null)}
        title={lightboxPhoto?.title || ''}
        subtitle={lightboxPhoto ? `${lightboxPhoto.category} · ${lightboxPhoto.caption}` : ''}
      >
        {lightboxPhoto && (
          <div className="space-y-4">
            <img
              src={lightboxPhoto.imageUrl}
              alt={lightboxPhoto.title}
              referrerPolicy="no-referrer"
              className="max-h-[60vh] w-full rounded-lg object-cover"
            />
            {isOwner && (
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const target = lightboxPhoto;
                    setLightboxPhoto(null);
                    openEditModal(target);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Change Photo</span>
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};
