import { CommonModule } from '@angular/common'
import { NgModule } from '@angular/core'
import { WelcomeModule } from './welcome/welcome.module';

import { PagesRoutingModule } from './pages-routing.module'
import { PagesComponent } from './pages.component'





@NgModule({
  declarations: [
    PagesComponent
  ],
  imports: [
    PagesRoutingModule,
    WelcomeModule
  ],
  exports: [
    PagesComponent]
})
export class PagesModule { }