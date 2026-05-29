import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-sales',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './sales.html',
  styleUrl: './sales.css',
})
export class Sales implements OnInit {
  selectedInvoice: any = null;
  httpClient = inject(HttpClient);
  cdr = inject(ChangeDetectorRef);

  salesApiUrl = 'http://localhost:5138/api/Sales';
  customerApiUrl = 'http://localhost:5138/api/Customer';
  productApiUrl = 'http://localhost:5138/api/Product';

  salesList: any[] = [];
  customerList: any[] = [];
  productList: any[] = [];

  isSubmitLoading = false;

  alertMessage = '';
  alertType = '';

  searchText = '';

  saleData = {
    customerID: 0,
    productID: 0,
    quantity: 1,
    unitPrice: 0,
    discount: 0,
    totalAmount: 0,
  };

  async ngOnInit(): Promise<void> {
    await this.loadInitialData();
  }

  generateInvoice(item: any): void {
    const invoiceHtml = `
    <html>
      <head>
        <title>Invoice INV-${item.saleID}</title>
        <style>
          body {
            font-family: Arial, sans-serif;
            padding: 40px;
            color: #000;
          }

          .text-center {
            text-align: center;
          }

          .text-end {
            text-align: right;
          }

          h1, h2, h3 {
            margin: 5px 0;
          }

          hr {
            border: 1px solid #ccc;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 25px;
          }

          th, td {
            border: 1px solid #ccc;
            padding: 12px;
            text-align: left;
          }

          th {
            background: #f2f2f2;
          }

          .total {
            margin-top: 30px;
            text-align: right;
            font-size: 24px;
            font-weight: bold;
          }

          .footer {
            margin-top: 60px;
          }

          @media print {
            body {
              margin: 0;
            }
          }
        </style>
      </head>

      <body>
        <div class="text-center">
          <h1>Mobile Shop Management System</h1>
          <h2>Sale Invoice</h2>
        </div>

        <hr>

        <p><strong>Invoice No:</strong> INV-${item.saleID}</p>
        <p><strong>Date:</strong> ${new Date(item.saleDate).toLocaleString()}</p>

        <h3>Customer Details</h3>
        <p><strong>Name:</strong> ${item.customerName}</p>
        <p><strong>Customer ID:</strong> ${item.customerID}</p>

        <table>
          <thead>
            <tr>
              <th>Product</th>
              <th>Quantity</th>
              <th>Unit Price</th>
              <th>Discount</th>
              <th>Total</th>
            </tr>
          </thead>

          <tbody>
            <tr>
              <td>${item.productName}</td>
              <td>${item.quantity}</td>
              <td>Rs. ${item.unitPrice}</td>
              <td>Rs. ${item.discount}</td>
              <td>Rs. ${item.totalAmount}</td>
            </tr>
          </tbody>
        </table>

        <div class="total">
          Grand Total: Rs. ${item.totalAmount}
        </div>

        <div class="footer">
          <p><strong>Thank you for your purchase!</strong></p>
          <p>This is a computer-generated invoice.</p>
        </div>

        <script>
          window.onload = function() {
            window.print();
            window.onafterprint = function() {
              window.close();
            };
          };
        </script>
      </body>
    </html>
  `;

    const printWindow = window.open('', '_blank', 'width=900,height=700');

    if (printWindow) {
      printWindow.document.open();
      printWindow.document.write(invoiceHtml);
      printWindow.document.close();
    }
  }

  printLatestSale(): void {
    if (this.salesList.length > 0) {
      this.generateInvoice(this.salesList[0]);
    }
  }

  async loadInitialData(): Promise<void> {
    try {
      const sales = await firstValueFrom(this.httpClient.get<any[]>(this.salesApiUrl));

      const customers = await firstValueFrom(this.httpClient.get<any[]>(this.customerApiUrl));

      const products = await firstValueFrom(this.httpClient.get<any[]>(this.productApiUrl));

      this.salesList = sales;
      this.customerList = customers;
      this.productList = products;

      this.cdr.detectChanges();
    } catch (error) {
      console.log(error);
      this.showAlert('Failed to load sales data.', 'danger');
    }
  }

  onProductChange(): void {
    const selectedProduct = this.productList.find((x) => x.productID == this.saleData.productID);

    if (selectedProduct) {
      this.saleData.unitPrice = selectedProduct.sellingPrice;
      this.calculateTotal();
    }
  }

  calculateTotal(): void {
    const quantity = Number(this.saleData.quantity) || 0;
    const unitPrice = Number(this.saleData.unitPrice) || 0;
    const discount = Number(this.saleData.discount) || 0;

    this.saleData.totalAmount = quantity * unitPrice - discount;
  }

  get selectedProductStock(): number {
    const selectedProduct = this.productList.find((x) => x.productID == this.saleData.productID);

    return selectedProduct ? selectedProduct.quantity : 0;
  }

  async onSubmit(form: NgForm): Promise<void> {
    try {
      this.isSubmitLoading = true;

      if (this.saleData.quantity <= 0) {
        this.showAlert('Quantity must be greater than zero.', 'warning');
        return;
      }

      if (this.saleData.quantity > this.selectedProductStock) {
        this.showAlert('Not enough stock available.', 'danger');
        return;
      }

      await firstValueFrom(this.httpClient.post(this.salesApiUrl, this.saleData));

      this.showAlert('Sale saved successfully and inventory updated!', 'success');

      await this.loadInitialData();

      this.showAlert('Sale saved successfully. You can now print invoice.', 'success');

      this.printLatestSale();

      this.resetForm();

      form.resetForm({
        customerID: 0,
        productID: 0,
        quantity: 1,
        unitPrice: 0,
        discount: 0,
        totalAmount: 0,
      });

      this.cdr.detectChanges();
    } catch (error: any) {
      console.log(error);
      this.showAlert(error?.error?.message || 'Sale failed. Please try again.', 'danger');
    } finally {
      this.isSubmitLoading = false;
    }
  }

  resetForm(): void {
    this.saleData = {
      customerID: 0,
      productID: 0,
      quantity: 1,
      unitPrice: 0,
      discount: 0,
      totalAmount: 0,
    };
  }

  showAlert(message: string, type: string): void {
    this.alertMessage = message;
    this.alertType = type;

    setTimeout(() => {
      this.alertMessage = '';
      this.alertType = '';
    }, 3000);
  }

  get filteredSales(): any[] {
    return this.salesList.filter((item) => {
      const search = this.searchText.toLowerCase();

      return (
        item.customerName?.toLowerCase().includes(search) ||
        item.productName?.toLowerCase().includes(search) ||
        item.saleID?.toString().includes(search)
      );
    });
  }

  get totalSales(): number {
    return this.salesList.length;
  }

  get totalRevenue(): number {
    return this.salesList.reduce((sum, item) => sum + Number(item.totalAmount), 0);
  }

  get totalItemsSold(): number {
    return this.salesList.reduce((sum, item) => sum + Number(item.quantity), 0);
  }
}
