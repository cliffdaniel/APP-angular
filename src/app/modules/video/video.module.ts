import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Routes } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { VideoComponent } from './video.component';

const routes: Routes = [
  { path: '', component: VideoComponent }
];

@NgModule({
  imports: [
    CommonModule,
    RouterModule.forChild(routes),
    MatIconModule,
    VideoComponent
  ]
})
export class VideoModule { }
