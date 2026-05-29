import { HttpClient } from '@angular/common/http';
import { Component, inject, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-product',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './product.html',
  styleUrl: './product.css',
})
export class Product implements OnInit {

  httpClient = inject(HttpClient);
  cdr = inject(ChangeDetectorRef);

  apiUrl = 'http://localhost:5138/api/Product';

  productList: any[] = [];

  isEditMode = false;
  isSubmitLoading = false;
  deletingProductID: number | null = null;

  alertMessage = '';
  alertType = '';

  searchText = '';
  selectedBrand = '';
  selectedCategory = '';

  productData = {
    productID: 0,
    productName: '',
    brand: '',
    category: '',
    modelNumber: '',
    purchasePrice: 0,
    sellingPrice: 0,
    quantity: 0,
    ram: '',
    storage: '',
    color: '',
    warranty: '',
    description: '',
    status: 'Active'
  };

  brands = ['Samsung', 'Apple', 'Oppo', 'Vivo', 'Xiaomi', 'Infinix', 'Tecno', 'Realme', 'OnePlus'];
  categories = ['Smartphone', 'Tablet', 'Accessory', 'Charger', 'Headphone', 'Smart Watch'];
  ramOptions = ['2GB', '3GB', '4GB', '6GB', '8GB', '12GB', '16GB'];
  storageOptions = ['32GB', '64GB', '128GB', '256GB', '512GB', '1TB'];
  colorOptions = ['Black', 'White', 'Blue', 'Green', 'Gold', 'Silver', 'Purple', 'Red'];
  warrantyOptions = ['No Warranty', '3 Months', '6 Months', '1 Year', '2 Years'];
  statusOptions = ['Active', 'Inactive'];

  async ngOnInit(): Promise<void> {
    await this.loadProducts();
  }

  async loadProducts(): Promise<void> {
    try {
      const data = await firstValueFrom(
        this.httpClient.get<any[]>(this.apiUrl)
      );

      this.productList = data;
      this.cdr.detectChanges();

    } catch (error) {
      console.log(error);
      this.showAlert('Failed to load products.', 'danger');
    }
  }

  async onSubmit(form: NgForm): Promise<void> {
    try {
      this.isSubmitLoading = true;

      if (this.isEditMode) {
        await firstValueFrom(
          this.httpClient.put(this.apiUrl, this.productData)
        );

        this.showAlert('Product updated successfully!', 'success');
      } else {
        await firstValueFrom(
          this.httpClient.post(this.apiUrl, this.productData)
        );

        this.showAlert('Product saved successfully!', 'success');
      }

      await this.loadProducts();

      this.resetForm();

      form.resetForm({
        productID: 0,
        productName: '',
        brand: '',
        category: '',
        modelNumber: '',
        purchasePrice: 0,
        sellingPrice: 0,
        quantity: 0,
        ram: '',
        storage: '',
        color: '',
        warranty: '',
        description: '',
        status: 'Active'
      });

      this.cdr.detectChanges();

    } catch (error) {
      console.log(error);
      this.showAlert('Something went wrong. Please try again.', 'danger');
    } finally {
      this.isSubmitLoading = false;
    }
  }

  editProduct(item: any): void {
    this.isEditMode = true;

    this.productData = {
      productID: item.productID,
      productName: item.productName,
      brand: item.brand,
      category: item.category,
      modelNumber: item.modelNumber,
      purchasePrice: item.purchasePrice,
      sellingPrice: item.sellingPrice,
      quantity: item.quantity,
      ram: item.ram,
      storage: item.storage,
      color: item.color,
      warranty: item.warranty,
      description: item.description,
      status: item.status
    };

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async deleteProduct(productID: number): Promise<void> {
    const confirmDelete = confirm('Are you sure you want to delete this product?');

    if (!confirmDelete) {
      return;
    }

    try {
      this.deletingProductID = productID;

      await firstValueFrom(
        this.httpClient.delete(`${this.apiUrl}/${productID}`)
      );

      await this.loadProducts();

      this.showAlert('Product deleted successfully!', 'success');

    } catch (error) {
      console.log(error);
      this.showAlert('Delete failed. Please try again.', 'danger');
    } finally {
      this.deletingProductID = null;
    }
  }

  resetForm(): void {
    this.productData = {
      productID: 0,
      productName: '',
      brand: '',
      category: '',
      modelNumber: '',
      purchasePrice: 0,
      sellingPrice: 0,
      quantity: 0,
      ram: '',
      storage: '',
      color: '',
      warranty: '',
      description: '',
      status: 'Active'
    };

    this.isEditMode = false;
  }

  cancelEdit(form: NgForm): void {
    this.resetForm();

    form.resetForm({
      productID: 0,
      productName: '',
      brand: '',
      category: '',
      modelNumber: '',
      purchasePrice: 0,
      sellingPrice: 0,
      quantity: 0,
      ram: '',
      storage: '',
      color: '',
      warranty: '',
      description: '',
      status: 'Active'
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

  get filteredProducts(): any[] {
    return this.productList.filter(item => {
      const search = this.searchText.toLowerCase();

      const matchesSearch =
        item.productName?.toLowerCase().includes(search) ||
        item.brand?.toLowerCase().includes(search) ||
        item.category?.toLowerCase().includes(search) ||
        item.modelNumber?.toLowerCase().includes(search);

      const matchesBrand =
        this.selectedBrand === '' || item.brand === this.selectedBrand;

      const matchesCategory =
        this.selectedCategory === '' || item.category === this.selectedCategory;

      return matchesSearch && matchesBrand && matchesCategory;
    });
  }

  get totalProducts(): number {
    return this.productList.length;
  }

  get lowStockProducts(): number {
    return this.productList.filter(x => x.quantity > 0 && x.quantity <= 5).length;
  }

  get outOfStockProducts(): number {
    return this.productList.filter(x => x.quantity === 0).length;
  }

  get activeProducts(): number {
    return this.productList.filter(x => x.status === 'Active').length;
  }

  getStockBadge(quantity: number): string {
    if (quantity === 0) {
      return 'bg-danger';
    }

    if (quantity <= 5) {
      return 'bg-warning text-dark';
    }

    return 'bg-success';
  }

  getStockText(quantity: number): string {
    if (quantity === 0) {
      return 'Out of Stock';
    }

    if (quantity <= 5) {
      return 'Low Stock';
    }

    return 'In Stock';
  }
}