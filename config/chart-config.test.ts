import { describe, expect, test } from 'bun:test';
import { buildChartLayout, rainbowColours, rainbowText } from './chart-config';

describe('rainbowText', () => {
  test('colours each character in rainbow order, leaving spaces bare', () => {
    expect(rainbowText('PC 1')).toBe(
      `<span style="color:${rainbowColours[0]}">P</span>` +
        `<span style="color:${rainbowColours[1]}">C</span>` +
        ' ' +
        `<span style="color:${rainbowColours[3]}">1</span>`,
    );
  });
});

describe('buildChartLayout', () => {
  test('draws every axis 10x the Plotly default in its own rainbow colour', () => {
    const layout = buildChartLayout(false, 'Vibrant', { x: 'PC1', y: 'PC2', z: 'PC3' });
    const axes = [layout.xaxis, layout.yaxis, layout.scene!.zaxis];

    for (const axis of axes) {
      expect(axis.linewidth).toBe(10);
      expect(axis.tickfont.size).toBe(120);
      expect(axis.title.font.size).toBe(140);
    }
    expect(new Set(axes.map((axis) => axis.linecolor)).size).toBe(3);
  });
});
