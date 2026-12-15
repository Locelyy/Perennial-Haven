import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout/Layout';
import { IntroSplash } from './components/common/IntroSplash';
import { HomePage } from './pages/HomePage';
import { CollectionsPage } from './pages/CollectionsPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { GalleryPage } from './pages/GalleryPage';
import { AboutPage } from './pages/AboutPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { OrderStatusPage } from './pages/OrderStatusPage';
import { container, pageHeader } from './styles/ui';

const ViewerPage = lazy(() =>
  import('./pages/ViewerPage').then((module) => ({ default: module.ViewerPage })),
);

function ViewerRouteFallback() {
  return (
    <section className={pageHeader.root} aria-busy="true">
      <div className={container}>
        <p role="status">Loading 3D viewer...</p>
      </div>
    </section>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <IntroSplash />
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="collections" element={<CollectionsPage />} />
          <Route path="collections/:slug" element={<ProductDetailPage />} />
          <Route
            path="3d"
            element={
              <Suspense fallback={<ViewerRouteFallback />}>
                <ViewerPage />
              </Suspense>
            }
          />
          <Route
            path="3d/:slug"
            element={
              <Suspense fallback={<ViewerRouteFallback />}>
                <ViewerPage />
              </Suspense>
            }
          />
          <Route path="gallery" element={<GalleryPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="checkout/:slug" element={<CheckoutPage />} />
          <Route path="order/status" element={<OrderStatusPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
