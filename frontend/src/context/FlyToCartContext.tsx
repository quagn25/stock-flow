import React, { createContext, useContext, useState, useCallback, useRef } from 'react';

interface FlyingParticle {
  id: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  image: string;
  isFlying: boolean;
}

interface FlyToCartContextValue {
  triggerFlyToCart: (e: React.MouseEvent, imageUrl: string) => void;
}

const FlyToCartContext = createContext<FlyToCartContextValue>({
  triggerFlyToCart: () => {},
});

export const useFlyToCart = () => useContext(FlyToCartContext);

export const FlyToCartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [particles, setParticles] = useState<FlyingParticle[]>([]);
  const idRef = useRef(1);

  const triggerFlyToCart = useCallback((e: React.MouseEvent, imageUrl: string) => {
    const startX = e.clientX;
    const startY = e.clientY;

    const cartEl = document.getElementById('header-cart-btn');
    let targetX = window.innerWidth - 60;
    let targetY = 32;

    if (cartEl) {
      const rect = cartEl.getBoundingClientRect();
      targetX = rect.left + rect.width / 2;
      targetY = rect.top + rect.height / 2;
    }

    const particleId = idRef.current++;
    const newParticle: FlyingParticle = {
      id: particleId,
      startX,
      startY,
      targetX,
      targetY,
      image: imageUrl,
      isFlying: false,
    };

    setParticles((prev) => [...prev, newParticle]);

    // Kích hoạt hiệu ứng bay sau 1 frame
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setParticles((prev) =>
          prev.map((p) => (p.id === particleId ? { ...p, isFlying: true } : p))
        );
      });
    });

    // Kết thúc hiệu ứng sau 700ms: xóa particle và kích hoạt nảy rung giỏ hàng
    setTimeout(() => {
      setParticles((prev) => prev.filter((p) => p.id !== particleId));

      if (cartEl) {
        cartEl.classList.remove('cart-bounce-effect');
        // Force reflow để trigger lại animation nếu bấm liên tiếp
        void cartEl.offsetWidth;
        cartEl.classList.add('cart-bounce-effect');
      }
    }, 700);
  }, []);

  return (
    <FlyToCartContext.Provider value={{ triggerFlyToCart }}>
      {children}

      {/* Render các particle bay vào giỏ */}
      {particles.map((p) => {
        const currentX = p.isFlying ? p.targetX - 18 : p.startX - 24;
        const currentY = p.isFlying ? p.targetY - 18 : p.startY - 24;
        const scale = p.isFlying ? 0.35 : 1;
        const opacity = p.isFlying ? 0.8 : 1;

        return (
          <div
            key={p.id}
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              transform: `translate3d(${currentX}px, ${currentY}px, 0) scale(${scale})`,
              opacity,
              width: 48,
              height: 48,
              borderRadius: '50%',
              overflow: 'hidden',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.35)',
              border: '2px solid #5b8e2b',
              backgroundColor: '#ffffff',
              pointerEvents: 'none',
              zIndex: 99999,
              transition: p.isFlying
                ? 'transform 0.65s cubic-bezier(0.2, 0.8, 0.25, 1), opacity 0.65s ease'
                : 'none',
              willChange: 'transform, opacity',
            }}
          >
            <img
              src={p.image}
              alt="Flying item"
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          </div>
        );
      })}
    </FlyToCartContext.Provider>
  );
};
