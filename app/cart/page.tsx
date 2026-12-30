'use client';

import Link from 'next/link';
import { useCart } from '@/context/CartContext';
import { motion } from 'framer-motion';

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, totalPrice, totalItems } = useCart();

  const checkoutMessage = encodeURIComponent(
    `Hi VRE GARSON, I would like to place an order for the following items:\n\n` +
      cart.map((item) => `- ${item.name} (Color: ${item.color || 'Default'}, Size: ${item.size}) x${item.quantity} - Rs ${item.price * item.quantity}`).join('\n') +
      `\n\nTotal: Rs ${totalPrice}\n\nPlease confirm my order.`
  );

  return (
    <div className="bg-[#0d0d0d] text-[#f5f5f5] min-h-screen flex flex-col justify-between">
      <header className="border-b border-[#262626] p-6 flex justify-between items-center sticky top-0 bg-[#0d0d0d] z-40">
        <Link href="/" className="text-xl font-black tracking-widest">VRE GARSON</Link>
        <Link href="/" className="text-xs text-[#888] hover:text-white transition">← CONTINUE SHOPPING</Link>
      </header>

      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, ease: 'easeOut' }}
        className="max-w-4xl mx-auto px-6 py-12 flex-grow w-full space-y-8"
      >
        <h1 className="text-2xl font-black tracking-widest uppercase">YOUR BAG ({totalItems})</h1>

        {cart.length === 0 ? (
          <div className="bg-[#141414] border border-[#262626] p-12 text-center space-y-4">
            <p className="text-xs text-[#888] tracking-widest uppercase">Your bag is currently empty.</p>
            <Link href="/" className="inline-block bg-white text-black px-6 py-3 text-xs font-bold tracking-widest uppercase">
              START SHOPPING
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              {cart.map((item) => (
                <motion.div
                  key={`${item.id}-${item.size}-${item.color || 'default'}`}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25 }}
                  className="bg-[#141414] border border-[#262626] p-4 flex gap-4 items-center"
                >
                  <div className="w-24 md:w-28 aspect-[3/4] bg-[#0d0d0d] border border-[#262626] overflow-hidden flex-shrink-0">
                    <img src={item.image_url} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-grow space-y-1">
                    <h3 className="text-sm font-bold uppercase">{item.name}</h3>
                    <div className="flex flex-wrap gap-2 pt-1">
                      <span className="text-[9px] tracking-widest uppercase border border-[#333] px-2 py-1 text-[#aaa]">SIZE {item.size}</span>
                      <span className="text-[9px] tracking-widest uppercase border border-[#333] px-2 py-1 text-[#aaa]">{item.color || 'Default'}</span>
                    </div>
                    <p className="text-xs font-bold text-[#ccc]">Rs {item.price.toLocaleString()}</p>
                    
                    <div className="flex items-center gap-3 pt-2">
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity - 1, item.size, item.color)}
                        className="w-6 h-6 border border-[#262626] text-xs font-bold flex items-center justify-center hover:border-white"
                      >
                        -
                      </button>
                      <span className="text-xs font-bold">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.id, item.quantity + 1, item.size, item.color)}
                        className="w-6 h-6 border border-[#262626] text-xs font-bold flex items-center justify-center hover:border-white"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.id, item.size, item.color)}
                    className="text-xs text-red-400 border border-red-900/50 px-3 py-1 hover:border-red-500"
                  >
                    Remove
                  </button>
                </motion.div>
              ))}
            </div>

            <div className="bg-[#141414] border border-[#262626] p-6 space-y-6 h-fit lg:sticky lg:top-24">
              <h2 className="text-xs font-bold tracking-widest uppercase border-b border-[#262626] pb-3">ORDER SUMMARY</h2>
              <div className="flex justify-between text-xs">
                <span className="text-[#888]">Subtotal</span>
                <span className="font-bold">Rs {totalPrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-xs border-t border-[#262626] pt-3">
                <span className="text-[#888]">Total</span>
                <span className="font-bold text-sm">Rs {totalPrice.toLocaleString()}</span>
              </div>

              <a
                href={`https://wa.me/23058188517?text=${checkoutMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center w-full bg-white text-black py-4 text-xs font-bold tracking-widest uppercase hover:bg-neutral-200 transition"
              >
                CHECKOUT VIA WHATSAPP
              </a>
            </div>
          </div>
        )}
      </motion.main>
    </div>
  );
}