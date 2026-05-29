import {
  Component,
  OnInit,
  AfterViewInit,
  ViewChild,
  ElementRef,
  inject,
  ChangeDetectorRef,
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Chart } from 'chart.js/auto';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-sales-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sales-dashboard.html',
  styleUrl: './sales-dashboard.css',
})
export class SalesDashboard implements OnInit, AfterViewInit {
  httpClient = inject(HttpClient);
  cdr = inject(ChangeDetectorRef);

  @ViewChild('dailySalesCanvas') dailySalesCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('monthlySalesCanvas') monthlySalesCanvas!: ElementRef<HTMLCanvasElement>;
  @ViewChild('topProductCanvas') topProductCanvas!: ElementRef<HTMLCanvasElement>;

  salesApiUrl = 'http://localhost:5138/api/Sales';

  salesList: any[] = [];

  dailySales: any[] = [];
  monthlySales: any[] = [];
  topProducts: any[] = [];
  topCustomers: any[] = [];

  totalSales = 0;
  totalRevenue = 0;
  totalItemsSold = 0;
  todayRevenue = 0;
  monthlyRevenue = 0;

  dailyChart: any;
  monthlyChart: any;
  topProductChart: any;

  isViewReady = false;

  async ngOnInit(): Promise<void> {
    await this.loadSalesDashboard();
  }

  ngAfterViewInit(): void {
    this.isViewReady = true;

    setTimeout(() => {
      this.createCharts();
    }, 300);
  }

  async loadSalesDashboard(): Promise<void> {
    try {
      const data = await firstValueFrom(this.httpClient.get<any[]>(this.salesApiUrl));

      this.salesList = data.map((x) => ({
        saleID: x.saleID ?? x.SaleID,
        customerID: x.customerID ?? x.CustomerID,
        customerName: x.customerName ?? x.CustomerName,
        productID: x.productID ?? x.ProductID,
        productName: x.productName ?? x.ProductName,
        quantity: Number(x.quantity ?? x.Quantity ?? 0),
        unitPrice: Number(x.unitPrice ?? x.UnitPrice ?? 0),
        discount: Number(x.discount ?? x.Discount ?? 0),
        totalAmount: Number(x.totalAmount ?? x.TotalAmount ?? 0),
        saleDate: x.saleDate ?? x.SaleDate,
      }));

      this.calculateStats();
      this.prepareDailySales();
      this.prepareMonthlySales();
      this.prepareTopProducts();
      this.prepareTopCustomers();

      this.cdr.detectChanges();

      if (this.isViewReady) {
        setTimeout(() => {
          this.createCharts();
        }, 300);
      }
    } catch (error) {
      console.log('Sales dashboard error:', error);
    }
  }

  calculateStats(): void {
    const today = new Date().toDateString();
    const currentMonth = new Date().getMonth();
    const currentYear = new Date().getFullYear();

    this.totalSales = this.salesList.length;

    this.totalRevenue = this.salesList.reduce((sum, x) => sum + Number(x.totalAmount || 0), 0);

    this.totalItemsSold = this.salesList.reduce((sum, x) => sum + Number(x.quantity || 0), 0);

    this.todayRevenue = this.salesList
      .filter((x) => new Date(x.saleDate).toDateString() === today)
      .reduce((sum, x) => sum + Number(x.totalAmount || 0), 0);

    this.monthlyRevenue = this.salesList
      .filter((x) => {
        const d = new Date(x.saleDate);
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      })
      .reduce((sum, x) => sum + Number(x.totalAmount || 0), 0);
  }

  prepareDailySales(): void {
    const result: any = {};

    this.salesList.forEach((sale) => {
      const date = new Date(sale.saleDate).toLocaleDateString();

      if (!result[date]) {
        result[date] = 0;
      }

      result[date] += Number(sale.totalAmount || 0);
    });

    this.dailySales = Object.keys(result).map((date) => ({
      date,
      revenue: result[date],
    }));
  }

  prepareMonthlySales(): void {
    const result: any = {};

    this.salesList.forEach((sale) => {
      const date = new Date(sale.saleDate);

      const month = date.toLocaleString('default', {
        month: 'short',
        year: 'numeric',
      });

      if (!result[month]) {
        result[month] = 0;
      }

      result[month] += Number(sale.totalAmount || 0);
    });

    this.monthlySales = Object.keys(result).map((month) => ({
      month,
      revenue: result[month],
    }));
  }

  prepareTopProducts(): void {
    const result: any = {};

    this.salesList.forEach((sale) => {
      if (!result[sale.productName]) {
        result[sale.productName] = 0;
      }

      result[sale.productName] += Number(sale.quantity || 0);
    });

    this.topProducts = Object.keys(result)
      .map((productName) => ({
        productName,
        quantity: result[productName],
      }))
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);
  }

  prepareTopCustomers(): void {
    const result: any = {};

    this.salesList.forEach((sale) => {
      if (!result[sale.customerName]) {
        result[sale.customerName] = 0;
      }

      result[sale.customerName] += Number(sale.totalAmount || 0);
    });

    this.topCustomers = Object.keys(result)
      .map((customerName) => ({
        customerName,
        amount: result[customerName],
      }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5);
  }

  createCharts(): void {
    if (!this.dailySalesCanvas || !this.monthlySalesCanvas || !this.topProductCanvas) {
      return;
    }

    this.createDailyChart();
    this.createMonthlyChart();
    this.createTopProductChart();
  }

  createDailyChart(): void {
    if (this.dailyChart) {
      this.dailyChart.destroy();
    }

    this.dailyChart = new Chart(this.dailySalesCanvas.nativeElement, {
      type: 'line',
      data: {
        labels: this.dailySales.map((x) => x.date),
        datasets: [
          {
            label: 'Daily Revenue',
            data: this.dailySales.map((x) => x.revenue),
            tension: 0.4,
            borderWidth: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
      },
    });
  }

  createMonthlyChart(): void {
    if (this.monthlyChart) {
      this.monthlyChart.destroy();
    }

    this.monthlyChart = new Chart(this.monthlySalesCanvas.nativeElement, {
      type: 'bar',
      data: {
        labels: this.monthlySales.map((x) => x.month),
        datasets: [
          {
            label: 'Monthly Revenue',
            data: this.monthlySales.map((x) => x.revenue),
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
      },
    });
  }

  createTopProductChart(): void {
    if (this.topProductChart) {
      this.topProductChart.destroy();
    }

    this.topProductChart = new Chart(this.topProductCanvas.nativeElement, {
      type: 'doughnut',
      data: {
        labels: this.topProducts.map((x) => x.productName),
        datasets: [
          {
            label: 'Top Selling Products',
            data: this.topProducts.map((x) => x.quantity),
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
      },
    });
  }
}
