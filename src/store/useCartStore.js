import { create } from "zustand";
import { persist } from "zustand/middleware";
import { trackEcommerce } from "@/lib/analytics";

const getItemKey = (productId, variantId) => `${productId}__${variantId || "base"}`;

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),
      toggleCart: () => set((state) => ({ isOpen: !state.isOpen })),

      addItem: (newItem) => {
        const key = getItemKey(newItem.productId, newItem.variantId);
        const existing = get().items.find(
          (item) => getItemKey(item.productId, item.variantId) === key
        );

        if (existing) {
          const updatedQty = existing.quantity + (newItem.quantity || 1);
          set({
            items: get().items.map((item) =>
              getItemKey(item.productId, item.variantId) === key
                ? {
                    ...item,
                    variantName: newItem.variantName || null,
                    price: Number(newItem.price),
                    quantity: updatedQty,
                  }
                : item
            ),
            isOpen: true,
          });
        } else {
          set({
            items: [
              ...get().items,
              {
                productId: newItem.productId,
                variantId: newItem.variantId || null,
                slug: newItem.slug,
                name: newItem.name,
                variantName: newItem.variantName || null,
                image: newItem.image || "/placeholder.png",
                price: Number(newItem.price),
                quantity: newItem.quantity || 1,
              },
            ],
            isOpen: true,
          });
        }
        trackEcommerce("add_to_cart", [{ ...newItem, quantity: newItem.quantity || 1 }]);
      },

      removeItem: (productId, variantId = null) => {
        const key = getItemKey(productId, variantId);
        set({
          items: get().items.filter(
            (item) => getItemKey(item.productId, item.variantId) !== key
          ),
        });
      },

      updateQuantity: (productId, variantId = null, quantity) => {
        const key = getItemKey(productId, variantId);
        if (quantity <= 0) {
          get().removeItem(productId, variantId);
          return;
        }
        set({
          items: get().items.map((item) =>
            getItemKey(item.productId, item.variantId) === key
              ? { ...item, quantity }
              : item
          ),
        });
      },

      clearCart: () => set({ items: [] }),

      getTotalItems: () =>
        get().items.reduce((sum, item) => sum + item.quantity, 0),

      getSubtotal: () =>
        get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),
    }),
    {
      name: "asokini-cart-storage",
      partialize: (state) => ({ items: state.items }), // শুধু items সেভ হবে, isOpen নয়
    }
  )
);
