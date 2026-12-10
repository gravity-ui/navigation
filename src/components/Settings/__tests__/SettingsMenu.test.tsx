/**
 * @jest-environment jsdom
 */
import React from 'react';

import {ThemeProvider} from '@gravity-ui/uikit';
import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import {Settings} from '../Settings';

test('Enter opens the page reached by Tab or highlighted by arrow keys', async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();

    render(
        <ThemeProvider theme="light">
            <Settings initialPage="/Language" onPageChange={onPageChange}>
                {['Language', 'Theme', 'Access'].map((title) => (
                    <Settings.Page key={title} title={title}>
                        <Settings.Section title="General">
                            <Settings.Item title="Current page">{title} settings</Settings.Item>
                        </Settings.Section>
                    </Settings.Page>
                ))}
            </Settings>
        </ThemeProvider>,
    );

    expect(screen.getByRole('textbox').matches(':focus')).toBe(true);
    await user.tab();
    await user.tab();
    expect(screen.getByRole('button', {name: 'Theme'}).matches(':focus')).toBe(true);
    await user.keyboard('{Enter}');
    expect(screen.getByText('Theme settings')).toBeTruthy();

    await user.keyboard('{ArrowDown}{Enter}');
    expect(screen.getByText('Language settings')).toBeTruthy();

    await user.tab();
    expect(screen.getByRole('button', {name: 'Access'}).matches(':focus')).toBe(true);
    await user.keyboard('{Enter}');
    expect(screen.getByText('Access settings')).toBeTruthy();
    expect(onPageChange.mock.calls).toEqual([['/Theme'], ['/Language'], ['/Access']]);
});
