import { useState } from 'react';
import { ORDER_STATUS_PATH } from '../../lib/checkout';

export function IntroSplash() {
  // Buyers coming back from the Midtrans payment window go straight to their order status.
  const [visible, setVisible] = useState(() => window.location.pathname !== ORDER_STATUS_PATH);

  if (!visible) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-300 flex animate-intro-exit items-center justify-center bg-forest px-gutter"
      aria-hidden="true"
      onAnimationEnd={(event) => {
        if (event.animationName === 'intro-exit') {
          setVisible(false);
        }
      }}
    >
      <p className="max-w-none animate-intro-title text-center font-display text-hero font-medium tracking-[-0.01em] text-ivory">
        PerennialHaven
      </p>
    </div>
  );
}
