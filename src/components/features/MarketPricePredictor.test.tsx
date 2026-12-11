import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { mandiPrices } from '@/data/mandiPrices';
import { MarketPricePredictor } from './MarketPricePredictor';

const wheat = mandiPrices.find((m) => m.commodity === 'Wheat')!;

describe('MarketPricePredictor', () => {
  it('shows the recorded mandi prices instead of a generated forecast', () => {
    render(<MarketPricePredictor />);

    // the markets that exist in the recorded dataset
    for (const market of wheat.marketPrices) {
      expect(screen.getAllByText(market.market).length).toBeGreaterThan(0);
    }
    expect(screen.getAllByText(/₹/).length).toBeGreaterThan(0);
    expect(screen.getByText(/does not forecast prices/i)).toBeInTheDocument();
    expect(screen.getByText(/Markets in the record/i)).toBeInTheDocument();
  });

  it('carries no invented model metrics, predictions or trade advice', () => {
    render(<MarketPricePredictor />);

    expect(screen.queryByText(/Prediction Accuracy/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/94\.2/)).not.toBeInTheDocument();
    expect(screen.queryByText(/89\.7/)).not.toBeInTheDocument();
    expect(screen.queryByText(/91\.5/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Predicted Average Price/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Optimal Selling Date/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Market Recommendation/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/^BUY$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^SELL$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/predict crop prices/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Real-time Updates/i)).not.toBeInTheDocument();
  });
});
