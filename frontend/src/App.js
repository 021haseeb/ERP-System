import React from 'react';
import { Routes, Route, Navigate, Link as RouterLink } from 'react-router-dom';
import {
  AppBar,
  Box,
  Button,
  CircularProgress,
  Container,
  Divider,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Toolbar,
  Typography,
} from '@mui/material';

import { useAuth } from './contexts/AuthContext';

const drawerWidth = 260;

const roleLabel = {
  admin: 'Admin',
  manager: 'Manager',
  cashier: 'Cashier',
  kitchen_staff: 'Kitchen Staff',
  delivery_rider: 'Delivery Rider',
  accountant: 'Accountant',
};

function ProtectedRoute({ children, roles }) {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (roles && roles.length > 0 && !roles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function PlaceholderPage({ title, description }) {
  return (
    <Container maxWidth="lg" sx={{ py: 3 }}>
      <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>
        {title}
      </Typography>
      <Typography color="text.secondary">
        {description || 'This screen is wired into routing. Next step is to connect it to the backend module APIs.'}
      </Typography>
    </Container>
  );
}

function LoginPage() {
  const { login, isAuthenticated, loading } = useAuth();
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');

  if (!loading && isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <Container maxWidth="sm" sx={{ py: 8 }}>
      <Typography variant="h4" sx={{ fontWeight: 800, mb: 1 }}>
        ERP Login
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Sign in to access POS, inventory, kitchen display, finance, and admin tools.
      </Typography>

      <Box
        component="form"
        onSubmit={async (e) => {
          e.preventDefault();
          await login({ email, password });
        }}
        sx={{ display: 'grid', gap: 2 }}
      >
        <Box>
          <Typography variant="body2" sx={{ mb: 0.5, fontWeight: 600 }}>
            Email
          </Typography>
          <Box
            component="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@erp.local"
            style={{ width: '100%', padding: 12, borderRadius: 8, border: '1px solid #ddd' }}
          />
        </Box>

        <Box>
          <Typography variant="body2" sx={{ mb: 0.5, fontWeight: 600 }}>
            Password
          </Typography>
          <Box
            component="input"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            placeholder="••••••••"
            style={{ width: '100%', padding: 12, borderRadius: 8, border: '1px solid #ddd' }}
          />
        </Box>

        <Button type="submit" variant="contained" size="large">
          Sign in
        </Button>

        <Typography variant="caption" color="text.secondary">
          If you don’t have users seeded yet, we’ll add a sample admin account in the next step.
        </Typography>
      </Box>
    </Container>
  );
}

function DashboardLayout() {
  const { user, logout } = useAuth();

  const nav = [
    { to: '/', label: 'Dashboard', roles: [] },
    { to: '/pos', label: 'POS', roles: ['admin', 'manager', 'cashier'] },
    { to: '/kds', label: 'Kitchen Display', roles: ['admin', 'manager', 'kitchen_staff'] },
    { to: '/inventory', label: 'Inventory', roles: ['admin', 'manager'] },
    { to: '/customers', label: 'Customers', roles: ['admin', 'manager', 'cashier'] },
    { to: '/suppliers', label: 'Suppliers', roles: ['admin', 'manager'] },
    { to: '/employees', label: 'Employees', roles: ['admin', 'manager'] },
    { to: '/finance', label: 'Finance', roles: ['admin', 'manager', 'accountant'] },
    { to: '/reports', label: 'Reports', roles: ['admin', 'manager', 'accountant'] },
    { to: '/users', label: 'Users & Roles', roles: ['admin'] },
  ];

  const allowedNav = nav.filter((item) => {
    if (!item.roles || item.roles.length === 0) return true;
    if (!user) return false;
    return item.roles.includes(user.role);
  });

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar position="fixed" sx={{ zIndex: (theme) => theme.zIndex.drawer + 1 }}>
        <Toolbar sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 800, lineHeight: 1.1 }}>
              Fast Food ERP
            </Typography>
            <Typography variant="caption" sx={{ opacity: 0.85 }}>
              {user?.name || 'User'} • {roleLabel[user?.role] || user?.role}
            </Typography>
          </Box>
          <Button color="inherit" onClick={logout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Drawer
        variant="permanent"
        sx={{
          width: drawerWidth,
          flexShrink: 0,
          [`& .MuiDrawer-paper`]: { width: drawerWidth, boxSizing: 'border-box' },
        }}
      >
        <Toolbar />
        <Box sx={{ overflow: 'auto' }}>
          <List>
            {allowedNav.map((item) => (
              <ListItem key={item.to} disablePadding>
                <ListItemButton component={RouterLink} to={item.to}>
                  <ListItemText primary={item.label} />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
          <Divider />
          <Box sx={{ p: 2 }}>
            <Typography variant="caption" color="text.secondary">
              Single-branch mode — one restaurant location.
            </Typography>
          </Box>
        </Box>
      </Drawer>

      <Box component="main" sx={{ flexGrow: 1, p: 0 }}>
        <Toolbar />
        <Routes>
          <Route
            path="/"
            element={<PlaceholderPage title="Dashboard" description="KPIs, charts, and alerts will live here (sales, orders, inventory low-stock)." />}
          />
          <Route path="/pos" element={<PlaceholderPage title="POS" description="Create orders (dine-in / takeaway / delivery), payments, receipts." />} />
          <Route path="/kds" element={<PlaceholderPage title="Kitchen Display" description="Real-time kitchen view for preparing/ready orders." />} />
          <Route path="/inventory" element={<PlaceholderPage title="Inventory" description="Stock in/out, minimum stock alerts, expiry tracking." />} />
          <Route path="/customers" element={<PlaceholderPage title="Customers" description="CRM, loyalty points, order history, feedback." />} />
          <Route path="/suppliers" element={<PlaceholderPage title="Suppliers" description="Suppliers, purchase orders, supplier invoices, payment status." />} />
          <Route path="/employees" element={<PlaceholderPage title="Employees" description="Profiles, shifts, attendance, payroll." />} />
          <Route path="/finance" element={<PlaceholderPage title="Finance" description="Expenses, profit & loss, cashflow, taxes." />} />
          <Route path="/reports" element={<PlaceholderPage title="Reports" description="Daily/weekly/monthly reports and exports (PDF/Excel)." />} />
          <Route path="/users" element={<PlaceholderPage title="Users & Roles" description="Admin: manage users, roles, and activity logs." />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Box>
    </Box>
  );
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
