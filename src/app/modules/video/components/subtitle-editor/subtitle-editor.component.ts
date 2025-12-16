import { Component, OnInit, Input, Output, EventEmitter, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCardModule } from '@angular/material/card';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDividerModule } from '@angular/material/divider';
import { Subtitle } from '../../../../models/subtitle.model';
import { SubtitleService } from '../../../../services/subtitle.service';

@Component({
  selector: 'app-subtitle-editor',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatCardModule,
    MatTooltipModule,
    MatDividerModule
  ],
  templateUrl: './subtitle-editor.component.html',
  styleUrls: ['./subtitle-editor.component.scss']
})
export class SubtitleEditorComponent implements OnInit {
  @ViewChild('subtitleFileInput') subtitleFileInput!: ElementRef<HTMLInputElement>;
  
  @Input() subtitles: Subtitle[] = [];
  @Input() currentTime: number = 0;
  @Input() videoDuration: number = 0;
  
  @Output() subtitlesChange = new EventEmitter<Subtitle[]>();
  @Output() seekTo = new EventEmitter<number>();

  editingSubtitle: Subtitle | null = null;
  newSubtitle: Partial<Subtitle> = {
    startTime: 0,
    endTime: 5,
    text: ''
  };

  constructor(private subtitleService: SubtitleService) {}

  ngOnInit(): void {}

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      const reader = new FileReader();
      
      reader.onload = (e) => {
        const content = e.target?.result as string;
        let parsedSubtitles: Subtitle[] = [];
        
        if (file.name.endsWith('.srt')) {
          parsedSubtitles = this.subtitleService.parseSRT(content);
        } else if (file.name.endsWith('.vtt')) {
          parsedSubtitles = this.subtitleService.parseVTT(content);
        }
        
        this.subtitles = parsedSubtitles;
        this.subtitlesChange.emit(this.subtitles);
      };
      
      reader.readAsText(file);
    }
  }

  openFileDialog(): void {
    this.subtitleFileInput.nativeElement.click();
  }

  addSubtitle(): void {
    if (!this.newSubtitle.text?.trim()) return;

    const newId = this.subtitles.length > 0 
      ? Math.max(...this.subtitles.map(s => s.id)) + 1 
      : 1;

    const subtitle: Subtitle = {
      id: newId,
      startTime: this.newSubtitle.startTime || 0,
      endTime: this.newSubtitle.endTime || 5,
      text: this.newSubtitle.text.trim()
    };

    this.subtitles = [...this.subtitles, subtitle].sort((a, b) => a.startTime - b.startTime);
    this.subtitlesChange.emit(this.subtitles);
    
    this.newSubtitle = {
      startTime: subtitle.endTime,
      endTime: Math.min(subtitle.endTime + 5, this.videoDuration || 9999),
      text: ''
    };
  }

  setCurrentTimeAsStart(): void {
    this.newSubtitle.startTime = Math.round(this.currentTime * 100) / 100;
    if (this.newSubtitle.endTime! <= this.newSubtitle.startTime!) {
      this.newSubtitle.endTime = this.newSubtitle.startTime + 3;
    }
  }

  setCurrentTimeAsEnd(): void {
    this.newSubtitle.endTime = Math.round(this.currentTime * 100) / 100;
  }

  editSubtitle(subtitle: Subtitle): void {
    this.editingSubtitle = { ...subtitle };
  }

  saveEdit(): void {
    if (!this.editingSubtitle) return;

    this.subtitles = this.subtitles.map(s => 
      s.id === this.editingSubtitle!.id ? this.editingSubtitle! : s
    ).sort((a, b) => a.startTime - b.startTime);
    
    this.subtitlesChange.emit(this.subtitles);
    this.editingSubtitle = null;
  }

  cancelEdit(): void {
    this.editingSubtitle = null;
  }

  deleteSubtitle(id: number): void {
    this.subtitles = this.subtitles.filter(s => s.id !== id);
    this.subtitlesChange.emit(this.subtitles);
  }

  goToSubtitle(subtitle: Subtitle): void {
    this.seekTo.emit(subtitle.startTime);
  }

  formatTime(seconds: number): string {
    return this.subtitleService.formatTime(seconds);
  }

  formatTimeShort(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  downloadSRT(): void {
    const content = this.subtitleService.generateSRT(this.subtitles);
    this.downloadFile(content, 'subtitles.srt', 'text/plain');
  }

  downloadVTT(): void {
    const content = this.subtitleService.generateVTT(this.subtitles);
    this.downloadFile(content, 'subtitles.vtt', 'text/vtt');
  }

  private downloadFile(content: string, filename: string, mimeType: string): void {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  clearAllSubtitles(): void {
    this.subtitles = [];
    this.subtitlesChange.emit(this.subtitles);
  }

  isCurrentSubtitle(subtitle: Subtitle): boolean {
    return this.currentTime >= subtitle.startTime && this.currentTime <= subtitle.endTime;
  }
}
