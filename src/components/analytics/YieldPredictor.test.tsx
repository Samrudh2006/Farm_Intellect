import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

// recharts needs a ResizeObserver, which jsdom does not provide
beforeAll(() => {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  (globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver = ResizeObserverStub;
});

const apiFetch = vi.fn();

vi.mock('@/lib/api', () => ({ apiFetch: (...args: unknown[]) => apiFetch(...(args as [])) }));

const { default: YieldPredictor } = await import('./YieldPredictor');

const prediction = {
  prediction: {
    yieldPerHectare: 4200,
    confidence: 78,
    riskLevel: 'low',
    comparisonToNational: '+6%',
    recommendations: ['Irrigate at crown root initiation'],
    factors: {
      weather: { score: 80 },
      soilQuality: { score: 75 },
      irrigation: { score: 70 },
      fertilizer: { score: 65 },
    },
  },
};

describe('YieldPredictor', () => {
  beforeEach(() => {
    apiFetch.mockReset();
    apiFetch.mockImplementation(async (url: string) => {
      if (url === '/api/ai/predict-yield') return prediction;
      return { forecast: { forecasts: [{ month: 'Jan', price: 2200 }] } };
    });
  });

  it('sends only the crop and area when the farmer has not chosen conditions', async () => {
    render(<YieldPredictor />);

    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    const [url, options] = apiFetch.mock.calls[0];
    expect(url).toBe('/api/ai/predict-yield');
    const body = JSON.parse(options.body);
    expect(Object.keys(body).sort()).toEqual(['cropType', 'farmSize']);
    expect(body).not.toHaveProperty('weather');
    expect(body).not.toHaveProperty('pestPressure');
    expect(body).not.toHaveProperty('soilQuality');
  });

  it('shows the model answer and none of the invented history or crops', async () => {
    render(<YieldPredictor />);

    expect(await screen.findByText('42.0 q/ha')).toBeInTheDocument();
    expect(screen.queryByText('2024')).not.toBeInTheDocument();
    expect(screen.queryByText(/5-year yield performance/i)).not.toBeInTheDocument();
    const user = userEvent.setup();
    await user.click(screen.getByRole('tab', { name: /profit analysis/i }));
    // Cotton and Mustard remain crop choices, but no profit card is drawn for them
    expect(screen.getAllByText('Net Profit:')).toHaveLength(1);
  });

  it('shows nothing rather than an invented risk level before a prediction arrives', async () => {
    apiFetch.mockImplementation(() => new Promise(() => {}));
    render(<YieldPredictor />);

    expect(screen.getAllByText('--').length).toBeGreaterThan(0);
    expect(screen.queryByText(/^medium$/i)).not.toBeInTheDocument();
  });
});
