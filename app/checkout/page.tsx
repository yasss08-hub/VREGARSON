'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import { useCart } from '@/context/CartContext';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseKey);

interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  category: string;
}

export default function ProductDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { addToCart, totalItems } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState('M');
  const [addedNotification, setAddedNotification] = useState(false);

  useEffect(() => {
    if (id) {
      fetchProduct();
    }
  }, [id]);

  async function fetchProduct() {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      setProduct(data);
    } catch (err) {
      console.error('Error fetching product:', err);
    } finally {
      setLoading(false);
    }
  }

  const handleAddToCart = () => {
    if (!product) return;
    addToCart(
      {
        id: product.id,
        name: product.name,
        price: product.price,
        image_url: product.image_url,
        category: product.category,
      },
      selectedSize
    );

    setAddedNotification(true);
    setTimeout(() => setAddedNotification(false), 2500);
  };

  if (loading) {
    return (
      <div className="bg-[#0d0d0d] text-[#f5f5f5] min-h-screen flex items-center justify-center">
        <p className="text-xs uppercase tracking-widest text-[#777]">LOADING PIECE...</p>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="bg-[#0d0d0d] text-[#f5f5f5] min-h-screen flex flex-col items-center justify-center space-y-4">
        <p className="text-xs uppercase tracking-widest text-[#777]">PIECE NOT FOUND</p>
        <Link href="/shop" className="text-xs font-bold tracking-widest uppercase border border-[#333] px-6 py-3 hover:border-white transition">
          BACK TO SHOP
        </Link>
      </div>
    );
  }

  // Direct WhatsApp order link configured for +230 5818 8517
  const whatsappMessage = encodeURIComponent(
    `Hi VRE GARSON, I would like to order the following piece:\n\n- ${product.name} [Size: ${selectedSize}] - Rs ${product.price}\n\nPlease confirm availability and local delivery.`
  );

  return (
    <div className="bg-[#0d0d0d] text-[#f5f5f5] min-h-screen flex flex-col justify-between selection:bg-white selection:text-black">
      {/* Header */}
      <header className="border-b border-[#262626] bg-[#0d0d0d] sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
          <Link href="/" className="text-2xl font-black tracking-widest text-white">
            VRE GARSON
          </Link>

          <nav className="flex gap-8 text-xs tracking-widest text-[#888]">
            <Link href="/shop" className="hover:text-white transition">
              SHOP ALL
            </Link>
          </nav>

          <Link href="/cart" className="text-xs font-bold tracking-widest text-white">
            BAG ({totalItems})
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-6 py-16 flex-grow w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
          {/* Product Image */}
          <div className="bg-[#141414] border border-[#262626] aspect-square flex items-center justify-center overflow-hidden relative">
            {product.image_url ? (
              <img src={product.image_url} alt={product.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-sm uppercase tracking-widest text-[#555]">NO IMAGE</span>
            )}
          </div>

          {/* Product Info & Actions */}
          <div className="space-y-6">
            <div>
              <p className="text-xs text-[#888] tracking-widest uppercase mb-2">
                {product.category || 'DROP'}
              </p>
              <h1 className="text-3xl font-black tracking-wide uppercase text-white">{product.name}</h1>
              <p className="text-xl font-bold text-[#ccc] mt-2">Rs {product.price.toLocaleString()}</p>
            </div>

            <div className="border-t border-b border-[#262626] py-6 space-y-4">
              <p className="text-xs tracking-wider text-[#aaa] leading-relaxed">
                {product.description || 'Exclusive VRE GARSON cut and sew piece crafted for quality and durability.'}
              </p>
            </div>

            {/* Size Selector */}
            <div className="space-y-3">
              <label className="text-xs tracking-widest uppercase text-[#888] block">
                SELECT SIZE: <span className="text-white font-bold">{selectedSize}</span>
              </label>
              <div className="flex gap-3">
                {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`w-12 h-12 text-xs font-bold border transition cursor-pointer ${
                      selectedSize === size
                        ? 'border-white bg-white text-black'
                        : 'border-[#262626] bg-[#141414] text-[#888] hover:border-[#555] hover:text-white'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3 pt-4">
              <button
                onClick={handleAddToCart}
                className="w-full bg-white text-black py-4 text-xs font-bold tracking-widest uppercase hover:bg-neutral-200 transition cursor-pointer shadow-lg"
              >
                {addedNotification ? 'ADDED TO BAG âœ“' : 'ADD TO BAG'}
              </button>

              <a
                href={`https://wa.me/23058188517?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center w-full bg-[#141414] border border-[#262626] text-white py-4 text-xs font-bold tracking-widest uppercase hover:border-white transition cursor-pointer"
              >
                BUY INSTANTLY VIA WHATSAPP
              </a>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#262626] bg-[#0d0d0d] py-8 px-6 text-center text-[10px] tracking-[0.2em] text-[#666]">
        <p>Â© 2026 VRE GARSON. ALL RIGHTS RESERVED.</p>
      </footer>
    </div>
  );
}