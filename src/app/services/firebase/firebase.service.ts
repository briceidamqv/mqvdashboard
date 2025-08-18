import { Injectable } from '@angular/core';
import { AngularFirestore } from '@angular/fire/compat/firestore';
import { Observable } from 'rxjs';

export  interface Provider {
  type: string;
  name: string;
  provider: string;
}

@Injectable({
  providedIn: 'root'
})
export class FirebaseService {
  constructor(private firestore: AngularFirestore) { }

  // 👇 Método para obtener toda una colección en tiempo real
  getCollection$(collectionName: string): Observable<any[]> {
    return this.firestore.collection(collectionName).valueChanges({ idField: 'id' });
  }

  // (Opcional) método para añadir documentos
  addItem(collection: string, data: any) {
    return this.firestore.collection(collection).add(data);
  }

  getAttentions$(): Observable<any[]> {
    return this.firestore.collection('attentions').valueChanges({ idField: 'id' });
  }

  getProviders$(): Observable<any[]> {
    return this.firestore.collection('providers').valueChanges({ idField: 'id' });
  }

}
