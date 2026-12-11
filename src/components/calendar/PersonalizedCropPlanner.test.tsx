import { render, screen } from '@testing-library/react';
import { format } from 'date-fns';
import { describe, expect, it, vi } from 'vitest';

const storedPlans = [
  {
    id: 'plan-1',
    cropId: 'wheat',
    cropName: 'Wheat',
    fieldName: 'Canal Side Plot',
    plantingDate: '2026-11-20',
    reminders: [],
  },
];

vi.mock('@/lib/phase1-storage', () => ({
  PHASE1_STORAGE_EVENT: 'phase1-storage',
  getCropPlans: () => storedPlans,
  saveCropPlans: vi.fn(),
}));

vi.mock('@/hooks/useCurrentUser', () => ({
  useCurrentUser: () => ({ user: { name: 'Test', role: 'farmer', location: 'Guntur, Andhra Pradesh' } }),
}));

vi.mock('@/hooks/use-toast', () => ({ useToast: () => ({ toast: vi.fn() }) }));

// The planner now reads its labels from the translation catalogue, so the test
// has to run with i18n initialised on the English bundle; without it t()
// returns the key itself and the labels read "cal.planner.plantingDate".
const { initI18n } = await import('@/i18n');
await initI18n();

const { PersonalizedCropPlanner } = await import('./PersonalizedCropPlanner');

describe('PersonalizedCropPlanner form', () => {
  it('starts with an empty field name instead of an invented one', () => {
    render(<PersonalizedCropPlanner />);

    const field = screen.getByLabelText(/field \/ plot/i) as HTMLInputElement;
    expect(field.value).toBe('');
    expect(screen.queryByDisplayValue('Field A')).not.toBeInTheDocument();
  });

  it('offers only field names the farmer has already saved', () => {
    const { container } = render(<PersonalizedCropPlanner />);

    const options = Array.from(container.querySelectorAll('#planner-field-options option')).map(
      (option) => option.getAttribute('value'),
    );
    expect(options).toEqual(['Canal Side Plot']);
  });

  it('defaults the planting date to today on the farmer clock, not the UTC day', () => {
    render(<PersonalizedCropPlanner />);

    const date = screen.getByLabelText(/planting date/i) as HTMLInputElement;
    expect(date.value).toBe(format(new Date(), 'yyyy-MM-dd'));
  });
});
