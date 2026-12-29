import type React from 'react';

import type {IconProps, LinkProps} from '@gravity-ui/uikit';

import type {SettingsSelection} from './Selection';
import type {SettingsMenu, SettingsPageSection} from './collect-settings';

export type SettingsMenuItemAriaProps = React.AriaAttributes &
    Pick<React.HTMLAttributes<HTMLSpanElement>, 'role'>;

export interface SettingsMenuProps {
    items: SettingsMenu;
    onChange: (id: string) => void;
    activeItemId?: string;
    focusItemId?: string;
    className?: string;
}

export type SettingsMenuMobileProps = Omit<
    SettingsMenuProps,
    'activeItemId' | 'focusItemId' | 'onChange'
> & {
    enableTabsScroll?: boolean;
};

export interface SettingsProps {
    children: React.ReactNode;
    title?: string;
    filterPlaceholder?: string;
    emptyPlaceholder?: string;
    initialPage?: string;
    initialSearch?: string;
    selection?: SettingsSelection;
    onPageChange?: (page: string | undefined) => void;
    renderNotFound?: () => React.ReactNode;
    renderLoading?: () => React.ReactNode;
    loading?: boolean;
    view?: 'normal' | 'mobile';
    onClose?: () => void;
    renderRightAdornment?: (item: SettingsItemProps) => React.ReactNode;
    renderSectionRightAdornment?: (section: SettingsPageSection) => React.ReactNode;
    showRightAdornmentOnHover?: boolean;
    enableMobileSettingsTabsScroll?: boolean;
}

export interface SettingsGroupProps {
    id?: string;
    groupTitle: string;
    children: React.ReactNode;
}

export interface SettingsLinkProps
    extends Pick<LinkProps, 'href' | 'target' | 'rel' | 'onClick' | 'aria-label' | 'className'> {
    id?: string;
    title: string;
    icon?: IconProps;
    anchorRef?: React.Ref<HTMLAnchorElement>;
}

export interface SettingsPageProps {
    id?: string;
    title?: string;
    icon?: IconProps;
    children: React.ReactNode;
    /** Merged onto the left menu row in desktop Settings (`SettingsMenu`). */
    menuItemAriaProps?: SettingsMenuItemAriaProps;
}

export interface SettingsSectionProps {
    id?: string;
    title: string;
    header?: React.ReactNode;
    children: React.ReactNode;
    withBadge?: boolean;
    hideTitle?: boolean;
}

export interface SettingsItemProps {
    id?: string;
    labelId?: string;
    title: string;
    highlightedTitle?: React.ReactNode | null;
    /**
     * Method to change rendering of title
     * When method returns null, whole label column is not rendered
     */
    renderTitleComponent?: (highlightedTitle: React.ReactNode | null) => React.ReactNode;
    align?: 'top' | 'center';
    children: React.ReactNode;
    withBadge?: boolean;
    mode?: 'row';
    description?: React.ReactNode;
}

export type SettingsContentProps = Omit<SettingsProps, 'loading' | 'renderLoading'>;
