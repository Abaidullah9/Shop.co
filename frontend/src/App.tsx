import { BrowserRouter as Router, Routes, Route, Navigate, Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { AddressProvider } from './context/AddressContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import { Toaster } from 'react-hot-toast';

// Storefront
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductDetails from './pages/ProductDetails';
import Cart from './pages/Cart';

// Auth
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// User Portal
import UserLayout from './pages/user/UserLayout';
import Profile from './pages/user/Profile';
import Orders from './pages/user/Orders';
import Addresses from './pages/user/Addresses';

// Checkout
import Checkout from './pages/checkout/Checkout';
import Success from './pages/checkout/Success';
import Cancel from './pages/checkout/Cancel';

// Admin
import AdminLayout from './pages/admin/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminProducts from './pages/admin/AdminProducts';
import AdminAddProduct from './pages/admin/AdminAddProduct';
import AdminEditProduct from './pages/admin/AdminEditProduct';
import AdminAttributes from './pages/admin/AdminAttributes';
import AdminOrders from './pages/admin/AdminOrders';
import AdminOrderDetails from './pages/admin/AdminOrderDetails';
import AdminCoupons from './pages/admin/AdminCoupons';
import AdminCustomers from './pages/admin/AdminCustomers';
import AdminProductVariants from './pages/admin/AdminProductVariants';
import AdminSales from './pages/admin/AdminSales';
import AdminReviews from './pages/admin/AdminReviews';

// Wrapper for the storefront layout
const StorefrontLayout = ({ children }: { children: React.ReactNode }) => (
  <>
    <Navbar />
    <main style={{ minHeight: '80vh' }}>
      {children}
    </main>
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
              <Helmet>
                <title>Storefront | E-Commerce Platform</title>
                <meta name="description" content="Discover premium products at the best prices on our e-commerce platform." />
              </Helmet>
              <Toaster position="top-right" />
              <Routes>
                {/* Storefront Routes */}
                <Route path="/" element={<StorefrontLayout><Home /></StorefrontLayout>} />
                <Route path="/shop" element={<StorefrontLayout><Shop /></StorefrontLayout>} />
                <Route path="/shop/:id" element={<StorefrontLayout><ProductDetails /></StorefrontLayout>} />
                <Route path="/cart" element={<StorefrontLayout><Cart /></StorefrontLayout>} />
            {/* Checkout Routes */}
            <Route path="/checkout" element={<StorefrontLayout><Checkout /></StorefrontLayout>} />
            <Route path="/checkout/success" element={<StorefrontLayout><Success /></StorefrontLayout>} />
            <Route path="/checkout/cancel" element={<StorefrontLayout><Cancel /></StorefrontLayout>} />
            
            {/* Auth Routes */}
            <Route path="/auth" element={<Navigate to="/auth/login" replace />} />
            <Route path="/auth/login" element={<StorefrontLayout><Login /></StorefrontLayout>} />
            <Route path="/auth/register" element={<StorefrontLayout><Register /></StorefrontLayout>} />
            <Route path="/auth/forgot-password" element={<StorefrontLayout><ForgotPassword /></StorefrontLayout>} />
            <Route path="/auth/reset-password/:token" element={<StorefrontLayout><ResetPassword /></StorefrontLayout>} />
            
            {/* User Routes */}
            <Route path="/profile" element={<ProtectedRoute><StorefrontLayout><UserLayout /></StorefrontLayout></ProtectedRoute>}>
              <Route index element={<Profile />} />
              <Route path="orders" element={<Orders />} />
              <Route path="addresses" element={<Addresses />} />
            </Route>

            {/* Admin Routes */}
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
            <Route path="*" element={
              <StorefrontLayout>
                <div className="container" style={{ padding: '100px 0', textAlign: 'center' }}>
                  <h1 style={{ fontSize: '3rem', marginBottom: '16px' }}>404</h1>
                  <p style={{ color: 'var(--color-gray-500)', marginBottom: '32px' }}>Page not found.</p>
                  <Link to="/" className="btn btn-primary">Return Home</Link>
                </div>
              </StorefrontLayout>
            } />
          </Routes>
            </Router>
          </CartProvider>
        </AddressProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
