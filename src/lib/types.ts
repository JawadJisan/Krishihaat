export type Role = 'user' | 'operator' | 'admin';
export type CropCategory = 'Fruit' | 'Vegetable' | 'Rice & Grain' | 'Fish' | 'Honey & Dairy' | 'Spice';
export const CATEGORIES: CropCategory[] = ['Fruit', 'Vegetable', 'Rice & Grain', 'Fish', 'Honey & Dairy', 'Spice'];
export type BatchStatus = 'open' | 'dispatched' | 'delivered' | 'cancelled';
export type OrderStatus = 'pending' | 'confirmed' | 'dispatched' | 'delivered' | 'failed' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'refund_pending';
export type TxStatus = 'VALID' | 'FAILED' | 'CANCELLED';

export const DISTRICTS = ['Bagerhat', 'Bandarban', 'Barguna', 'Barishal', 'Bhola', 'Bogura', 'Brahmanbaria', 'Chandpur', 'Chapainawabganj', 'Chattogram', 'Chuadanga', "Cox's Bazar", 'Cumilla', 'Dhaka', 'Dinajpur', 'Faridpur', 'Feni', 'Gaibandha', 'Gazipur', 'Gopalganj', 'Habiganj', 'Jamalpur', 'Jashore', 'Jhalokati', 'Jhenaidah', 'Joypurhat', 'Khagrachhari', 'Khulna', 'Kishoreganj', 'Kurigram', 'Kushtia', 'Lakshmipur', 'Lalmonirhat', 'Madaripur', 'Magura', 'Manikganj', 'Meherpur', 'Moulvibazar', 'Munshiganj', 'Mymensingh', 'Naogaon', 'Narail', 'Narayanganj', 'Narsingdi', 'Natore', 'Netrokona', 'Nilphamari', 'Noakhali', 'Pabna', 'Panchagarh', 'Patuakhali', 'Pirojpur', 'Rajbari', 'Rajshahi', 'Rangamati', 'Rangpur', 'Satkhira', 'Shariatpur', 'Sherpur', 'Sirajganj', 'Sunamganj', 'Sylhet', 'Tangail', 'Thakurgaon'];

export interface User {
  _id: string; name: string; email: string; password: string; image: string; role: Role;
  phone: string; district: string; address: string; farmName: string; isVerified: boolean; createdAt: string;
}
export type PublicUser = Omit<User, 'password'>;

export interface Crop {
  _id: string; name: string; category: CropCategory; image: string; season: string; description: string; isActive: boolean; createdAt: string;
}

export interface Batch {
  _id: string; cropId: string; cropName: string; category: CropCategory; title: string; description: string; image: string;
  district: string; harvestDate: string; totalKg: number; availableKg: number; pricePerKg: number; minOrderKg: number; deliveryCharge: number;
  status: BatchStatus; operatorName: string; operatorEmail: string; farmName: string; createdAt: string;
}

export interface Order {
  _id: string; batchId: string; batchTitle: string; cropName: string; category: CropCategory; image: string; harvestDate: string;
  operatorEmail: string; farmName: string; buyerName: string; buyerEmail: string; buyerPhone: string; deliveryAddress: string; deliveryDistrict: string;
  quantityKg: number; pricePerKg: number; deliveryCharge: number; totalAmount: number; status: OrderStatus; paymentStatus: PaymentStatus;
  tranId: string; note?: string; createdAt: string;
}

export interface Payment {
  _id: string; orderId: string; batchId: string; tranId: string; valId: string; amount: number; currency: 'BDT'; status: TxStatus;
  cardType: string; buyerEmail: string; operatorEmail: string; cropName: string; category: CropCategory; createdAt: string;
}

export interface DB { users: User[]; crops: Crop[]; batches: Batch[]; orders: Order[]; payments: Payment[] }
