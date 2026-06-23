'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/store/auth';
import { useNotificationStore } from '@/store/notifications';
import CameraCapture from '@/components/CameraCapture';
import { CATEGORIES, CONDITIONS, MAX_SUPPLEMENTAL_IMAGES } from '@/lib/constants';
import { supabase } from '@/lib/supabase';
import { dataURLtoBlob } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';
import { ImagePlus, X, Loader2, Camera, CheckCircle } from 'lucide-react';

export default function NewListingPage() {
  const router = useRouter();
  const { user } = useAuthStore();
  const { addNotification } = useNotificationStore();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [category, setCategory] = useState('');
  const [condition, setCondition] = useState('');
  const [autoDiscount, setAutoDiscount] = useState(true);
  const [primaryImage, setPrimaryImage] = useState<string | null>(null);
  const [supplementalImages, setSupplementalImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<'photo' | 'details'>('photo');

  if (!user) {
    router.push('/auth');
    return null;
  }

  const handlePrimaryCapture = (imageDataUrl: string) => {
    setPrimaryImage(imageDataUrl);
    setStep('details');
  };

  const handleSupplementalUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const remaining = MAX_SUPPLEMENTAL_IMAGES - supplementalImages.length;
    const filesToProcess = Array.from(files).slice(0, remaining);

    filesToProcess.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        if (ev.target?.result) {
          setSupplementalImages((prev) => [...prev, ev.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeSupplementalImage = (index: number) => {
    setSupplementalImages((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadImage = async (dataUrl: string, folder: string): Promise<string | null> => {
    try {
      const blob = dataURLtoBlob(dataUrl);
      const fileName = `${folder}/${uuidv4()}.jpg`;

      const { error } = await supabase.storage
        .from('listing-images')
        .upload(fileName, blob, { contentType: 'image/jpeg' });

      if (error) {
        console.error('Upload error:', error);
        return null;
      }

      const { data: urlData } = supabase.storage
        .from('listing-images')
        .getPublicUrl(fileName);

      return urlData.publicUrl;
    } catch (err) {
      console.error('Upload failed:', err);
      return null;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!primaryImage || !user) return;

    setLoading(true);

    try {
      // Upload primary image
      const primaryUrl = await uploadImage(primaryImage, `${user.id}/primary`);
      if (!primaryUrl) {
        addNotification({ type: 'error', message: 'Failed to upload primary image' });
        setLoading(false);
        return;
      }

      // Upload supplemental images
      const supplementalUrls: string[] = [];
      for (const img of supplementalImages) {
        const url = await uploadImage(img, `${user.id}/supplemental`);
        if (url) supplementalUrls.push(url);
      }

      // Create listing
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          seller_id: user.id,
          title,
          description,
          price,
          category,
          condition,
          primary_image_url: primaryUrl,
          supplemental_images: supplementalUrls,
          auto_discount_enabled: autoDiscount,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        addNotification({ type: 'success', message: 'Listing published successfully!' });
        router.push(`/listing/${data.listing.id}`);
      } else {
        addNotification({ type: 'error', message: data.error || 'Failed to create listing' });
      }
    } catch {
      addNotification({ type: 'error', message: 'Something went wrong' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">Sell an Item</h1>
      <p className="text-gray-600 mb-8">List your item for fellow EWU students</p>

      {step === 'photo' && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6">
          <div className="mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <Camera className="w-5 h-5 text-ewu-blue" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-900">Live Photo Required</h2>
                <p className="text-sm text-gray-500">
                  Take a real-time photo of your item — gallery uploads not allowed for the primary image
                </p>
              </div>
            </div>
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-700">
              This ensures all listings show genuine, unedited photos of the actual item being sold.
            </div>
          </div>
          <CameraCapture
            onCapture={handlePrimaryCapture}
            label="Take a Live Photo of Your Item"
          />
        </div>
      )}

      {step === 'details' && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Primary Image Preview */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <CheckCircle className="w-5 h-5 text-green-500" />
              <h2 className="font-semibold text-gray-900">Primary Photo</h2>
            </div>
            {primaryImage && (
              <div className="relative">
                <img
                  src={primaryImage}
                  alt="Primary"
                  className="w-full max-h-64 object-cover rounded-xl"
                />
                <button
                  type="button"
                  onClick={() => { setPrimaryImage(null); setStep('photo'); }}
                  className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Supplemental Images */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-900 mb-2">Additional Photos (Optional)</h2>
            <p className="text-sm text-gray-500 mb-4">
              Upload up to {MAX_SUPPLEMENTAL_IMAGES} additional photos from your gallery
            </p>
            <div className="flex gap-4 flex-wrap">
              {supplementalImages.map((img, idx) => (
                <div key={idx} className="relative w-24 h-24">
                  <img src={img} alt={`Supplemental ${idx + 1}`} className="w-full h-full object-cover rounded-lg" />
                  <button
                    type="button"
                    onClick={() => removeSupplementalImage(idx)}
                    className="absolute -top-1 -right-1 p-1 bg-red-500 text-white rounded-full"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
              {supplementalImages.length < MAX_SUPPLEMENTAL_IMAGES && (
                <label className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:border-ewu-blue hover:bg-blue-50">
                  <ImagePlus className="w-6 h-6 text-gray-400" />
                  <span className="text-xs text-gray-400 mt-1">Add</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleSupplementalUpload}
                    multiple
                  />
                </label>
              )}
            </div>
          </div>

          {/* Item Details */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6 space-y-4">
            <h2 className="font-semibold text-gray-900">Item Details</h2>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Calculus Textbook by Thomas"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ewu-blue focus:border-transparent outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your item — condition details, usage, why you're selling..."
                rows={4}
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ewu-blue focus:border-transparent outline-none resize-none"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Price (BDT)</label>
                <input
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0"
                  min="1"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ewu-blue focus:border-transparent outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-ewu-blue focus:border-transparent outline-none bg-white"
                  required
                >
                  <option value="">Select category</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Condition</label>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {CONDITIONS.map((cond) => (
                  <button
                    key={cond.value}
                    type="button"
                    onClick={() => setCondition(cond.value)}
                    className={`p-3 rounded-lg border text-center transition-all ${
                      condition === cond.value
                        ? 'border-ewu-blue bg-blue-50 text-ewu-blue'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <span className="block text-sm font-medium">{cond.label}</span>
                    <span className="block text-xs text-gray-500 mt-0.5">{cond.description}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Auto-Discount */}
          <div className="bg-white rounded-2xl border border-gray-200 p-6">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={autoDiscount}
                onChange={(e) => setAutoDiscount(e.target.checked)}
                className="mt-1 w-5 h-5 rounded border-gray-300 text-ewu-blue focus:ring-ewu-blue"
              />
              <div>
                <span className="font-medium text-gray-900">Enable Auto-Discount</span>
                <p className="text-sm text-gray-500 mt-0.5">
                  If your item doesn&apos;t sell within 24 hours, a 15% discount will be automatically applied to help it sell faster.
                </p>
              </div>
            </label>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={loading || !primaryImage || !title || !price || !category || !condition}
            className="w-full py-3 bg-ewu-blue text-white rounded-xl font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Publishing...
              </>
            ) : (
              'Publish Listing'
            )}
          </button>
        </form>
      )}
    </div>
  );
}
