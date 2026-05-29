import { Routes } from '@angular/router';
import { Home } from './home/home';
import { Inventory } from './pages/inventory/inventory';
import { Bill } from './pages/bill/bill';
import { Customer } from './pages/customer/customer';
import { Product } from './pages/product/product';
import { Sales } from './pages/sales/sales';
import { SalesDashboard } from './pages/sales-dashboard/sales-dashboard';

export const routes: Routes = [
    {path: '', component: Home },
    {path: 'home', component: Home },
    {path: 'inventory', component: Inventory },
    {path: 'bill', component: Bill },
    {path: 'customer', component: Customer },
    {path: 'products', component: Product},
    {path: 'sales', component: Sales},
    {path: 'sales-dashboard', component: SalesDashboard},
];
