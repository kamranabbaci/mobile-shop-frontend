import { CommonModule, DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-customer',
  standalone: true,
  imports: [FormsModule, DatePipe, CommonModule],
  templateUrl: './customer.html',
  styleUrl: './customer.css',
})
export class Customer implements OnInit {
  purchaseHistoryList: any[] = [];
  selectedCustomerName: string = '';
  isHistoryLoading: boolean = false;

  httpClient = inject(HttpClient);
  cdr = inject(ChangeDetectorRef);

  apiUrl = 'http://localhost:5138/api/Customer';

  customerList: any[] = [];

  isEditMode = false;
  isSubmitLoading = false;
  deletingCustomerID: number | null = null;

  alertMessage = '';
  alertType = '';

  searchText = '';
  selectedCity = '';
  selectedStatus = '';

  statusOptions = ['Active', 'Inactive'];

  customerData = {
    customerID: 0,
    customerName: '',
    phoneNumber: '',
    email: '',
    address: '',
    city: '',
    status: 'Active',
  };

  async ngOnInit(): Promise<void> {
    await this.loadCustomers();
  }

  async loadCustomers(): Promise<void> {
    try {
      const data = await firstValueFrom(this.httpClient.get<any[]>(this.apiUrl));

      this.customerList = data;
      this.cdr.detectChanges();
    } catch (error) {
      console.log(error);
      this.showAlert('Failed to load customers.', 'danger');
    }
  }

  async onSubmit(form: NgForm): Promise<void> {
    try {
      this.isSubmitLoading = true;

      if (this.isEditMode) {
        await firstValueFrom(this.httpClient.put(this.apiUrl, this.customerData));

        this.showAlert('Customer updated successfully!', 'success');
      } else {
        await firstValueFrom(this.httpClient.post(this.apiUrl, this.customerData));

        this.showAlert('Customer saved successfully!', 'success');
      }

      await this.loadCustomers();

      this.resetForm();

      form.resetForm({
        customerID: 0,
        customerName: '',
        phoneNumber: '',
        email: '',
        address: '',
        city: '',
        status: 'Active',
      });

      this.cdr.detectChanges();
    } catch (error) {
      console.log(error);
      this.showAlert('Something went wrong. Please try again.', 'danger');
    } finally {
      this.isSubmitLoading = false;
    }
  }

  editCustomer(item: any): void {
    this.isEditMode = true;

    this.customerData = {
      customerID: item.customerID,
      customerName: item.customerName,
      phoneNumber: item.phoneNumber,
      email: item.email,
      address: item.address,
      city: item.city,
      status: item.status,
    };

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async deleteCustomer(customerID: number): Promise<void> {
    const confirmDelete = confirm('Are you sure you want to delete this customer?');

    if (!confirmDelete) {
      return;
    }

    try {
      this.deletingCustomerID = customerID;

      await firstValueFrom(this.httpClient.delete(`${this.apiUrl}/${customerID}`));

      await this.loadCustomers();

      this.showAlert('Customer deleted successfully!', 'success');
    } catch (error) {
      console.log(error);
      this.showAlert('Delete failed. Please try again.', 'danger');
    } finally {
      this.deletingCustomerID = null;
    }
  }

  resetForm(): void {
    this.customerData = {
      customerID: 0,
      customerName: '',
      phoneNumber: '',
      email: '',
      address: '',
      city: '',
      status: 'Active',
    };

    this.isEditMode = false;
  }

  cancelEdit(form: NgForm): void {
    this.resetForm();

    form.resetForm({
      customerID: 0,
      customerName: '',
      phoneNumber: '',
      email: '',
      address: '',
      city: '',
      status: 'Active',
    });
  }

  showAlert(message: string, type: string): void {
    this.alertMessage = message;
    this.alertType = type;

    setTimeout(() => {
      this.alertMessage = '';
      this.alertType = '';
    }, 3000);
  }

  get filteredCustomers(): any[] {
    return this.customerList.filter((item) => {
      const search = this.searchText.toLowerCase();

      const matchesSearch =
        item.customerName?.toLowerCase().includes(search) ||
        item.phoneNumber?.toLowerCase().includes(search) ||
        item.email?.toLowerCase().includes(search) ||
        item.city?.toLowerCase().includes(search);

      const matchesCity = this.selectedCity === '' || item.city === this.selectedCity;

      const matchesStatus = this.selectedStatus === '' || item.status === this.selectedStatus;

      return matchesSearch && matchesCity && matchesStatus;
    });
  }

  async viewPurchaseHistory(customer: any): Promise<void> {
    this.purchaseHistoryList = [];
    this.selectedCustomerName = customer.customerName;
    this.isHistoryLoading = true;

    try {
      const data = await firstValueFrom(
        this.httpClient.get<any[]>(
          `http://localhost:5138/api/Sales/CustomerHistory/${customer.customerID}`,
        ),
      );

      this.purchaseHistoryList = data.map((x) => ({
        saleID: x.saleID ?? x.SaleID,
        customerID: x.customerID ?? x.CustomerID,
        customerName: x.customerName ?? x.CustomerName,
        productID: x.productID ?? x.ProductID,
        productName: x.productName ?? x.ProductName,
        quantity: x.quantity ?? x.Quantity,
        unitPrice: x.unitPrice ?? x.UnitPrice,
        discount: x.discount ?? x.Discount,
        totalAmount: x.totalAmount ?? x.TotalAmount,
        saleDate: x.saleDate ?? x.SaleDate,
      }));

      console.log('Purchase history:', this.purchaseHistoryList);
    } catch (error) {
      console.log('History error:', error);
      this.showAlert('Failed to load purchase history.', 'danger');
    } finally {
      this.isHistoryLoading = false;
      this.cdr.detectChanges();
    }
  }

  get customerTotalPurchase(): number {
    return this.purchaseHistoryList.reduce((sum, item) => sum + Number(item.totalAmount || 0), 0);
  }

  get customerTotalItems(): number {
    return this.purchaseHistoryList.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  }

  get totalCustomers(): number {
    return this.customerList.length;
  }

  get activeCustomers(): number {
    return this.customerList.filter((x) => x.status === 'Active').length;
  }

  get inactiveCustomers(): number {
    return this.customerList.filter((x) => x.status === 'Inactive').length;
  }

  get uniqueCities(): string[] {
    return [...new Set(this.customerList.map((x) => x.city).filter((x) => x))];
  }
}
