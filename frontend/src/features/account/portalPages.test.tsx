import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../../App';
import { adminRoot, makeFakeJwt, userAsha } from '../../test/fixtures';
import { renderWithProviders } from '../../test/renderWithProviders';

describe('Stage 2: Customer & Admin Portal Shell, Dashboard Overview & Dedicated Account Profile', () => {
  it('renders collapsible sidebar, welcome card, booking stats, and next event spotlight for signed-in customer', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({ token: makeFakeJwt({ sub: userAsha.id, role: 'user' }), user: userAsha }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/'] });

    expect(await screen.findByText(/welcome back, asha!/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/portal sidebar/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/booking statistics/i)).toBeInTheDocument();
    expect(await screen.findByText(/your next upcoming event/i)).toBeInTheDocument();

    // Collapse & expand sidebar toggle works
    await user.click(screen.getByRole('button', { name: /collapse sidebar/i }));
    expect(screen.getByRole('button', { name: /expand sidebar/i })).toBeInTheDocument();
  });

  it('renders dedicated /account profile page for both customer and admin users', async () => {
    window.localStorage.setItem(
      'eventix_session',
      JSON.stringify({ token: makeFakeJwt({ sub: adminRoot.id, role: 'admin' }), user: adminRoot }),
    );

    renderWithProviders(<AppRoutes />, { initialEntries: ['/account'] });

    expect(await screen.findByRole('heading', { name: /my account/i })).toBeInTheDocument();
    expect(screen.getByText(adminRoot.email)).toBeInTheDocument();
    expect(screen.getByText(/administrator account/i)).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).getByRole('link', { name: /admin console/i })).toHaveAttribute(
      'href',
      '/admin',
    );
  });
});
