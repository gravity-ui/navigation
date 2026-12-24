import React from 'react';

import {IconProps} from '@gravity-ui/uikit';

import {SettingsSelection} from './Selection/types';
import {SettingsLink} from './SettingsLink';
import {getSettingsDescriptionWithAllResultsPage} from './SettingsSearch/AllResultsPage';
import {escapeStringForRegExp, invariant} from './helpers';
import type {SettingsLinkProps, SettingsMenuItemAriaProps} from './types';

const MIXED_GROUPS_ERROR = 'Settings must not mix groups with pages or links at the same level';

export type SettingsMenu = (SettingsMenuGroup | SettingsMenuItem)[];

interface SettingsMenuGroup {
    groupTitle: string;
    items: SettingsMenuItem[];
}

export interface SettingsMenuItem {
    id: string;
    title: string;
    link?: SettingsLinkProps;
    icon?: IconProps;
    withBadge?: boolean;
    disabled?: boolean;
    menuItemAriaProps?: SettingsMenuItemAriaProps;
}

export interface SettingsPage {
    id: string;
    sections: SettingsPageSection[];
    hidden?: boolean;
    withBadge?: boolean;
}

export interface SettingsPageSection {
    id?: string;
    title: string;
    header?: React.ReactNode;
    items: SettingsItem[];
    hidden?: boolean;
    withBadge?: boolean;
    hideTitle?: boolean;
}

export interface SettingsItem {
    id?: string;
    title: string;
    element: React.ReactElement;
    hidden: boolean;
    titleComponent?: React.ReactNode;
    renderTitleComponent?: (highlightedTitle: React.ReactNode | null) => React.ReactNode;
}

export interface SelectedSettingsPart {
    page?: SettingsPage;
    section?: SettingsPageSection;
    setting?: SettingsItem;
}

export interface SettingsDescription {
    menu: SettingsMenu;
    pages: Record<string, SettingsPage>;
    hasLinks: boolean;
}

export function flattenMenu(menu: SettingsMenu) {
    return menu.flatMap((item) => ('items' in item ? item.items : [item]));
}

export function getSettingsFromChildren(
    children: React.ReactNode,
    searchText = '',
): SettingsDescription {
    // 'abc def fg' -> abc.*?cde.*?fg
    const preparedFilter = escapeStringForRegExp(searchText).replace(/\s+/g, '.*?');
    const filterRe = new RegExp(preparedFilter, 'i');

    const entryIds = process.env.NODE_ENV === 'development' ? new Set<string>() : undefined;
    const result = getSettingsFromChildrenRecursive(children, '', filterRe, entryIds);

    if (Boolean(preparedFilter) && result.menu.length > 0) {
        return getSettingsDescriptionWithAllResultsPage(result);
    } else {
        return result;
    }
}

function getSettingsFromChildrenRecursive(
    children: React.ReactNode,
    basepath = '',
    filterRe: RegExp,
    entryIds: Set<string> | undefined,
): SettingsDescription {
    const menu: SettingsMenu = [];
    const pages: Record<string, SettingsPage> = {};
    let hasLinks = false;
    let hasGroup = false;
    let hasItems = false;

    const collect = (element: React.ReactNode) => {
        if (!React.isValidElement(element)) {
            // Ignore non-elements.
            return;
        }
        if (element.type === React.Fragment) {
            React.Children.forEach(element.props.children, collect);
        } else if (element.props.groupTitle) {
            if (process.env.NODE_ENV === 'development') {
                invariant(!hasItems, MIXED_GROUPS_ERROR);
            }

            const pageId = `${basepath}/${element.props.id ?? element.props.groupTitle}`;
            hasGroup = true;

            const group = getSettingsFromChildrenRecursive(
                element.props.children,
                pageId,
                filterRe,
                entryIds,
            );

            if (process.env.NODE_ENV === 'development') {
                const hasInnerGroup = group.menu.some((item) => 'groupTitle' in item);
                invariant(
                    !hasInnerGroup,
                    `Group ${element.props.groupTitle} should not include groups`,
                );
            }

            if (group.menu.length > 0) {
                menu.push({
                    groupTitle: element.props.groupTitle,
                    // @ts-ignore
                    items: group.menu,
                });
            }

            Object.assign(pages, group.pages);
            hasLinks ||= group.hasLinks;
        } else {
            hasItems = true;
            const pageId = `${basepath}/${element.props.id ?? element.props.title}`;

            if (process.env.NODE_ENV === 'development') {
                invariant(Boolean(element.props.title), 'Component must include title prop');
                invariant(!hasGroup, MIXED_GROUPS_ERROR);
            }
            if (entryIds) {
                invariant(
                    !entryIds.has(pageId),
                    `Setting menu entry id must be unique (${pageId})`,
                );
                entryIds.add(pageId);
            }

            if (element.type === SettingsLink) {
                hasLinks = true;
                const link: SettingsLinkProps = element.props;
                if (filterRe.test(link.title)) {
                    menu.push({id: pageId, title: link.title, link});
                }
                return;
            }

            pages[pageId] = getSettingsPageFromChildren(element.props.children, filterRe);
            pages[pageId].id = pageId;

            if (!pages[pageId].hidden) {
                menu.push({
                    id: pageId,
                    title: element.props.title,
                    icon: element.props.icon,
                    withBadge: pages[pageId].withBadge,
                    disabled: pages[pageId].hidden,
                    menuItemAriaProps: element.props.menuItemAriaProps,
                });
            }
        }
    };

    React.Children.forEach(children, collect);
    return {menu, pages, hasLinks};
}

function getSettingsPageFromChildren(children: React.ReactNode, filterRe: RegExp): SettingsPage {
    const page: SettingsPage = {id: '', sections: [], hidden: true};
    React.Children.forEach(children, (element) => {
        if (!React.isValidElement(element)) {
            // Ignore non-elements.
            return;
        }
        if (element.type === React.Fragment) {
            // Transparently support React.Fragment and its children.
            const {sections, withBadge, hidden} = getSettingsPageFromChildren(
                element.props.children,
                filterRe,
            );
            page.sections.push(...sections);
            page.withBadge = withBadge || page.withBadge;
            page.hidden = hidden && page.hidden;
        } else {
            const {withBadge} = element.props;
            const {items, hidden} = getSettingsItemsFromChildren(element.props.children, filterRe);
            page.withBadge = withBadge || page.withBadge;
            page.hidden = hidden && page.hidden;
            page.sections.push({
                ...element.props,
                withBadge,
                items,
                hidden,
            });
        }
    });
    return page;
}

function getSettingsItemsFromChildren(children: React.ReactNode, filterRe: RegExp) {
    let hidden = true;
    const items: SettingsItem[] = [];

    React.Children.forEach(children, (element) => {
        if (!React.isValidElement(element)) {
            // Ignore non-elements.
            return;
        }
        if (element.type === React.Fragment) {
            // Transparently support React.Fragment and its children.
            const fragmentItems = getSettingsItemsFromChildren(element.props.children, filterRe);
            items.push(...fragmentItems.items);
            hidden = hidden && fragmentItems.hidden;
        } else {
            const item: SettingsItem = {
                ...element.props,
                element,
                hidden: !filterRe.test(element.props.title),
            };
            items.push(item);
            hidden = hidden && item.hidden;
        }
    });
    return {items, hidden};
}

export function getSelectedSettingsPart(
    pages: Record<string, SettingsPage>,
    selection: SettingsSelection,
): SelectedSettingsPart {
    if (!selection.settingId && !selection.section && !selection.page) {
        return {};
    }

    for (const page of Object.values(pages)) {
        if (!selection.settingId && !selection.section) {
            if (selection.page !== page.id) continue;

            return {page};
        }

        for (const section of page.sections) {
            if (selection.settingId) {
                for (const setting of section.items) {
                    if (setting.id === selection.settingId) {
                        return {page, section, setting};
                    }
                }
            } else if (
                selection.section &&
                ('id' in selection.section
                    ? selection.section.id === section.id
                    : selection.section.title === section.title)
            ) {
                return {page, section};
            }
        }
    }

    return {};
}
