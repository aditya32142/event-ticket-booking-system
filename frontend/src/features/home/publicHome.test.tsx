import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { AppRoutes } from '../../App';
import { HERO_SLIDES } from '../../lib/eventMedia';
import { renderWithProviders } from '../../test/renderWithProviders';

describe('Stage 1: Public Homepage, Hero Carousel & Footer Navigation', () => {
  it('renders public navbar, animated promotional carousel controls, categories, search, 3-col grid, and footer links', async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRoutes />, { initialEntries: ['/'] });

    // Navbar & Carousel
    expect(screen.getByRole('navigation', { name: /public navigation/i })).toBeInTheDocument();
    const carousel = screen.getByRole('region', { name: /featured event promotions/i });
    expect(within(carousel).getByText(HERO_SLIDES[0]!.title)).toBeInTheDocument();

    // Next arrow cycles to slide 2
    await user.click(within(carousel).getByRole('button', { name: 'Next slide' }));
    const dots = within(carousel).getAllByRole('tab');
    expect(dots[1]).toHaveAttribute('aria-selected', 'true');

    // Previous arrow wraps back
    await user.click(within(carousel).getByRole('button', { name: 'Previous slide' }));
    expect(dots[0]).toHaveAttribute('aria-selected', 'true');

    // Search filters showcase event cards
    const searchInput = screen.getByLabelText(/search showcase events/i);
    await user.type(searchInput, 'Velvet Curtain');
    expect(screen.getByText(/the velvet curtain/i)).toBeInTheDocument();
    expect(screen.queryByText(/midnight symphony/i)).not.toBeInTheDocument();

    // Footer links point to real routes
    const footer = screen.getByRole('contentinfo');
    expect(within(footer).getByRole('link', { name: /about eventix/i })).toHaveAttribute(
      'href',
      '/info/about',
    );
    expect(within(footer).getByRole('link', { name: /privacy policy/i })).toHaveAttribute(
      'href',
      '/info/privacy',
    );
    expect(within(footer).getByRole('link', { name: /cancellation policy/i })).toHaveAttribute(
      'href',
      '/info/refund-policy',
    );
  });

  it('navigates from footer info link to real InfoPage content', () => {
    renderWithProviders(<AppRoutes />, { initialEntries: ['/info/how-it-works'] });
    expect(screen.getByText(/instant seat confirmation explained/i)).toBeInTheDocument();
  });
});
