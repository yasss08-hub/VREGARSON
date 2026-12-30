'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { motion } from 'framer-motion';

interface ColorVariant {
  colorName: string;
  imageUrl: string;
  imageUrls?: string[];
}

interface Product {
  id: string;
  name?: string;
  title?: string;
  price: number;
  category?: string;
  description?: string;
  image_url?: string;
  color_variants?: ColorVariant[];
}

const SESSION_KEY = 'vg_admin_unlocked';

export default function AdminPage() {
  const [loadingSession, setLoadingSession] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);

  // Password login form state
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  // Inventory state
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [form, setForm] = useState({
    name: '',
    price: '',
    category: 'Apparel',
    description: '',
    image_url: '',
  });

  const [variants, setVariants] = useState<ColorVariant[]>([]);
  const [newColorName, setNewColorName] = useState('');
  const [activeTab, setActiveTab] = useState<'add' | 'inventory' | 'settings'>('add');

  useEffect(() => {
    const unlocked = sessionStorage.getItem(SESSION_KEY) === 'true';
    if (unlocked) {
      setIsAuthorized(true);
      fetchProducts();
    }
    setLoadingSession(false);
  }, []);

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoggingIn(true);

    try {
      const res = await fetch('/api/admin-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();

      if (res.ok && data.ok) {
        sessionStorage.setItem(SESSION_KEY, 'true');
        setIsAuthorized(true);
        setPassword('');
        fetchProducts();
      } else {
        setAuthError(data.error || 'Invalid admin password.');
      }
    } catch {
      setAuthError('Could not verify password. Try again.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setIsAuthorized(false);
    setPassword('');
  };

  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      if (!supabase) return;
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) alert(error.message);
      else if (data) setProducts(data);
    } catch (err: any) {
      alert(err.message || 'Failed to fetch inventory');
    } finally {
      setLoadingProducts(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleMainFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    try {
      if (!e.target.files || e.target.files.length === 0) return;
      setUploadingImage(true);
      if (!supabase) return;

      const file = e.target.files[0];
      const fileExt = file.name.split('.').pop();
      const fileName = `main-${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage.from('products').upload(fileName, file);
      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('products').getPublicUrl(fileName);
      if (data?.publicUrl) setForm((prev) => ({ ...prev, image_url: data.publicUrl }));
    } catch (err: any) {
      alert(`Upload failed: ${err.message}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const handleVariantFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    try {
      if (!e.target.files || e.target.files.length === 0) return;
      if (!supabase) return;
      setUploadingImage(true);

      const uploadedUrls: string[] = [];
      for (const file of Array.from(e.target.files)) {
        const fileExt = file.name.split('.').pop();
        const fileName = `var-${Math.random().toString(36).substring(2)}-${Date.now()}-${file.name}.${fileExt}`;
        const { error: uploadError } = await supabase.storage.from('products').upload(fileName, file);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('products').getPublicUrl(fileName);
        if (data?.publicUrl) uploadedUrls.push(data.publicUrl);
      }

      const updated = [...variants];
      const existingUrls = updated[index].imageUrls || (updated[index].imageUrl ? [updated[index].imageUrl] : []);
      updated[index].imageUrls = [...existingUrls, ...uploadedUrls];
      updated[index].imageUrl = updated[index].imageUrl || uploadedUrls[0] || '';
      setVariants(updated);
    } catch (err: any) {
      alert(`Variant upload failed: ${err.message}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const addColorVariantSlot = () => {
    if (!newColorName.trim()) {
      alert('Please enter a color name.');
      return;
    }
    setVariants([...variants, { colorName: newColorName.trim(), imageUrl: '', imageUrls: [] }]);
    setNewColorName('');
  };

  const removeVariant = (index: number) => {
    setVariants(variants.filter((_, i) => i !== index));
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.price.trim()) {
      alert('Please fill in piece name and price.');
      return;
    }

    try {
      setSubmitting(true);
      if (!supabase) return;

      const { error } = await supabase.from('products').insert([
        {
          name: form.name.trim(),
          title: form.name.trim(),
          price: parseFloat(form.price),
          category: form.category.trim() || 'Apparel',
          description: form.description.trim(),
          image_url: form.image_url.trim() || (variants.length > 0 ? variants[0].imageUrl : ''),
          color_variants: variants,
        },
      ]);

      if (error) {
        alert(`Error: ${error.message}`);
      } else {
        setForm({ name: '', price: '', category: 'Apparel', description: '', image_url: '' });
        setVariants([]);
        setNewColorName('');
        fetchProducts();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Drop this piece from inventory?')) return;
    if (!supabase) return;
    await supabase.from('products').delete().eq('id', id);
    setProducts(products.filter((p) => p.id !== id));
  };

  if (loadingSession) {
    return (
      <div className="bg-[#0d0d0d] text-white min-h-screen flex items-center justify-center text-xs tracking-widest uppercase">
        VERIFYING CREDENTIALS...
      </div>
    );
  }

  // Render Login Screen if Not Authorized
  if (!isAuthorized) {
    return (
      <div className="bg-[#0d0d0d] text-[#f5f5f5] min-h-screen flex items-center justify-center px-6">
        <div className="max-w-md w-full bg-[#141414] border border-[#262626] p-8 space-y-6">
          <h1 className="text-xl font-black tracking-widest text-center uppercase">VRE GARSON — ADMIN</h1>

          {authError && (
            <p className="text-xs text-red-400 bg-red-950/50 border border-red-900 p-3 text-center">
              {authError}
            </p>
          )}

          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div>
              <label className="text-[10px] text-[#888] block mb-1 uppercase tracking-wider">Password</label>
              <input
                type="password"
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-[#0d0d0d] border border-[#262626] p-3 text-xs text-white outline-none focus:border-white transition-colors"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full bg-white text-black py-3 text-xs font-bold uppercase tracking-widest cursor-pointer hover:bg-gray-200 transition-colors"
            >
              {loggingIn ? 'CHECKING...' : 'ENTER ADMIN'}
            </button>
          </form>

          <Link
            href="/"
            className="block text-center text-[10px] text-[#777] hover:text-white tracking-widest uppercase"
          >
            ← Back to Store
          </Link>
        </div>
      </div>
    );
  }

  const totalCatalogValue = products.reduce((sum, item) => sum + (item.price || 0), 0);

  return (
    <div className="bg-[#0d0d0d] text-[#f5f5f5] min-h-screen">
      <header className="border-b border-[#262626] p-6 flex justify-between items-center bg-[#111]">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-xl font-black tracking-widest">VRE GARSON</Link>
          <span className="text-[10px] bg-[#222] text-[#888] px-2 py-1 rounded tracking-widest uppercase">ADMIN DASHBOARD</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={handleLogout}
            className="text-xs text-red-400 border border-red-900 px-3 py-1 cursor-pointer hover:bg-red-950 transition-colors"
          >
            LOCK
          </button>
        </div>
      </header>

      {/* Metrics Header */}
      <div className="max-w-7xl mx-auto px-6 pt-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-[#141414] border border-[#262626] p-4">
            <p className="text-[10px] text-[#888] tracking-widest uppercase">Total Pieces</p>
            <p className="text-xl font-black mt-1">{products.length}</p>
          </div>
          <div className="bg-[#141414] border border-[#262626] p-4">
            <p className="text-[10px] text-[#888] tracking-widest uppercase">Catalog Value</p>
            <p className="text-xl font-black mt-1">Rs {totalCatalogValue.toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 pt-8 flex gap-8 border-b border-[#262626]">
        {([
          ['add', 'ADD DROP'],
          ['inventory', 'INVENTORY'],
          ['settings', 'SETTINGS'],
        ] as const).map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`pb-3 text-[10px] tracking-[0.2em] uppercase border-b-2 transition ${
              activeTab === tab ? 'border-white text-white' : 'border-transparent text-[#777] hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <motion.main
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 lg:grid-cols-3 gap-12"
      >
        {/* Add Drop Section */}
        <div className={`${activeTab === 'add' ? '' : 'hidden'} bg-[#141414] border border-[#262626] p-6 space-y-6 h-fit`}>
          <h2 className="text-xs font-bold tracking-widest uppercase border-b border-[#262626] pb-2">ADD DROP WITH COLORS</h2>
          <form onSubmit={handleAddProduct} className="space-y-4 text-xs">
            <div>
              <label className="text-[#888] block mb-1">Piece Name</label>
              <input type="text" name="name" required value={form.name} onChange={handleChange} placeholder="e.g. Oversized Knit Sweater" className="w-full bg-[#0d0d0d] border border-[#262626] p-3 text-white focus:outline-none focus:border-white" />
            </div>
            <div>
              <label className="text-[#888] block mb-1">Price (Rs)</label>
              <input type="number" name="price" required value={form.price} onChange={handleChange} placeholder="1200" className="w-full bg-[#0d0d0d] border border-[#262626] p-3 text-white focus:outline-none focus:border-white" />
            </div>
            <div>
              <label className="text-[#888] block mb-1">Category</label>
              <input type="text" name="category" value={form.category} onChange={handleChange} placeholder="Apparel, Hoodies, Accessories" className="w-full bg-[#0d0d0d] border border-[#262626] p-3 text-white focus:outline-none focus:border-white" />
            </div>

            <div>
              <label className="text-[#888] block mb-1">Main Cover Image (Fallback)</label>
              <input type="file" accept="image/*" onChange={handleMainFileUpload} className="w-full bg-[#0d0d0d] border border-[#262626] p-2 text-gray-400 mb-2 cursor-pointer" />
              <input type="text" name="image_url" placeholder="Or paste image URL" value={form.image_url} onChange={handleChange} className="w-full bg-[#0d0d0d] border border-[#262626] p-3 text-white focus:outline-none focus:border-white" />

              {form.image_url && (
                <div className="mt-2 w-16 aspect-[3/4] bg-[#0d0d0d] border border-[#262626] overflow-hidden">
                  <img src={form.image_url} alt="Cover Preview" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            {/* Color Variants Section */}
            <div className="border-t border-[#262626] pt-4 space-y-3">
              <label className="font-bold text-white block uppercase tracking-wider">Color Options & Variant Photos</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Color Name (e.g. Light Blue)"
                  value={newColorName}
                  onChange={(e) => setNewColorName(e.target.value)}
                  className="bg-[#0d0d0d] border border-[#262626] p-2 text-white flex-grow focus:outline-none"
                />
                <button type="button" onClick={addColorVariantSlot} className="bg-white text-black px-4 py-2 font-bold cursor-pointer hover:bg-gray-200">
                  +
                </button>
              </div>

              {variants.map((v, idx) => (
                <div key={idx} className="bg-[#0d0d0d] border border-[#262626] p-3 space-y-2">
                  <div className="flex justify-between items-center text-white font-bold">
                    <span>{v.colorName}</span>
                    <button type="button" onClick={() => removeVariant(idx)} className="text-red-400 text-[10px] cursor-pointer hover:underline">Remove</button>
                  </div>
                  <input type="file" accept="image/*" multiple onChange={(e) => handleVariantFileUpload(e, idx)} className="text-[10px] text-gray-400 cursor-pointer" />

                  {(v.imageUrls?.length || v.imageUrl) ? (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {(v.imageUrls?.length ? v.imageUrls : [v.imageUrl]).map((url, photoIndex) => (
                        <div key={photoIndex} className="w-8 h-8 bg-[#141414] border border-[#262626] overflow-hidden">
                          <img src={url} alt={`${v.colorName} ${photoIndex + 1}`} className="w-full h-full object-cover" />
                        </div>
                      ))}
                      <p className="text-[10px] text-green-400">{v.imageUrls?.length || 1} Photo(s) ✓</p>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>

            <div>
              <label className="text-[#888] block mb-1">Description</label>
              <textarea name="description" rows={3} value={form.description} onChange={handleChange} placeholder="Product features and materials..." className="w-full bg-[#0d0d0d] border border-[#262626] p-3 text-white resize-none focus:outline-none focus:border-white" />
            </div>

            <button type="submit" disabled={submitting || uploadingImage} className="w-full bg-white text-black py-3 font-bold tracking-widest uppercase cursor-pointer hover:bg-gray-200 transition-colors">
              {submitting ? 'PUBLISHING...' : uploadingImage ? 'UPLOADING IMAGE...' : 'PUBLISH DROP'}
            </button>
          </form>
          <div className="border-t border-[#262626] pt-5 space-y-3">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#777]">LIVE PREVIEW</p>
            <div className="border border-[#333] bg-[#0d0d0d] overflow-hidden">
              <div className="aspect-[3/4] bg-[#141414] overflow-hidden">
                {form.image_url ? (
                  <img src={form.image_url} alt="Live preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] text-[#555] uppercase tracking-widest">NO IMAGE</div>
                )}
              </div>
              <div className="p-4 space-y-2">
                <p className="text-[9px] text-[#777] tracking-widest uppercase">{form.category || 'DROP'}</p>
                <h3 className="text-xs font-bold tracking-wider uppercase">{form.name || 'PIECE NAME'}</h3>
                <p className="text-xs text-[#aaa]">Rs {form.price ? Number(form.price).toLocaleString() : '0'}</p>
                {variants.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {variants.map((variant) => (
                      <span key={variant.colorName} className="text-[8px] border border-[#333] px-2 py-1 text-[#aaa] uppercase">{variant.colorName}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Active Inventory List */}
        <div className={`${activeTab === 'inventory' ? '' : 'hidden'} lg:col-span-3 space-y-4`}>
          <div className="flex justify-between items-center border-b border-[#262626] pb-2">
            <h2 className="text-xs font-bold tracking-widest uppercase">ACTIVE INVENTORY ({products.length})</h2>
            <button onClick={fetchProducts} className="text-[10px] text-[#888] hover:text-white uppercase tracking-wider">Refresh List</button>
          </div>

          {loadingProducts ? (
            <p className="text-xs text-[#888]">Loading catalog...</p>
          ) : products.length === 0 ? (
            <p className="text-xs text-[#888] bg-[#141414] p-6 border border-[#262626] text-center">No pieces published yet.</p>
          ) : (
            products.map((p) => (
              <div key={p.id} className="bg-[#141414] border border-[#262626] p-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-16 aspect-[3/4] bg-[#0d0d0d] border border-[#262626] overflow-hidden flex-shrink-0">
                    {p.image_url ? (
                      <img src={p.image_url} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-[#444]">NO PIC</div>
                    )}
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white">{p.name || p.title}</h3>
                    <p className="text-xs text-[#888]">
                      Rs {p.price?.toLocaleString()} — {p.color_variants?.length || 0} Colors
                    </p>

                    {/* Color Badges */}
                    {p.color_variants && p.color_variants.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {p.color_variants.map((v, i) => (
                          <span key={i} className="text-[9px] bg-[#0d0d0d] border border-[#262626] px-1.5 py-0.5 text-[#aaa]">
                            {v.colorName}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <button onClick={() => handleDeleteProduct(p.id)} className="text-xs border border-red-900 text-red-400 px-3 py-1 cursor-pointer hover:bg-red-950 transition-colors flex-shrink-0">
                  Delete
                </button>
              </div>
            ))
          )}
        </div>

        <div className={`${activeTab === 'settings' ? '' : 'hidden'} lg:col-span-3 grid md:grid-cols-2 gap-6`}>
          <div className="bg-[#141414] border border-[#262626] p-6 space-y-3">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#777]">WHATSAPP CHECKOUT</p>
            <p className="text-xl font-black tracking-widest">+230 5818 8517</p>
            <p className="text-xs text-[#888] leading-relaxed">The working WhatsApp number used by cart and product checkout links.</p>
          </div>
          <div className="bg-[#141414] border border-[#262626] p-6 space-y-4">
            <p className="text-[10px] tracking-[0.2em] uppercase text-[#777]">ADMIN SESSION</p>
            <p className="text-sm font-bold uppercase">Session unlocked</p>
            <button onClick={handleLogout} className="border border-red-900 text-red-400 px-4 py-2 text-[10px] tracking-widest uppercase hover:bg-red-950">
              LOCK ADMIN
            </button>
          </div>
        </div>
      </motion.main>
    </div>
  );
}