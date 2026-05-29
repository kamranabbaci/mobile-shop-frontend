import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive],
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header implements OnInit {
  httpClient = inject(HttpClient);

  totalProducts = 0;
  totalCustomers = 0;
  todaySales = 0;

  async ngOnInit(): Promise<void> {
    await this.loadHeaderSummary();

    setInterval(() => {
      this.loadHeaderSummary();
    }, 30000);
  }

  async loadHeaderSummary(): Promise<void> {
    try {
      const products: any[] = await firstValueFrom(
        this.httpClient.get<any[]>('http://localhost:5138/api/Product'),
      );

      const customers: any[] = await firstValueFrom(
        this.httpClient.get<any[]>('http://localhost:5138/api/Customer'),
      );

      const sales: any[] = await firstValueFrom(
        this.httpClient.get<any[]>('http://localhost:5138/api/Sales'),
      );

      this.totalProducts = products.length;
      this.totalCustomers = customers.length;

      const today = new Date().toDateString();

      this.todaySales = sales
        .filter((x) => new Date(x.saleDate ?? x.SaleDate).toDateString() === today)
        .reduce((sum, x) => sum + Number(x.totalAmount ?? x.TotalAmount ?? 0), 0);
    } catch (error) {
      console.log('Header summary error:', error);
    }
  }
}
