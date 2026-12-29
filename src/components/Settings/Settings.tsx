import React, {PropsWithChildren} from 'react';

import {Flex, Loader, TabPanel, TabProvider} from '@gravity-ui/uikit';
import identity from 'lodash/identity';

import {Title} from '../Title';

import {
    SettingsSelectionContextProvider,
    SettingsSelectionProviderContextValue,
    useSettingsSelectionContext,
    useSettingsSelectionProviderValue,
} from './Selection/context';
import {SettingsContext} from './SettingsContext/SettingsContext';
import {useSettingsContext} from './SettingsContext/useSettingsContext';
import {SettingsLink} from './SettingsLink';
import {SettingsMenu, SettingsMenuInstance} from './SettingsMenu/SettingsMenu';
import {SettingsMenuMobile} from './SettingsMenuMobile/SettingsMenuMobile';
import {SettingsPageComponent} from './SettingsPage/SettingsPageComponent';
import {allSearchResultsId} from './SettingsSearch/AllResultsPage';
import {SettingsSearch} from './SettingsSearch/SettingsSearch';
import {b} from './b';
import {SettingsMenu as SettingsMenuType, getSettingsFromChildren} from './collect-settings';
import i18n from './i18n';
import type {
    SettingsContentProps,
    SettingsGroupProps,
    SettingsItemProps,
    SettingsPageProps,
    SettingsProps,
    SettingsSectionProps,
} from './types';

export function Settings({
    loading,
    renderLoading,
    children,
    view = 'normal',
    renderRightAdornment,
    renderSectionRightAdornment,
    showRightAdornmentOnHover = true,
    ...props
}: SettingsProps) {
    if (loading) {
        return (
            <div className={b({loading: true, view})}>
                {typeof renderLoading === 'function' ? (
                    renderLoading()
                ) : (
                    <Loader className={b('loader')} size="m" />
                )}
            </div>
        );
    }

    return (
        <SettingsContext.Provider
            value={{renderRightAdornment, renderSectionRightAdornment, showRightAdornmentOnHover}}
        >
            <SettingsContent view={view} {...props}>
                {children}
            </SettingsContent>
        </SettingsContext.Provider>
    );
}

interface SettingsContentInnerProps
    extends PropsWithChildren,
        Pick<SettingsContentProps, 'initialSearch' | 'selection' | 'title' | 'filterPlaceholder'> {
    initialSearch?: string;
    selected: SettingsSelectionProviderContextValue;
    activePage?: string;
    menu: SettingsMenuType;
    search: string;
    setSearch: (newValue: string) => void;
    onPageChange: (newPage: string | undefined) => void;
}

function SettingsContentInnerMobile({
    initialSearch,
    selection,
    menu,
    activePage,
    setSearch,
    onPageChange,
    children,
    enableTabsScroll,
}: SettingsContentInnerProps & {enableTabsScroll?: boolean}) {
    const searchInputRef = React.useRef<HTMLInputElement>(null);

    return (
        <TabProvider value={activePage} onUpdate={onPageChange}>
            <React.Fragment>
                <SettingsSearch
                    inputRef={searchInputRef}
                    className={b('search')}
                    initialValue={initialSearch}
                    selection={selection}
                    onChange={setSearch}
                    autoFocus={false}
                    inputSize={'xl'}
                />
                <SettingsMenuMobile
                    items={menu}
                    className={b('tabs')}
                    enableTabsScroll={enableTabsScroll}
                />
            </React.Fragment>
            {activePage ? <TabPanel value={activePage}>{children}</TabPanel> : children}
        </TabProvider>
    );
}

function SettingsContentInnerDesktop({
    title,
    onClose,
    selection,
    menu,
    activePage,
    filterPlaceholder,
    initialSearch,
    search,
    setSearch,
    onPageChange,
    children,
}: SettingsContentInnerProps & Pick<SettingsContentProps, 'onClose'>) {
    const menuRef = React.useRef<SettingsMenuInstance>(null);
    const searchInputRef = React.useRef<HTMLInputElement>(null);

    React.useEffect(() => {
        menuRef.current?.clearFocus();
    }, [search]);

    React.useEffect(() => {
        const handler = (event: MouseEvent) => {
            if (event.detail > 0) {
                menuRef.current?.clearFocus();
            }
        };
        window.addEventListener('click', handler);
        return () => {
            window.removeEventListener('click', handler);
        };
    }, []);

    return (
        <React.Fragment>
            <div
                className={b('menu')}
                onFocus={(event) => {
                    if (event.target !== searchInputRef.current) {
                        menuRef.current?.clearFocus();
                    }
                }}
                onClick={(event) => {
                    if (event.detail > 0) {
                        searchInputRef.current?.focus();
                    }
                }}
                onKeyDown={(event) => {
                    const isMenuItem =
                        event.target instanceof HTMLElement && event.target.hasAttribute('data-id');
                    if (
                        (event.target === searchInputRef.current || isMenuItem) &&
                        menuRef.current?.handleKeyDown(event)
                    ) {
                        event.preventDefault();
                    }
                }}
            >
                <Title onClose={onClose}>{title}</Title>
                <SettingsSearch
                    inputRef={searchInputRef}
                    className={b('search')}
                    initialValue={initialSearch}
                    selection={selection}
                    onChange={setSearch}
                    placeholder={filterPlaceholder}
                    autoFocus
                />
                <SettingsMenu
                    ref={menuRef}
                    items={menu}
                    onChange={onPageChange}
                    activeItemId={activePage}
                />
            </div>
            {children}
        </React.Fragment>
    );
}

function SettingsContent({
    initialPage,
    initialSearch,
    selection,
    children,
    renderNotFound,
    title = i18n('label_title'),
    filterPlaceholder = i18n('label_filter-placeholder'),
    emptyPlaceholder = i18n('label_empty-placeholder'),
    view,
    onPageChange,
    onClose,
    enableMobileSettingsTabsScroll,
}: SettingsContentProps) {
    const [search, setSearch] = React.useState(initialSearch ?? '');
    const {menu, pages, hasLinks} = getSettingsFromChildren(children, search);

    const selected = useSettingsSelectionProviderValue(pages, selection);

    const pageKeys = Object.keys(pages);
    const selectionInitialPage =
        selected.page && pageKeys.includes(selected.page.id) ? selected.page.id : undefined;
    const [selectedPage, setCurrentPage] = React.useState<string | undefined>(
        selectionInitialPage ||
            (initialPage && pageKeys.includes(initialPage) ? initialPage : undefined),
    );
    const isMobile = view === 'mobile';
    const [searchPage, setSearchPage] = React.useState<string>();
    const hasResults = Boolean(pages[allSearchResultsId]);
    // A link may be the only match. Keep the underlying page without changing page-only menus.
    const searchingWithLinks = hasLinks && Boolean(search);

    let activePage = searchingWithLinks ? searchPage : selectedPage;
    if (!activePage || !pages[activePage] || pages[activePage].hidden) {
        activePage = searchingWithLinks
            ? pages[allSearchResultsId]?.id
            : Object.values(pages).find(({hidden}) => !hidden)?.id;
    }

    const handlePageChange = React.useCallback(
        (newPage: string | undefined) => {
            if (searchingWithLinks) {
                setSearchPage(newPage);
                if (newPage === allSearchResultsId) return;
            }
            if (newPage !== selectedPage) {
                setCurrentPage(newPage);
                if (newPage !== allSearchResultsId) {
                    onPageChange?.(newPage);
                }
            }
        },
        [searchingWithLinks, selectedPage, onPageChange],
    );

    React.useEffect(() => {
        if (hasResults && !searchingWithLinks) {
            setCurrentPage(allSearchResultsId);
        } else {
            setSearchPage(undefined);
        }
    }, [hasResults, searchingWithLinks]);

    React.useEffect(() => {
        if (!searchingWithLinks && activePage !== selectedPage) {
            handlePageChange(activePage);
        }
    }, [searchingWithLinks, activePage, selectedPage, handlePageChange]);

    React.useEffect(() => {
        if (!selectionInitialPage) return;
        setCurrentPage(selectionInitialPage);
    }, [selectionInitialPage]);

    React.useEffect(() => {
        if (selected.selectedRef?.current) {
            selected.selectedRef.current.scrollIntoView();
        }
    }, [selected.selectedRef]);

    const tabContent = React.useMemo(
        () => (
            <div className={b('page')}>
                <SettingsPageComponent
                    menu={menu}
                    pages={pages}
                    selected={selected}
                    search={search}
                    isMobile={isMobile}
                    page={activePage}
                    emptyPlaceholder={emptyPlaceholder}
                    renderNotFound={renderNotFound}
                    onClose={onClose}
                />
            </div>
        ),
        [
            activePage,
            emptyPlaceholder,
            isMobile,
            menu,
            onClose,
            pages,
            renderNotFound,
            search,
            selected,
        ],
    );

    const contentInnerProps = React.useMemo<SettingsContentInnerProps>(
        () => ({
            menu,
            onPageChange: handlePageChange,
            selected,
            setSearch,
            activePage,
            filterPlaceholder,
            selection,
            initialSearch,
            title,
            search,
        }),
        [
            activePage,
            filterPlaceholder,
            handlePageChange,
            initialSearch,
            menu,
            search,
            selected,
            selection,
            title,
        ],
    );

    return (
        <SettingsSelectionContextProvider value={selected}>
            <div className={b({view})}>
                {isMobile ? (
                    <SettingsContentInnerMobile
                        {...contentInnerProps}
                        enableTabsScroll={enableMobileSettingsTabsScroll}
                    >
                        {tabContent}
                    </SettingsContentInnerMobile>
                ) : (
                    <SettingsContentInnerDesktop
                        {...contentInnerProps}
                        onClose={hasLinks && !activePage ? onClose : undefined}
                    >
                        {tabContent}
                    </SettingsContentInnerDesktop>
                )}
            </div>
        </SettingsSelectionContextProvider>
    );
}

Settings.Group = function SettingsGroup({children}: SettingsGroupProps) {
    return <React.Fragment>{children}</React.Fragment>;
};

Settings.Page = function SettingsPage({children}: SettingsPageProps) {
    return <React.Fragment>{children}</React.Fragment>;
};

Settings.Link = SettingsLink;

Settings.Section = function SettingsSection({children}: SettingsSectionProps) {
    return <React.Fragment>{children}</React.Fragment>;
};

Settings.Item = function SettingsItem(setting: SettingsItemProps) {
    const {
        id,
        labelId,
        highlightedTitle,
        children,
        align = 'center',
        withBadge,
        renderTitleComponent = identity,
        mode,
        description,
    } = setting;

    const selected = useSettingsSelectionContext();
    const isSettingSelected = selected.setting && selected.setting.id === id;

    const {renderRightAdornment, showRightAdornmentOnHover} = useSettingsContext();
    const titleComponent = renderTitleComponent(highlightedTitle);
    const titleNode = <span className={b('item-title', {badge: withBadge})}>{titleComponent}</span>;

    const showTitle = titleComponent !== null;

    return (
        <div
            className={b('item', {
                align,
                mode,
                selected: isSettingSelected,
                title: showTitle ? 'show' : 'hide',
            })}
            ref={isSettingSelected ? selected.selectedRef : undefined}
        >
            {showTitle ? (
                <label className={b('item-heading')} id={labelId}>
                    {renderRightAdornment ? (
                        <Flex className={b('item-title-wrapper')} gap="spacing-3">
                            {titleNode}
                            <div
                                className={b('item-right-adornment', {
                                    hidden: showRightAdornmentOnHover,
                                })}
                            >
                                {renderRightAdornment(setting)}
                            </div>
                        </Flex>
                    ) : (
                        titleNode
                    )}
                    {description ? (
                        <span className={b('item-description')}>{description}</span>
                    ) : null}
                </label>
            ) : null}
            <div className={b('item-content')}>{children}</div>
        </div>
    );
};
