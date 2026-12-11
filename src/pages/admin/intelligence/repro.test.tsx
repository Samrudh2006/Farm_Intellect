import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import CommandCenter from './CommandCenter';

describe('admin intelligence center', () => {
  it('renders', () => {
    const { container } = render(<MemoryRouter><CommandCenter /></MemoryRouter>);
    expect(container.textContent && container.textContent.length).toBeGreaterThan(0);
  });
});
