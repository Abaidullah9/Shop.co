import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { AddressProvider } from './context/AddressContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';

// Route-level code splitting (keeps admin charts/PDF libraries out of storefront initial bundle)
const Home = lazy(() => import('./pages/Home'));
const Shop = lazy(() => import('./pages/Shop'));
const ProductDetails = lazy(() => import('./pages/ProductDetails'));
const Cart = lazy(() => import('./pages/Cart'));

const Login = lazy(() => import('./pages/auth/Login'));
const Register = lazy(() => import('./pages/auth/Register'));
const ForgotPassword = lazy(() => import('./pages/auth/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/auth/ResetPassword'));

const UserLayout = lazy(() => import('./pages/user/UserLayout'));
const Profile = lazy(() => import('./pages/user/Profile'));
const Orders = lazy(() => import('./pages/user/Orders'));
const Addresses = lazy(() => import('./pages/user/Addresses'));

const Checkout = lazy(() => import('./pages/checkout/Checkout'));
const Success = lazy(() => import('./pages/checkout/Success'));
const Cancel = lazy(() => import('./pages/checkout/Cancel'));

const AdminLayout = lazy(() => import('./pages/admin/AdminLayout'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'));
const AdminAddProduct = lazy(() => import('./pages/admin/AdminAddProduct'));
const AdminEditProduct = lazy(() => import('./pages/admin/AdminEditProduct'));
const AdminAttributes = lazy(() => import('./pages/admin/AdminAttributes'));
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'));
const AdminOrderDetails = lazy(() => import('./pages/admin/AdminOrderDetails'));
const AdminCoupons = lazy(() => import('./pages/admin/AdminCoupons'));
const AdminCustomers = lazy(() => import('./pages/admin/AdminCustomers'));
const AdminProductVariants = lazy(() => import('./pages/admin/AdminProductVariants'));
const AdminSales = lazy(() => import('./pages/admin/AdminSales'));
const AdminReviews = lazy(() => import('./pages/admin/AdminReviews'));

const PageLoader = () => (
  <output className="container page-loader" aria-live="polite">
    <span className="page-loader-mark" aria-hidden="true">S</span>
    <span>Loading SHOP.CO</span>
  </output>
);

const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);
  return null;
};

const GuestOnlyRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading, isAdmin } = useAuth();
  if (isLoading) return <PageLoader />;
  if (user) return <Navigate to={isAdmin ? '/admin' : '/'} replace />;
  return <>{children}</>;
};

const StorefrontLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <Navbar />
    <main style={{ minHeight: '80vh' }}>{children}</main>
    <Footer />
  </>
);

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AddressProvider>
          <CartProvider>
            <Router>
              <ScrollToTop />
              <Helmet>
                <title>SHOP.CO — Modern Fashion E-Commerce</title>
                <meta
                  name="description"
                  content="Discover premium products at the best prices on SHOP.CO."
                />
              </Helmet>
              <Toaster
                position="top-right"
                toastOptions={{
                  duration: 3200,
                  style: {
                    background: '#0b0b0c',
                    color: '#ffffff',
                    borderRadius: '12px',
                    fontSize: '0.875rem',
                    fontWeight: 500,
                    padding: '12px 16px',
                    boxShadow: '0 12px 32px rgba(11, 11, 12, 0.2)',
                  },
                }}
              />
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  {/* Storefront Routes */}
                  <Route path="/" element={<StorefrontLayout><Home /></StorefrontLayout>} />
                  <Route path="/shop" element={<StorefrontLayout><Shop /></StorefrontLayout>} />
                  <Route path="/shop/:id" element={<StorefrontLayout><ProductDetails /></StorefrontLayout>} />
                  <Route path="/cart" element={<StorefrontLayout><Cart /></StorefrontLayout>} />

                  {/* Checkout Routes (guest-accessible) */}
                  <Route path="/checkout" element={<StorefrontLayout><Checkout /></StorefrontLayout>} />
                  <Route path="/checkout/success" element={<StorefrontLayout><Success /></StorefrontLayout>} />
                  <Route path="/checkout/cancel" element={<StorefrontLayout><Cancel /></StorefrontLayout>} />

                  {/* Auth Routes */}
                  <Route path="/auth" element={<Navigate to="/auth/login" replace />} />
                  <Route path="/auth/login" element={<GuestOnlyRoute><StorefrontLayout><Login /></StorefrontLayout></GuestOnlyRoute>} />
                  <Route path="/auth/register" element={<GuestOnlyRoute><StorefrontLayout><Register /></StorefrontLayout></GuestOnlyRoute>} />
                  <Route path="/auth/forgot-password" element={<StorefrontLayout><ForgotPassword /></StorefrontLayout>} />
                  <Route path="/auth/reset-password/:token" element={<StorefrontLayout><ResetPassword /></StorefrontLayout>} />

                  {/* User Portal */}
                  <Route path="/profile" element={<ProtectedRoute><StorefrontLayout><UserLayout /></StorefrontLayout></ProtectedRoute>}>
                    <Route index element={<Profile />} />
                    <Route path="orders" element={<Orders />} />
                    <Route path="addresses" element={<Addresses />} />
                  </Route>

                  {/* Admin Portal */}
                  <Route path="/admin" element={<ProtectedRoute requireAdmin={true}><AdminLayout /></ProtectedRoute>}>
                    <Route index element={<AdminDashboard />} />
                    <Route path="users" element={<AdminCustomers />} />
                    <Route path="products" element={<AdminProducts />} />
                    <Route path="products/add" element={<AdminAddProduct />} />
                    <Route path="products/:id/edit" element={<AdminEditProduct />} />
                    <Route path="products/:id/variants" element={<AdminProductVariants />} />
                    <Route path="attributes" element={<AdminAttributes />} />
                    <Route path="orders" element={<AdminOrders />} />
                    <Route path="orders/:id" element={<AdminOrderDetails />} />
                    <Route path="coupons" element={<AdminCoupons />} />
                    <Route path="sales" element={<AdminSales />} />
                    <Route path="reviews" element={<AdminReviews />} />
                  </Route>

                  {/* Catch-all 404 Route */}
                  <Route
                    path="*"
                    element={
                      <StorefrontLayout>
                        <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>
                          <h1 style={{ fontSize: '3rem', marginBottom: '16px' }}>404</h1>
                          <p style={{ color: 'var(--color-gray-500)', marginBottom: '32px' }}>Page not found.</p>
                          <Link to="/" className="btn btn-primary">
                            Return Home
                          </Link>
                        </div>
                      </StorefrontLayout>
                    }
                  />
                </Routes>
              </Suspense>
            </Router>
          </CartProvider>
        </AddressProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
