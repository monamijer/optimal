import { computed, inject, Injectable, signal } from "@angular/core";
import { User } from "../models/user";

@Injectable({
    providedIn : 'root'
})
export class AuthService {
    private currentUser = signal<User | null>(this.loadFromStorage());

    isLoggedIn = computed(() => this.currentUser() != null);
    isSuperAdmin = computed(() => this.currentUser()?.role === 'SUPERADMIN');
    isProfessor= computed(() => this.currentUser()?.role === 'PROFESSOR');
    isStudent  = computed(() => this.currentUser()?.role === 'STUDENT');
    user       = computed(() => this.currentUser());

    isAuthenticated(): boolean{
      return this.isLoggedIn();
    }

    login(email: string, password: string): boolean{
      const mockUsers: User[]= [
        { id: '0', name: 'Cirh Ajuwax', email: 'cirh@opt.com', role: 'SUPERADMIN'},
        { id: '1', name: 'Monami Jerome', email: 'lerba@opt.com', role: 'PROFESSOR' },
        { id: '2', name: 'Joyce Mus Lajoie', email: 'joy@opt.com', role: 'STUDENT'},
      ];
      const found = mockUsers.find(u => u.email === email);
      if(found){
        this.currentUser.set(found);
        localStorage.setItem('user', JSON.stringify(found));
        return true;
      }
      return false;
    }
    logout(){
      this.currentUser.set(null);
      localStorage.removeItem('user');
    }
    private loadFromStorage(): User| null{
      try{
        const stored = localStorage.getItem('user');
        return stored ? JSON.parse(stored) : null;
      } catch{
        return null;
      }
    }

}
