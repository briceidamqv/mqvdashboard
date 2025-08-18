import { NgModule } from '@angular/core';

import { WelcomeRoutingModule } from './welcome-routing.module';

import { WelcomeComponent } from './welcome.component';

import { FormsModule } from '@angular/forms';
import { NzCardModule } from 'ng-zorro-antd/card';
import { NzSelectModule } from 'ng-zorro-antd/select';
import { NzSwitchModule } from 'ng-zorro-antd/switch';
import { NzTableModule } from 'ng-zorro-antd/table';
import { NzProgressModule } from 'ng-zorro-antd/progress';
import { NzStatisticModule } from 'ng-zorro-antd/statistic';
import { NzGridModule } from 'ng-zorro-antd/grid';
import { NzTagModule } from 'ng-zorro-antd/tag';
import { NzIconModule, NZ_ICONS } from 'ng-zorro-antd/icon';
import { UsergroupAddOutline } from '@ant-design/icons-angular/icons';
import { CommonModule } from '@angular/common';
import { NzCheckboxModule } from 'ng-zorro-antd/checkbox';

import { NzButtonModule } from 'ng-zorro-antd/button';



@NgModule({
  imports: [
    WelcomeRoutingModule,
    FormsModule,
    NzCardModule,
    NzSelectModule,
    NzSwitchModule,
    NzTableModule,
    NzGridModule,
    NzIconModule,
    NzProgressModule,
    NzStatisticModule,
    NzCheckboxModule,
    CommonModule,
    NzButtonModule,
    NzTagModule // <-- ESTE es el que te falta
  ],
  providers: [
    { provide: NZ_ICONS, useValue: [UsergroupAddOutline] }
  ],
  declarations: [WelcomeComponent],
  exports: [WelcomeComponent],
  bootstrap: [WelcomeComponent]
})
export class WelcomeModule { }
