/**
 * @jest-environment jsdom
 */
import React from 'react';

import {Gear} from '@gravity-ui/icons';
import {ThemeProvider} from '@gravity-ui/uikit';
import {act, fireEvent, render, screen, waitFor} from '@testing-library/react';

import {MenuGroup} from '../../../../types';
import {
    AsideHeaderInnerContextProvider,
    AsideHeaderInnerContextType,
} from '../../../AsideHeaderContext';
import {AsideHeaderItem, AsideHeaderMenuOverflow} from '../../../types';
import {CompositeBar} from '../CompositeBar';
import {Item} from '../Item/Item';

jest.mock('../../../i18n');

// Mock AutoSizer to render children with a fixed small height that forces items to collapse
jest.mock('react-virtualized-auto-sizer', () => ({
    __esModule: true,
    default: ({children}: {children: (size: {width: number; height: number}) => React.ReactNode}) =>
        children({width: 200, height: 80}),
}));

const contextValue: AsideHeaderInnerContextType = {
    compact: false,
    size: 200,
    menuItems: [],
    allPagesIsAvailable: false,
    quickAccessIsAvailable: false,
    onItemClick: () => {},
    onToggleQuickAccess: () => {},
};

function renderCompositeBar(props: {
    items: AsideHeaderItem[];
    onItemClick: jest.Mock;
    onMoreHover?: jest.Mock;
    compact?: boolean;
    menuOverflow?: AsideHeaderMenuOverflow;
    collapsedMenuGroupIds?: Record<string, boolean>;
    menuMoreTitle?: string;
    menuGroups?: MenuGroup[];
    suppressCurrentItemIds?: ReadonlySet<string>;
}) {
    return render(
        <ThemeProvider theme="light">
            <AsideHeaderInnerContextProvider value={contextValue}>
                <CompositeBar
                    type="menu"
                    items={props.items}
                    menuGroups={props.menuGroups}
                    compact={props.compact ?? false}
                    menuOverflow={props.menuOverflow}
                    collapsedMenuGroupIds={props.collapsedMenuGroupIds}
                    onItemClick={props.onItemClick}
                    onMoreHover={props.onMoreHover}
                    menuMoreTitle={props.menuMoreTitle ?? 'More'}
                    suppressCurrentItemIds={props.suppressCurrentItemIds}
                />
            </AsideHeaderInnerContextProvider>
        </ThemeProvider>,
    );
}

function clickWithoutHover(trigger: HTMLElement) {
    const pointerDown = Object.assign(new MouseEvent('pointerdown', {bubbles: true}), {
        pointerType: 'mouse',
    });
    fireEvent(trigger, pointerDown);
    fireEvent.click(trigger);
}

describe('CompositeBar', () => {
    it.each([
        {compact: false, enableTooltip: true},
        {compact: false, enableTooltip: false},
        {compact: true, enableTooltip: false},
    ])(
        'preserves native Space behavior without a label popup (compact=$compact, enableTooltip=$enableTooltip)',
        ({compact, enableTooltip}) => {
            renderCompositeBar({
                items: [{id: 'home', title: 'Home', icon: Gear, href: '/home', enableTooltip}],
                onItemClick: jest.fn(),
                compact,
            });

            const row = screen.getByRole('link', {name: 'Home'});
            expect(fireEvent.keyDown(row, {key: ' '})).toBe(true);
            expect(fireEvent.keyUp(row, {key: ' '})).toBe(true);
            expect(row.hasAttribute('aria-haspopup')).toBe(false);
            expect(screen.queryByRole('dialog')).toBeNull();
        },
    );

    it.each(['Enter', ' '])('closes the current compact item label on %p activation', (key) => {
        const onItemClick = jest.fn();
        renderCompositeBar({
            items: [{id: 'home', title: 'Home', icon: Gear, current: true}],
            onItemClick,
            compact: true,
        });

        const row = screen.getByRole('button', {name: 'Home'});
        row.focus();
        fireEvent.keyDown(row, {key});
        fireEvent.keyUp(row, {key});
        // jsdom does not synthesize the native button click from keyboard events.
        fireEvent.click(row, {detail: 0});

        expect(row.getAttribute('aria-expanded')).toBe('false');
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(onItemClick).toHaveBeenCalledTimes(1);
        // eslint-disable-next-line testing-library/no-node-access
        expect(document.activeElement).toBe(row);
    });

    it.each(['regular', 'action'] as const)(
        'omits popup semantics for a compact %s item without a label popup',
        (type) => {
            renderCompositeBar({
                items: [
                    {
                        id: 'home',
                        title: 'Home',
                        icon: Gear,
                        type,
                        enableTooltip: type === 'regular' ? false : undefined,
                    },
                ],
                onItemClick: jest.fn(),
                compact: true,
            });

            const row = screen.getByRole('button', {name: 'Home'});
            expect(row.hasAttribute('aria-haspopup')).toBe(false);
            expect(row.hasAttribute('aria-expanded')).toBe(false);
        },
    );

    it.each([
        {href: undefined, compact: true},
        {href: '/home', compact: true},
        {href: undefined, compact: false},
        {href: '/home', compact: false},
    ])('keeps popup semantics on the row (href=$href, compact=$compact)', ({href, compact}) => {
        const onItemClick = jest.fn();
        renderCompositeBar({
            items: [{id: 'home', title: 'Home', icon: Gear, href}],
            onItemClick,
            compact,
        });

        const row = screen.getByRole(href ? 'link' : 'button', {name: 'Home'});
        expect(row.getAttribute('aria-haspopup')).toBe(compact ? 'dialog' : null);
        expect(row.getAttribute('aria-expanded')).toBe(compact ? 'false' : null);
        // The decorative icon must not become a second popup trigger inside the row.
        // eslint-disable-next-line testing-library/no-node-access
        expect(row.querySelector('[aria-expanded], [aria-haspopup]')).toBeNull();

        fireEvent.click(row);
        expect(onItemClick).toHaveBeenCalledTimes(1);
    });

    it('preserves the row and focus when compact mode or tooltip availability changes', () => {
        const view = (compact: boolean, enableTooltip = true) => (
            <ThemeProvider>
                <Item
                    id="home"
                    title="Home"
                    icon={Gear}
                    compact={compact}
                    enableTooltip={enableTooltip}
                />
            </ThemeProvider>
        );
        const {rerender} = render(view(false));
        const row = screen.getByRole('button', {name: 'Home'});
        row.focus();

        for (const [compact, enableTooltip] of [
            [true, true],
            [true, false],
            [false, true],
            [true, true],
        ]) {
            rerender(view(compact, enableTooltip));
            expect(screen.getByRole('button', {name: 'Home'})).toBe(row);
            // eslint-disable-next-line testing-library/no-node-access
            expect(document.activeElement).toBe(row);
            expect(row.getAttribute('aria-haspopup')).toBe(
                compact && enableTooltip ? 'dialog' : null,
            );
            expect(row.getAttribute('aria-expanded')).toBe(
                compact && enableTooltip ? 'false' : null,
            );
        }
    });

    it.each([false, true])('reports only hover openings of More (compact=%s)', (compact) => {
        const onMoreHover = jest.fn();
        renderCompositeBar({
            compact,
            items: [
                {id: 'home', title: 'Home', icon: Gear},
                {id: 'reports', title: 'Reports', icon: Gear},
                {id: 'child', title: 'Child', icon: Gear, groupId: 'resources'},
            ],
            menuGroups: [{id: 'resources', title: 'Resources', icon: Gear}],
            onItemClick: jest.fn(),
            onMoreHover,
        });

        const more = screen.getByRole('button', {name: 'More'});
        fireEvent.mouseEnter(more);
        expect(more.getAttribute('aria-expanded')).toBe('true');
        expect(onMoreHover).toHaveBeenCalledTimes(1);

        const group = screen.getByRole('button', {name: 'Resources'});
        fireEvent.mouseEnter(group);
        expect(group.getAttribute('aria-expanded')).toBe('true');
        expect(onMoreHover).toHaveBeenCalledTimes(1);
    });

    it('opens More on a mouse-originated click without a preceding hover', () => {
        const onMoreHover = jest.fn();
        renderCompositeBar({
            onMoreHover,
            items: [
                {id: 'home', title: 'Home', icon: Gear},
                {id: 'reports', title: 'Reports', icon: Gear},
                {id: 'settings', title: 'Settings', icon: Gear},
            ],
            onItemClick: jest.fn(),
        });

        const more = screen.getByRole('button', {name: 'More'});
        expect(more.getAttribute('aria-expanded')).toBe('false');
        clickWithoutHover(more);

        expect(onMoreHover).not.toHaveBeenCalled();
        expect(more.getAttribute('aria-expanded')).toBe('true');
        expect(screen.getByRole('button', {name: 'Settings'})).toBeTruthy();
    });

    it('returns focus to More on Escape after a nested popup closed outside it', async () => {
        renderCompositeBar({
            items: [
                {id: 'home', title: 'Home', icon: Gear},
                {id: 'reports', title: 'Reports', icon: Gear},
                {id: 'child', title: 'Child', icon: Gear, groupId: 'resources'},
            ],
            menuGroups: [{id: 'resources', title: 'Resources', icon: Gear}],
            onItemClick: jest.fn(),
        });

        const more = screen.getByRole('button', {name: 'More'});
        clickWithoutHover(more);
        const group = screen.getByRole('button', {name: 'Resources'});
        clickWithoutHover(group);
        await screen.findByRole('button', {name: 'Child'});
        const home = screen.getByRole('button', {name: 'Home'});
        home.focus();
        clickWithoutHover(home);
        await waitFor(() => expect(more.getAttribute('aria-expanded')).toBe('false'));
        await waitFor(() => expect(screen.queryByRole('button', {name: 'Reports'})).toBeNull());
        expect(home.matches(':focus')).toBe(true);

        clickWithoutHover(more);
        const reports = screen.getByRole('button', {name: 'Reports'});
        await waitFor(() =>
            expect(screen.getByRole('dialog').getAttribute('data-floating-ui-status')).toBe('open'),
        );
        reports.focus();
        expect(reports.matches(':focus')).toBe(true);
        fireEvent.keyDown(reports, {key: 'Escape'});
        await waitFor(() => expect(more.matches(':focus')).toBe(true));
    });

    it('should preserve item.onItemClick when clicking collapsed popup items', () => {
        const onItemClick = jest.fn();
        const dashboardOnItemClick = jest.fn();

        const items: AsideHeaderItem[] = [
            {id: 'item1', title: 'Item 1', icon: Gear},
            {id: 'item2', title: 'Item 2', icon: Gear},
            {id: 'dashboard', title: 'Dashboard', icon: Gear, onItemClick: dashboardOnItemClick},
        ];

        // With height=80 and ITEM_HEIGHT=40, only item1 + collapse button fit.
        // item2 and dashboard go into the collapsed popup.
        renderCompositeBar({items, onItemClick});

        // Click the "More" button to open the collapsed popup
        const moreButton = screen.getByText('More');
        fireEvent.click(moreButton);

        // Click "Dashboard" in the collapsed popup
        const dashboardPopupItem = screen.getByText('Dashboard');
        fireEvent.click(dashboardPopupItem);

        // The onItemClick callback should receive the item with its original onItemClick preserved
        expect(onItemClick).toHaveBeenCalledWith(
            expect.objectContaining({
                id: 'dashboard',
                onItemClick: dashboardOnItemClick,
            }),
            true,
            expect.any(Object),
        );
    });

    it('renders MenuGroup.popupTitle as the heading of the group popup', () => {
        const onItemClick = jest.fn();
        const items: AsideHeaderItem[] = [
            {id: 'wb-1', title: 'Workbook 1', icon: Gear, groupId: 'resources'},
            {id: 'wb-2', title: 'Workbook 2', icon: Gear, groupId: 'resources'},
        ];
        const menuGroups: MenuGroup[] = [
            {id: 'resources', title: 'Resources Group', popupTitle: 'Ресурсы', icon: Gear},
        ];

        renderCompositeBar({items, onItemClick, menuGroups});

        const groupHeader = screen.getByText('Resources Group');
        fireEvent.click(groupHeader);

        expect(screen.getByText('Ресурсы')).toBeTruthy();
    });

    it('preserves current item data and invokes callbacks once in the compact hover popup', () => {
        jest.useFakeTimers();

        const userItemClick = jest.fn();
        // Emulates the AsideHeader handler, which invokes item.onItemClick at the end.
        // A double invocation would toggle the All pages panel back closed.
        const onItemClick = jest.fn((item, collapsed, event) => {
            item.onItemClick?.(item, collapsed, event);
        });
        const items: AsideHeaderItem[] = [
            {
                id: 'home',
                title: 'Home',
                icon: Gear,
                current: true,
                onItemClick: userItemClick,
            },
        ];

        renderCompositeBar({items, onItemClick, compact: true});

        const row = screen.getByRole('button', {name: 'Home'});
        fireEvent.mouseEnter(row);

        act(() => {
            jest.advanceTimersByTime(200);
        });

        expect(row.getAttribute('aria-expanded')).toBe('true');

        const popupItemButton = screen.getAllByRole('button', {name: 'Home'})[1];
        expect(popupItemButton).toBeTruthy();

        fireEvent.click(popupItemButton);

        expect(onItemClick).toHaveBeenCalledWith(
            expect.objectContaining({id: 'home', current: true}),
            true,
            expect.any(Object),
        );
        expect(onItemClick).toHaveBeenCalledTimes(1);
        expect(userItemClick).toHaveBeenCalledTimes(1);
        expect(screen.getAllByRole('button', {name: 'Home'})).toHaveLength(2);

        jest.useRealTimers();
    });

    it.each([
        {compact: true, menuOverflow: 'collapse'},
        {compact: false, menuOverflow: 'collapse'},
        {compact: false, menuOverflow: 'scroll'},
    ] as const)(
        'opens a group without hover and keeps it open (compact=$compact, overflow=$menuOverflow)',
        ({compact, menuOverflow}) => {
            const onItemClick = jest.fn();
            const items: AsideHeaderItem[] = [
                {id: 'wb-1', title: 'Workbook 1', icon: Gear, groupId: 'resources'},
                {id: 'wb-2', title: 'Workbook 2', icon: Gear, groupId: 'resources'},
            ];
            const menuGroups: MenuGroup[] = [
                {id: 'resources', title: 'Resources Group', popupTitle: 'Ресурсы', icon: Gear},
            ];

            renderCompositeBar({
                items,
                onItemClick,
                menuGroups,
                compact,
                menuOverflow,
                collapsedMenuGroupIds: {resources: true},
            });

            const groupHeader = screen.getByRole('button', {name: 'Resources Group'});
            clickWithoutHover(groupHeader);
            expect(groupHeader.getAttribute('aria-expanded')).toBe('true');

            clickWithoutHover(groupHeader);
            expect(groupHeader.getAttribute('aria-expanded')).toBe('true');
            expect(screen.getByRole('button', {name: 'Workbook 1'})).toBeTruthy();
        },
    );

    it('closes the compact group popup when clicking a group header with its own action', () => {
        const onItemClick = jest.fn();
        const groupClick = jest.fn();
        const items: AsideHeaderItem[] = [
            {id: 'wb-1', title: 'Workbook 1', icon: Gear, groupId: 'resources'},
        ];
        const menuGroups: MenuGroup[] = [
            {
                id: 'resources',
                title: 'Resources Group',
                popupTitle: 'Ресурсы',
                icon: Gear,
                onItemClick: groupClick,
            },
        ];

        renderCompositeBar({items, onItemClick, menuGroups, compact: true});

        const groupHeader = screen.getByRole('button', {name: 'Resources Group'});
        clickWithoutHover(groupHeader);
        expect(groupHeader.getAttribute('aria-expanded')).toBe('false');
        expect(onItemClick).toHaveBeenCalledTimes(1);
        expect(onItemClick).toHaveBeenCalledWith(
            expect.objectContaining({onItemClick: groupClick}),
            false,
            expect.any(Object),
        );
        expect(screen.queryByText('Ресурсы')).toBeNull();
    });

    it('does not render popupTitle when it is not set on the MenuGroup', () => {
        const onItemClick = jest.fn();
        const items: AsideHeaderItem[] = [
            {id: 'wb-1', title: 'Workbook 1', icon: Gear, groupId: 'resources'},
        ];
        const menuGroups: MenuGroup[] = [{id: 'resources', title: 'Resources Group', icon: Gear}];

        renderCompositeBar({items, onItemClick, menuGroups});

        const groupHeader = screen.getByText('Resources Group');
        fireEvent.click(groupHeader);

        // eslint-disable-next-line testing-library/no-node-access
        expect(document.querySelector('.gn-composite-bar-item__popup-title')).toBeNull();
    });

    it('opens the group submenu when the group header is inside the "More" popup', () => {
        const onItemClick = jest.fn();
        const items: AsideHeaderItem[] = [
            {id: 'a', title: 'A', icon: Gear},
            {id: 'b', title: 'B', icon: Gear},
            {id: 'wb-1', title: 'Workbook 1', icon: Gear, groupId: 'resources'},
            {id: 'wb-2', title: 'Workbook 2', icon: Gear, groupId: 'resources'},
        ];
        const menuGroups: MenuGroup[] = [
            {id: 'resources', title: 'Resources Group', popupTitle: 'Ресурсы', icon: Gear},
        ];

        renderCompositeBar({items, onItemClick, menuGroups});

        const more = screen.getByRole('button', {name: 'More'});
        clickWithoutHover(more);
        const group = screen.getByRole('button', {name: 'Resources Group'});
        clickWithoutHover(group);

        expect(group.getAttribute('aria-expanded')).toBe('true');
        expect(more.getAttribute('aria-expanded')).toBe('true');
        expect(screen.getByText('Ресурсы')).toBeTruthy();
        expect(screen.getByText('Workbook 1')).toBeTruthy();
        expect(screen.getByText('Workbook 2')).toBeTruthy();

        onItemClick.mockClear();
        clickWithoutHover(screen.getByRole('button', {name: 'Workbook 1'}));
        expect(onItemClick).toHaveBeenCalledTimes(1);
        expect(onItemClick).toHaveBeenCalledWith(
            expect.objectContaining({id: 'wb-1'}),
            true,
            expect.any(Object),
        );
        expect(more.getAttribute('aria-expanded')).toBe('false');
    });

    it('suppresses the aggregate current state of More and its popup item', () => {
        const onItemClick = jest.fn();
        const currentItem: AsideHeaderItem = {
            id: 'current',
            title: 'Current',
            icon: Gear,
            current: true,
            quickAccess: true,
        };

        renderCompositeBar({
            items: [
                {id: 'first', title: 'First', icon: Gear},
                currentItem,
                {id: 'last', title: 'Last', icon: Gear},
            ],
            onItemClick,
            suppressCurrentItemIds: new Set([currentItem.id]),
        });

        const moreButton = screen.getByRole('button', {name: 'More'});
        expect(moreButton.className).not.toContain('current');

        fireEvent.click(moreButton);
        expect(screen.getByRole('button', {name: 'Current'}).className).not.toContain('current');
    });
});
