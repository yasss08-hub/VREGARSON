'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@supabase/supabase-js';
import { useCart } from '@/context/CartContext';
import { groupProducts } from '@/lib/productGrouping';
import { motion } from 'framer-motion';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || '',
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
);

interface Product {
  id: string;
  name?: string;
  title?: string;
  description: string;
  price: number;
  image_url: string;
  category: string;
  color_variants?: ColorVariant[];
}

interface ColorVariant {
  colorName: string;
  imageUrl: string;
  imageUrls?: string[];
  productId?: string;
  name?: string;
  price?: number;
  category?: string;
}

export default function ProductDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const { addToCart, totalItems } = useCart();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedSize, setSelectedSize] = useState('M');
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [showSizeChart, setShowSizeChart] = useState(false);
  const [addedNotification, setAddedNotification] = useState(false);

  useEffect(() => {
    if (id) fetchProduct();
  }, [id]);

  async function fetchProduct() {
    try {
      const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      const groups = groupProducts(data || []);
      const group = groups.find((item) =>
        item.representative.id === id ||
        item.variants.some((variant) => variant.productId === id)
      );
      if (!group) throw new Error('Product group not found');
      setProduct({
        ...group.representative,
        color_variants: group.variants.map((variant) => ({
          colorName: variant.colorName,
          imageUrl: variant.imageUrl,
          productId: variant.productId,
          name: variant.name,
          price: variant.price,
          category: variant.category,
          imageUrls: variant.imageUrls,
        })),
      });
      const firstVariant = group.variants[0];
      setSelectedColor(firstVariant?.colorName || '');
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const handleAddToCart = () => {
    if (!product) return;
    const selectedVariant = product.color_variants?.find((variant) => variant.colorName === selectedColor);
    const cartProductId = selectedVariant?.productId || product.id;
    addToCart(
      {
        id: cartProductId,
        name: selectedVariant?.name || product.name || product.title || 'Piece',
        price: selectedVariant?.price ?? product.price,
        image_url: selectedVariant?.imageUrl || product.image_url,
        category: selectedVariant?.category || product.category,
        color: selectedColor || undefined,
      },
      selectedSize,
      selectedColor || undefined
    );
    setAddedNotification(true);
    setTimeout(() => setAddedNotification(false), 2500);
  };

  if (loading) return <div className="bg-[#0d0d0d] text-white min-h-screen flex items-center justify-center text-xs">LOADING...</div>;
  if (!product) return <div className="bg-[#0d0d0d] text-white min-h-screen flex items-center justify-center text-xs">PIECE NOT FOUND</div>;

  const selectedVariant = product.color_variants?.find((variant) => variant.colorName === selectedColor);
  const productName = selectedVariant?.name || product.name || product.title || 'Piece';
  const displayImage = selectedVariant?.imageUrls?.[selectedImageIndex] || selectedVariant?.imageUrls?.[0] || selectedVariant?.imageUrl || product.image_url;
  const rawMessage = `Hi VRE GARSON, I would like to order:\n\n*Piece:* ${productName}\n*Color:* ${selectedColor || 'Default'}\n*Size:* ${selectedSize}\n*Price:* Rs ${(selectedVariant?.price ?? product.price)?.toLocaleString()}\n\nPlease confirm availability.`;
  const whatsappMessage = encodeURIComponent(rawMessage);

  return (
    <div className="bg-[#0d0d0d] text-[#f5f5f5] min-h-screen flex flex-col justify-between">
      <header className="border-b border-[#262626] p-6 flex justify-between items-center sticky top-0 bg-[#0d0d0d] z-50">
        <Link href="/" className="text-xl font-black tracking-widest">VRE GARSON</Link>
        <Link href="/cart" className="text-xs font-bold tracking-widest">BAG ({totalItems})</Link>
      </header>

      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: 'easeOut' }}
        className="max-w-6xl mx-auto px-6 py-16 flex-grow w-full"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
          <div className="bg-[#141414] border border-[#262626] aspect-[3/4] flex items-center justify-center overflow-hidden relative">
            {displayImage ? (
              <motion.img
                key={displayImage}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.28 }}
                src={displayImage}
                alt={`${productName} - ${selectedColor || 'Default'}`}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs text-[#555] uppercase tracking-widest">NO IMAGE</span>
            )}
            {selectedVariant?.imageUrls && selectedVariant.imageUrls.length > 1 && (
              <div className="absolute left-3 top-3 z-10 flex flex-col gap-2">
                {selectedVariant.imageUrls.map((url, index) => (
                  <button
                    key={url}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`w-14 aspect-[3/4] border overflow-hidden ${selectedImageIndex === index ? 'border-white' : 'border-[#333]'}`}
                  >
                    <img src={url} alt={`${productName} photo ${index + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6 md:sticky md:top-24">
            <div>
              <p className="text-xs text-[#888] tracking-widest uppercase mb-2">{selectedVariant?.category || product.category || 'DROP'}</p>
              <h1 className="text-3xl font-black tracking-wide uppercase">{productName}</h1>
              <p className="text-xl font-bold text-[#ccc] mt-2">Rs {(selectedVariant?.price ?? product.price)?.toLocaleString()}</p>
            </div>

            {product.color_variants && product.color_variants.length > 0 && (
              <div className="space-y-3">
                <label className="text-xs tracking-widest uppercase text-[#888] block">
                  COLOR: <span className="text-white font-bold">{selectedColor}</span>
                </label>
                <div className="flex flex-wrap gap-3">
                  {product.color_variants.map((variant) => (
                    <button
                      key={variant.colorName}
                      onClick={() => {
                        setSelectedColor(variant.colorName);
                        setSelectedImageIndex(0);
                      }}
                      className={`px-4 py-3 text-[10px] font-bold tracking-widest uppercase border transition ${
                        selectedColor === variant.colorName
                          ? 'border-white bg-white text-black'
                          : 'border-[#262626] bg-[#141414] text-[#888] hover:border-[#777]'
                      }`}
                    >
                      {variant.colorName}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs tracking-widest uppercase text-[#888] block">
                  SIZE: <span className="text-white font-bold">{selectedSize}</span>
                </label>
                <button
                  onClick={() => setShowSizeChart(true)}
                  className="text-[10px] tracking-widest uppercase text-[#888] hover:text-white underline underline-offset-4"
                >
                  SIZE GUIDE
                </button>
              </div>
              <div className="flex gap-3">
                {['S', 'M', 'L', 'XL', 'XXL'].map((size) => (
                  <button
                    key={size}
                    onClick={() => setSelectedSize(size)}
                    className={`w-12 h-12 text-xs font-bold border transition ${
                      selectedSize === size ? 'border-white bg-white text-black' : 'border-[#262626] bg-[#141414] text-[#888]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3 pt-4">
              <button onClick={handleAddToCart} className="w-full bg-white text-black py-4 text-xs font-bold tracking-widest uppercase hover:bg-neutral-200 transition cursor-pointer">
                {addedNotification ? 'ADDED TO BAG ✓' : 'ADD TO BAG'}
              </button>
              <a
                href={`https://wa.me/23058188517?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center w-full bg-[#141414] border border-[#262626] text-white py-4 text-xs font-bold tracking-widest uppercase hover:border-white transition cursor-pointer"
              >
                BUY VIA WHATSAPP (+230 5818 8517)
              </a>
            </div>
          </div>
        </div>
      </motion.main>

      {showSizeChart && (
        <div
          className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          onClick={() => setShowSizeChart(false)}
        >
          <div
            className="w-full max-w-xl bg-[#141414] border border-[#333] p-6 space-y-6"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#262626] pb-4">
              <div>
                <p className="text-[10px] tracking-widest uppercase text-[#777]">{product.category || 'CATEGORY'} SIZE CHART</p>
                <h2 className="text-lg font-black tracking-widest uppercase mt-1">SIZE GUIDE</h2>
              </div>
              <button onClick={() => setShowSizeChart(false)} className="text-xl text-[#888] hover:text-white">×</button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-center border-collapse">
                <thead>
                  <tr className="text-[#888] uppercase tracking-widest">
                    <th className="border border-[#333] p-3">Size</th>
                    <th className="border border-[#333] p-3">Chest</th>
                    <th className="border border-[#333] p-3">Length</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ['S', '36–38"', '27"'],
                    ['M', '38–40"', '28"'],
                    ['L', '40–42"', '29"'],
                    ['XL', '42–44"', '30"'],
                    ['XXL', '44–46"', '31"'],
                  ].map(([size, chest, length]) => (
                    <tr key={size}>
                      <td className="border border-[#333] p-3 font-bold">{size}</td>
                      <td className="border border-[#333] p-3">{chest}</td>
                      <td className="border border-[#333] p-3">{length}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[10px] leading-relaxed text-[#777]">Measurements are approximate. Contact us on WhatsApp if you need help choosing the right size.</p>
          </div>
        </div>
      )}
    </div>
  );
}