import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { NgForm } from '@angular/forms';

@Component({
  selector: 'app-inventory',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './inventory.html',
  styleUrl: './inventory.css',
})
export class Inventory implements OnInit {
  isSubmitLoading: boolean = false;
  deletingProductID: number | null = null;
  alertMessage: string = '';
  alertType: string = '';
  isEditMode: boolean = false;

  httpClient = inject(HttpClient);
  cdr = inject(ChangeDetectorRef);

  inventoryList: any[] = [];

  inventoryData = {
    productID: 0,
    productName: '',
    stockAvailable: 0,
    reorderStock: 0,
  };

  async ngOnInit(): Promise<void> {
    await this.loadInventory();
  }

  showAlert(message: string, type: string): void {
    this.alertMessage = message;
    this.alertType = type;

    setTimeout(() => {
      this.alertMessage = '';
      this.alertType = '';
    }, 3000);
  }

  editInventory(item: any): void {
    this.isEditMode = true;

    this.inventoryData = {
      productID: item.productID,
      productName: item.productName,
      stockAvailable: item.stockAvailable,
      reorderStock: item.reorderStock,
    };
  }

  async loadInventory(): Promise<void> {
    try {
      const data = await firstValueFrom(
        this.httpClient.get<any[]>('http://localhost:5138/api/Inventory'),
      );

      this.inventoryList = data;
      console.log('Inventory loaded:', this.inventoryList);

      this.cdr.detectChanges();
    } catch (error) {
      console.log('Load inventory error:', error);
    }
  }

  resetForm(): void {
    this.inventoryData = {
      productID: 0,
      productName: '',
      stockAvailable: 0,
      reorderStock: 0,
    };

    this.isEditMode = false;
  }

  async onSubmit(form: NgForm): Promise<void> {
    try {
      this.isSubmitLoading = true;

      if (this.isEditMode) {
        await firstValueFrom(
          this.httpClient.put('http://localhost:5138/api/Inventory', this.inventoryData),
        );
        this.showAlert('Inventory updated successfully!', 'success');
      } else {
        await firstValueFrom(
          this.httpClient.post('http://localhost:5138/api/Inventory', this.inventoryData),
        );
        this.showAlert('Inventory saved successfully!', 'success');
      }

      await this.loadInventory();
      this.resetForm();

      form.resetForm({
        productID: 0,
        productName: '',
        stockAvailable: 0,
        reorderStock: 0,
      });
    } catch (error) {
      this.showAlert('Something went wrong. Please try again.', 'danger');
    } finally {
      this.isSubmitLoading = false;
    }
  }

  async deleteInventory(productID: number): Promise<void> {
    try {
      const confirmDelete = confirm('Are you sure you want to delete this item?');

      if (!confirmDelete) {
        return;
      }

      this.deletingProductID = productID;

      await firstValueFrom(
        this.httpClient.delete(`http://localhost:5138/api/Inventory/${productID}`),
      );

      await this.loadInventory();

      this.showAlert('Inventory deleted successfully!', 'success');
    } catch (error) {
      this.showAlert('Delete failed. Please try again.', 'danger');
    } finally {
      this.deletingProductID = null;
    }
  }
}
