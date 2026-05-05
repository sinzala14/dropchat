export interface UserProfile {
  uid: string;
  name: string;
  studentId: string;
  whatsappNumber: string;
  email: string;
  createdAt: number;
}

export interface Message {
  id: string;
  userId: string;
  userName: string;
  text: string;
  timestamp: any;
}

export type Category = 'Math' | 'ph' | 'cs220' | 'cs225' | 'cs235' | 'cs230' | 'cs250' | 'cs270';

export interface SharedFile {
  id: string;
  name: string;
  url: string;
  category: Category;
  uploadedBy: string;
  uploadedByUid: string;
  timestamp: any;
  size: number;
}
