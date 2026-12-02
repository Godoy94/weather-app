import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { WeatherIcon } from './weather-icon';

describe('WeatherIcon', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WeatherIcon],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('desenha sol de dia e lua de noite', async () => {
    const day = TestBed.createComponent(WeatherIcon);
    day.componentRef.setInput('code', 0);
    day.componentRef.setInput('day', true);
    await day.whenStable();
    expect(day.nativeElement.querySelector('path[stroke]')).toBeTruthy();
    expect(day.nativeElement.querySelectorAll('path').length).toBeGreaterThan(1);

    const night = TestBed.createComponent(WeatherIcon);
    night.componentRef.setInput('code', 0);
    night.componentRef.setInput('day', false);
    await night.whenStable();
    expect(night.nativeElement.querySelector('path[stroke]')).toBeNull();
    expect(night.nativeElement.querySelectorAll('path')).toHaveLength(2);
  });

  it('desenha neblina só com traços, trovoada com raio e nuvem no código desconhecido', async () => {
    const fog = TestBed.createComponent(WeatherIcon);
    fog.componentRef.setInput('code', 45);
    await fog.whenStable();
    expect(fog.nativeElement.querySelector('path[fill="currentColor"]')).toBeNull();
    expect(fog.nativeElement.querySelector('path[stroke]')).toBeTruthy();

    const storm = TestBed.createComponent(WeatherIcon);
    storm.componentRef.setInput('code', 95);
    storm.componentRef.setInput('day', false);
    await storm.whenStable();
    const shapes = [...storm.nativeElement.querySelectorAll('path')].map((path) => path.getAttribute('d'));
    expect(shapes.some((shape) => shape?.includes('M34 38h-8'))).toBe(true);

    const unknown = TestBed.createComponent(WeatherIcon);
    unknown.componentRef.setInput('code', 100);
    await unknown.whenStable();
    expect(unknown.nativeElement.querySelectorAll('path')).toHaveLength(1);
    expect(unknown.nativeElement.querySelector('path[stroke]')).toBeNull();
  });
});
