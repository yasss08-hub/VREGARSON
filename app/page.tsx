'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import { useCart } from '@/context/CartContext';
import { groupProducts } from '@/lib/productGrouping';
import { motion } from 'framer-motion';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

interface ColorVariant {
  colorName: string;
  imageUrl: string;
}

interface Product {
  id: string;
  name: string;
  title?: string;
  price: number;
  image_url: string;
  category: string;
  color_variants?: ColorVariant[];
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedColors, setSelectedColors] = useState<Record<string, string>>({});
  const { totalItems } = useCart();

  useEffect(() => {
    fetchProducts();
  }, []);

  async function fetchProducts() {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      if (data) setProducts(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="bg-[#0d0d0d] text-[#f5f5f5] min-h-screen">
        <div className="border-b border-[#262626] px-8 py-6 h-[74px] bg-[#111]" />
        <div className="max-w-7xl mx-auto px-8 py-16">
          <div className="h-8 w-48 bg-[#1b1b1b] animate-pulse mb-10" />
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-8">
            {[0, 1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="border border-[#222] bg-[#121212]">
                <div className="aspect-[3/4] bg-[#1b1b1b] animate-pulse" />
                <div className="p-4 space-y-3">
                  <div className="h-2 w-20 bg-[#292929] animate-pulse" />
                  <div className="h-3 w-32 bg-[#292929] animate-pulse" />
                  <div className="h-2 w-16 bg-[#292929] animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0d0d0d] text-[#f5f5f5] min-h-screen flex flex-col justify-between selection:bg-white selection:text-black">
      {/* High-End Minimalist Header */}
      <header className="border-b border-[#262626] px-8 py-6 flex justify-between items-center sticky top-0 bg-[#0d0d0d]/90 backdrop-blur-md z-40">
        <Link href="/" className="text-sm font-black tracking-[0.25em] uppercase hover:opacity-75 transition">
          VRE GARSON
        </Link>
        <div className="flex items-center gap-8">
          <Link href="/admin" className="text-[11px] text-[#777] hover:text-white transition tracking-widest uppercase">
            ADMIN
          </Link>
          <Link href="/cart" className="text-[11px] font-bold tracking-[0.2em] uppercase border border-[#333] px-4 py-2 hover:border-white transition">
            BAG [{totalItems}]
          </Link>
        </div>
      </header>

      {/* Editorial Hero */}
      {products.length > 0 && (
        <section className="border-b border-[#262626] max-w-7xl mx-auto w-full grid md:grid-cols-2 min-h-[520px]">
          <div className="px-8 py-16 md:px-12 md:py-24 flex flex-col justify-center space-y-6">
            <p className="text-[10px] text-[#777] tracking-[0.4em] uppercase">MAURITIUS • EXCLUSIVE DROPS</p>
            <h1 className="text-4xl md:text-6xl font-black tracking-[0.08em] uppercase leading-[0.92]">
              PREMIUM<br />STREETWEAR
            </h1>
            <p className="text-xs text-[#888] max-w-md tracking-wider leading-relaxed">
              Engineered aesthetics. Limited quantities available via WhatsApp instant checkout.
            </p>
            <Link href={`/shop/${products[0].id}`} className="w-fit border-b border-white pb-2 text-[10px] font-bold tracking-[0.25em] uppercase hover:text-[#888] hover:border-[#888] transition">
              SHOP THE LATEST DROP →
            </Link>
          </div>
          <Link href={`/shop/${products[0].id}`} className="relative min-h-[420px] overflow-hidden bg-[#111]">
            <motion.img
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.55 }}
              src={products[0].color_variants?.[0]?.imageUrl || products[0].image_url}
              alt={products[0].name || products[0].title}
              className="absolute inset-0 w-full h-full object-cover object-center hover:scale-105 transition duration-700 ease-out"
            />
            <span className="absolute left-6 bottom-6 bg-black/75 border border-white/20 px-3 py-2 text-[9px] tracking-[0.25em] uppercase">
              LATEST DROP
            </span>
          </Link>
        </section>
      )}

      {/* Catalog Grid */}
      <motion.main
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="max-w-7xl mx-auto px-8 py-16 flex-grow w-full"
      >
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-8">
          {groupProducts(products).map((group, index) => {
            const p = group.representative;
            const selectedColor = selectedColors[group.key] || group.variants[0]?.colorName;
            const selectedVariant = group.variants.find((variant) => variant.colorName === selectedColor);
            const displayImage = selectedVariant?.imageUrls?.[0] || selectedVariant?.imageUrl || group.variants[0]?.imageUrls?.[0] || group.variants[0]?.imageUrl || p.image_url;
            const displayPrice = selectedVariant?.price ?? p.price;
            return (
              <motion.div
                key={p.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35, delay: index * 0.035, ease: 'easeOut' }}
                className="bg-[#121212] border border-[#222] flex flex-col justify-between group overflow-hidden transition hover:border-[#555]"
              >
                <div>
                  <div className="aspect-[3/4] bg-[#0a0a0a] overflow-hidden relative">
                    <Link href={`/shop/${p.id}`} className="absolute inset-0 z-0" aria-label={`View ${p.name || p.title}`}>
                    {displayImage ? (
                      <img
                        src={displayImage}
                        alt={`${p.name || p.title} - ${selectedColor || 'Default'}`}
                        className="w-full h-full object-cover object-center group-hover:scale-105 transition duration-700 ease-out"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[10px] text-[#444] tracking-widest uppercase">
                        NO IMAGE
                      </div>
                    )}
                    </Link>
                  </div>
                  {group.variants.length > 0 && (
                    <div className="px-4 py-3 border-t border-[#222] flex flex-wrap gap-2">
                      {group.variants.map((variant) => (
                        <button
                          key={variant.colorName}
                          type="button"
                          onClick={() => setSelectedColors((current) => ({ ...current, [group.key]: variant.colorName }))}
                          title={variant.colorName}
                          aria-label={`Show ${variant.colorName}`}
                          className={`h-7 px-2.5 text-[8px] font-bold tracking-widest uppercase border transition ${
                            selectedColor === variant.colorName
                              ? 'bg-white text-black border-white'
                              : 'bg-[#111] text-[#aaa] border-[#333] hover:border-white hover:text-white'
                          }`}
                        >
                          {variant.colorName}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="p-6 space-y-2">
                    <p className="text-[10px] text-[#777] tracking-widest uppercase">{p.category || 'DROP'}</p>
                    <h3 className="text-xs font-bold tracking-wider uppercase text-white">{p.name || p.title}</h3>
                    <p className="text-xs font-semibold text-[#aaa]">Rs {displayPrice?.toLocaleString()}</p>
                  </div>
                </div>
                <div className="p-6 pt-0">
                  <Link
                    href={`/shop/${p.id}`}
                    className="block text-center w-full bg-[#1a1a1a] border border-[#333] py-3.5 text-[11px] font-bold tracking-[0.2em] uppercase hover:bg-white hover:text-black hover:border-white transition duration-300"
                  >
                    VIEW PIECE
                  </Link>
                </div>
              </motion.div>
            );
          })}
        </div>
      </motion.main>

      {/* Footer */}
      <footer className="border-t border-[#262626] px-8 py-8 text-center text-[10px] text-[#666] tracking-[0.2em] uppercase">
        © {new Date().getFullYear()} VRE GARSON • ALL RIGHTS RESERVED
      </footer>
    </div>
  );
}