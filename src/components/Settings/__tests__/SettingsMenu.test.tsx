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

const pages = ['Language', 'Theme'].map((title) => (
    <Settings.Page key={title} title={title}>
        <Settings.Section title={title}>
            <Settings.Item title={title}>{title} settings</Settings.Item>
        </Settings.Section>
    </Settings.Page>
));

test('a page-only menu still falls back to the first page after clearing All results', async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();
    render(
        <ThemeProvider theme="light">
            <Settings initialPage="/Theme" onPageChange={onPageChange}>
                {pages}
            </Settings>
        </ThemeProvider>,
    );
    const search = screen.getByRole('textbox');
    await user.type(search, 'theme');
    await screen.findByRole('button', {name: 'All results'});
    await user.clear(search);
    expect(await screen.findByText('Language settings')).toBeTruthy();
    expect(onPageChange.mock.calls).toEqual([['/Language']]);
});

test('a menu link opens once from search or Tab without selecting a page', async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();
    const onClick = jest.fn((event: React.MouseEvent<HTMLAnchorElement>) => event.preventDefault());
    const anchorRef = React.createRef<HTMLAnchorElement>();

    render(
        <ThemeProvider theme="light">
            <Settings initialPage="/general/help" onPageChange={onPageChange}>
                <Settings.Group id="general" groupTitle="General">
                    <Settings.Link
                        id="help"
                        title="Help"
                        href="/docs"
                        target="_blank"
                        rel="noreferrer"
                        onClick={onClick}
                        anchorRef={anchorRef}
                    />
                    <Settings.Page title="Preferences">
                        <Settings.Section title="Language">
                            <Settings.Item title="Language">English</Settings.Item>
                        </Settings.Section>
                    </Settings.Page>
                </Settings.Group>
            </Settings>
        </ThemeProvider>,
    );

    const link = screen.getByRole('link', {name: 'Help'});
    expect(anchorRef.current).toBe(link);
    expect(link.getAttribute('href')).toBe('/docs');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel')).toBe('noreferrer');
    expect(screen.getByText('English')).toBeTruthy();
    onPageChange.mockClear();

    await user.keyboard('{ArrowDown}');
    expect(onClick).not.toHaveBeenCalled();
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('textbox').matches(':focus')).toBe(true);

    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(2);

    await user.tab();
    expect(link.matches(':focus')).toBe(true);
    await user.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(3);
    await user.click(link);
    expect(onClick).toHaveBeenCalledTimes(4);
    expect(onPageChange).not.toHaveBeenCalled();
    expect(screen.getByText('English')).toBeTruthy();
});

test('filtering by link title never visits a link and clearing restores the selected page', async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();
    const onClick = jest.fn((event: React.MouseEvent<HTMLAnchorElement>) => event.preventDefault());

    render(
        <ThemeProvider theme="light">
            <Settings initialPage="/Theme" onPageChange={onPageChange}>
                {pages}
                <Settings.Link title="Help" href="/docs" onClick={onClick} />
                <Settings.Link title="Support" href="/support" />
            </Settings>
        </ThemeProvider>,
    );

    const search = screen.getByRole('textbox');
    await user.type(search, 'hel');
    await screen.findByRole('button', {name: 'All results'});
    const links = screen.getAllByRole('link', {name: 'Help'});
    expect(links).toHaveLength(2);
    expect(screen.queryByRole('link', {name: 'Support'})).toBeNull();
    expect(onClick).not.toHaveBeenCalled();
    await user.keyboard('{ArrowUp}{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
    await user.click(links[1]);
    expect(onClick).toHaveBeenCalledTimes(2);
    await user.clear(search);
    expect(await screen.findByText('Theme settings')).toBeTruthy();
    expect(onPageChange).not.toHaveBeenCalled();
});

test('mobile links remain separate from page tabs', async () => {
    const user = userEvent.setup();
    const onPageChange = jest.fn();
    render(
        <ThemeProvider theme="light">
            <Settings view="mobile" initialPage="/General" onPageChange={onPageChange}>
                <Settings.Page title="General">
                    <Settings.Section title="Language">
                        <Settings.Item title="Language">English</Settings.Item>
                    </Settings.Section>
                </Settings.Page>
                <Settings.Link title="Help" href="#help" />
            </Settings>
        </ThemeProvider>,
    );

    expect(screen.getAllByRole('tab')).toHaveLength(1);
    await user.click(screen.getByRole('link', {name: 'Help'}));
    expect(screen.getByText('English')).toBeTruthy();
    await user.type(screen.getByRole('textbox'), 'help');
    const results = await screen.findByRole('tabpanel', {name: 'All results'});
    expect(results.contains(screen.getByRole('link', {name: 'Help'}))).toBe(true);
    expect(onPageChange).not.toHaveBeenCalled();
});

test('a menu with only links can be closed and has no empty page', async () => {
    const user = userEvent.setup();
    const onClose = jest.fn();
    const onClick = jest.fn((event: React.MouseEvent<HTMLAnchorElement>) => event.preventDefault());
    render(
        <ThemeProvider theme="light">
            <Settings onClose={onClose} emptyPlaceholder="No matches">
                <Settings.Link title="Help" href="/docs" onClick={onClick} />
            </Settings>
        </ThemeProvider>,
    );

    expect(screen.queryByText('No matches')).toBeNull();
    const close = screen.getByRole('button', {name: 'Close'});
    await user.keyboard('{ArrowDown}');
    await user.tab({shift: true});
    expect(close.matches(':focus')).toBe(true);
    await user.keyboard('{Enter}');
    expect(onClick).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(close);
    expect(onClose).toHaveBeenCalledTimes(2);
});
