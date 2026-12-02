/**
 * @jest-environment jsdom
 */
import React from 'react';

import {act, fireEvent, render, screen} from '@testing-library/react';

import {Settings} from '../Settings';

test('Enter uses the focused tab or the most recent arrow selection', () => {
    const onPageChange = jest.fn();
    const menuItemAriaProps = {role: 'tab', tabIndex: 0};

    render(
        <Settings initialPage="/Language" onPageChange={onPageChange}>
            {['Language', 'Theme', 'Access'].map((title) => (
                <Settings.Page key={title} title={title} menuItemAriaProps={menuItemAriaProps}>
                    <Settings.Section title={title}>
                        <Settings.Item title={title}>{title}</Settings.Item>
                    </Settings.Section>
                </Settings.Page>
            ))}
        </Settings>,
    );

    const theme = screen.getByRole('tab', {name: 'Theme'});
    act(() => theme.focus());
    fireEvent.keyDown(theme, {key: 'Enter'});
    fireEvent.keyDown(theme, {key: 'ArrowDown'});
    fireEvent.keyDown(theme, {key: 'Enter'});

    const access = screen.getByRole('tab', {name: 'Access'});
    act(() => access.focus());
    fireEvent.keyDown(access, {key: 'Enter'});

    expect(onPageChange.mock.calls).toEqual([['/Theme'], ['/Language'], ['/Access']]);
});
