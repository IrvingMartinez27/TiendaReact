import {
  Calculator,
  History,
  LayoutDashboard,
  Package,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  Wallet,
} from 'lucide-react';

export const ROLES = {
  ADMIN: 'admin',
  CAJERO: 'cajero',
};

export const ROLE_LABELS = {
  admin: 'Administrador',
  cajero: 'Cajero',
};

export const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'cajero'] },
  { to: '/pos', label: 'Punto de Venta', icon: ShoppingCart, roles: ['admin', 'cajero'] },
  { to: '/historial', label: 'Historial', icon: History, roles: ['admin', 'cajero'] },
  { to: '/deudores', label: 'Deudores', icon: Wallet, roles: ['admin', 'cajero'] },
  { to: '/inventario', label: 'Inventario', icon: Package, roles: ['admin'] },
  { to: '/categorias', label: 'Categorías', icon: Tags, roles: ['admin'] },
  { to: '/proveedores', label: 'Proveedores', icon: Truck, roles: ['admin'] },
  { to: '/corte', label: 'Corte de turno', icon: Calculator, roles: ['admin'] },
  { to: '/usuarios', label: 'Usuarios', icon: Users, roles: ['admin'] },
];

export const getNavItemsForRole = (role) =>
  NAV_ITEMS.filter((item) => !role || item.roles.includes(role));
