import { NgModule } from '@angular/core'
import { RouterModule, type Routes } from '@angular/router'
import { ROUTE_WELCOME} from './constants/routes.constant'
import { PagesComponent } from './pages.component'

const routes: Routes = [
  {
    path: '',
    component: PagesComponent,
    children: [
      
      {
        path: ROUTE_WELCOME.path,
        loadChildren: async () => (await import('./welcome/welcome.module')).WelcomeModule
      },
     
      {
        path: '',
        redirectTo: 'welcome',
        pathMatch: 'full'
      },
      {
        path: '**',
        redirectTo: 'welcome',
        pathMatch: 'full'
      }
    ]
  }

]

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class PagesRoutingModule { }
