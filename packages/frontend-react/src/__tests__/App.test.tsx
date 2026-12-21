import { afterEach, describe, expect, it } from 'bun:test';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';

afterEach(cleanup);

describe('test App', () => {
	it('renders "loading" then a "Choose your poison" message', async () => {
		const user = userEvent.setup();
		render(<App />);

		expect(screen.getByText('loading')).toBeTruthy();
		await waitFor(() => expect(screen.getByText('Choose your poison')).toBeTruthy());

		await user.click(screen.getByText('Lorem Ipsum'));

		await waitFor(() => expect(screen.queryByText('Choose your poison')).toBeNull());

		await waitFor(() => {
			const heading = screen.getAllByRole('heading')[0];
			expect(heading?.textContent).toMatch(/lorem/i);
			expect(screen.getByText(/valítudinem, vires, vacuitatem doloris/i)).toBeTruthy();
		});
	});
});
