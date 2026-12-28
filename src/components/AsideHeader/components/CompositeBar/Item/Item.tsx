import React from 'react';

import {ChevronDown, ChevronRight} from '@gravity-ui/icons';
import {Icon, Popup, PopupPlacement, PopupProps, setRef} from '@gravity-ui/uikit';

import {MakeItemParams} from '../../../../types';
import {createBlock} from '../../../../utils/cn';
import {useSafeAsideHeaderContext} from '../../../AsideHeaderContext';
import {getAsideHeaderDensityConfig} from '../../../density';
import i18n from '../../../i18n';
import {isQuickAccessPinEligible} from '../../../quickAccess';
import {AsideHeaderItem} from '../../../types';
import {AsideDivider} from '../../AsideDivider';
import {CURRENT_IDS_ATTRIBUTE} from '../../PageLayout/currentIndicatorDom';
import {HighlightedItem} from '../HighlightedItem/HighlightedItem';
import {COLLAPSE_ITEM_ID, COMPOSITE_BAR_ITEM_ID_ATTRIBUTE, ITEM_TYPE_REGULAR} from '../constants';
import {getItemPresentationCurrentIds} from '../presentationCurrent';

import {ItemInnerProps, ItemProps, QuickAccessToggleHandler} from './Item.types';
import {ItemPopup} from './ItemPopup';
import {ItemPopupNestContext} from './ItemPopupNestContext';
import {ItemQuickAccessPin} from './ItemQuickAccessPin';
import {renderItemTitle} from './renderItemTitle';

import styles from './Item.module.scss';

const b = createBlock('composite-bar-item', styles);

const defaultPopupPlacement: PopupPlacement = ['right-end'];
const defaultPopupOffset: NonNullable<PopupProps['offset']> = {mainAxis: 14};
const CHEVRON_SIZE = 16;

function shouldShowMenuPopup({
    type,
    popupItems,
    collapsedItem,
    inlineGroupHeader,
    groupHeaderExpanded,
}: {
    type: string;
    popupItems?: ItemInnerProps['menuPopupItems'];
    collapsedItem: boolean;
    inlineGroupHeader: boolean;
    groupHeaderExpanded?: boolean;
}) {
    return (
        type !== 'divider' &&
        Boolean(popupItems?.length) &&
        (collapsedItem || !inlineGroupHeader || !groupHeaderExpanded)
    );
}

function shouldShowLabelPopup({
    isDivider,
    compact,
    hasPopupItems,
    disabled,
}: {
    isDivider: boolean;
    compact?: boolean;
    hasPopupItems: boolean;
    disabled: boolean;
}) {
    return !isDivider && Boolean(compact) && !hasPopupItems && !disabled;
}

function shouldShowChevron({
    compact,
    inlineGroupHeader,
    hasPopupItems,
}: {
    compact?: boolean;
    inlineGroupHeader: boolean;
    hasPopupItems: boolean;
}) {
    if (inlineGroupHeader) {
        return !compact;
    }

    return !compact && hasPopupItems;
}

function hasAutomaticHeight(type: string, compact?: boolean, menuPopupRow?: boolean) {
    return type === ITEM_TYPE_REGULAR && !compact && !menuPopupRow;
}

function shouldShowQuickAccessPin({
    enabled,
    compact,
    popupItems,
    item,
    onToggle,
}: {
    enabled?: boolean;
    compact?: boolean;
    popupItems?: AsideHeaderItem[];
    item: AsideHeaderItem;
    onToggle?: QuickAccessToggleHandler;
}) {
    return (
        Boolean(enabled) &&
        !compact &&
        !popupItems?.length &&
        isQuickAccessPinEligible(item) &&
        typeof onToggle === 'function'
    );
}

function getChevronFallbackLabel(expanded: boolean | undefined): string {
    return expanded ? i18n('button_collapse') : i18n('button_expand');
}

function resolveItemAriaLabel(
    ariaProps: ItemInnerProps['menuItemAriaProps'],
    titleLabel: string | undefined,
): string | undefined {
    return ariaProps?.['aria-label'] ?? titleLabel;
}

function resolveAnchorRef(
    anchorRef: React.RefObject<HTMLElement> | undefined,
    fallback: React.RefObject<HTMLElement>,
): React.RefObject<HTMLElement> {
    return anchorRef?.current ? anchorRef : fallback;
}

export const Item: React.FC<ItemInnerProps> = (props) => {
    const {
        className,
        popupItemClassName,
        menuPopupItems,
        menuPopupTitle,
        groupHeaderExpanded,
        compact,
        onMouseLeave,
        onMouseEnter,
        enableTooltip = true,
        popupVisible = false,
        popupRef: anchoreRefProp,
        popupPlacement = defaultPopupPlacement,
        popupOffset = defaultPopupOffset,
        popupKeepMounted,
        renderPopupContent,
        onOpenChangePopup,
        onItemClick,
        onPopupItemClick,
        onPopupOpenByHover,
        onItemClickCapture,
        itemWrapper,
        bringForward,
        rightAdornment,
        title,
        href,
        qa,
        hideIcon = false,
        menuPopupHideIcon,
        menuPopupNestedHideIcon,
        stopClickPropagation = false,
        menuGroupNestedTreeConnector,
        menuGroupNested,
        menuItemAriaProps,
        menuPopupRow,
        suppressCurrentHighlight = false,
        suppressCurrentItemIds,
        enableQuickAccessPin,
        quickAccessPinItem: quickAccessPinItemProp,
        onToggleQuickAccess,
        onGroupHeaderChevronClick,
        closeMenuPopupOnItemClick = false,
    } = props;

    const [labelPopupOpen, setLabelPopupOpen] = React.useState(false);
    const [menuPopupOpen, setMenuPopupOpen] = React.useState(false);

    const ref = React.useRef<HTMLElement>(null);
    const mergedRowRef = React.useCallback(
        (element: HTMLElement | null) => {
            setRef(ref, element);
            setRef(props.rowRef, element);
        },
        [props.rowRef],
    );
    const anchorRef = resolveAnchorRef(anchoreRefProp, ref);
    const highlightedRef = React.useRef<HTMLDivElement>(null);
    const interactiveRowRef = React.useRef<HTMLDivElement>(null);

    const type = props.type || ITEM_TYPE_REGULAR;
    const icon = props.icon;
    const asideHeaderContext = useSafeAsideHeaderContext();
    const defaultIconSize = getAsideHeaderDensityConfig(asideHeaderContext?.menuDensity).iconSize;
    const iconSize = props.iconSize || defaultIconSize;
    const iconQa = props.iconQa;
    const collapsedItem = props.id === COLLAPSE_ITEM_ID;
    const inlineGroupHeader = groupHeaderExpanded !== undefined;
    const resolvedMenuPopupItems = menuPopupItems ?? props.compositeBarMenuPopupItems;
    const resolvedMenuPopupTitle = menuPopupTitle ?? props.compositeBarMenuPopupTitle;

    const currentIds = suppressCurrentHighlight
        ? []
        : getItemPresentationCurrentIds(props, {
              suppressCurrentItemIds,
              popupItems: resolvedMenuPopupItems,
          });
    const current = currentIds.length > 0;
    const currentIdsMetadata =
        !menuPopupRow && currentIds.length ? JSON.stringify(currentIds) : undefined;
    const quickAccessPinItem = quickAccessPinItemProp ?? props;
    const showQuickAccessPin = shouldShowQuickAccessPin({
        enabled: enableQuickAccessPin,
        compact,
        popupItems: resolvedMenuPopupItems,
        item: quickAccessPinItem,
        onToggle: onToggleQuickAccess,
    });
    const [quickAccessPinSuppressed, setQuickAccessPinSuppressed] = React.useState(false);

    const handleToggleQuickAccess = React.useCallback(
        (event: React.MouseEvent<HTMLButtonElement>) => {
            onToggleQuickAccess?.(quickAccessPinItem, event);

            // Pointer clicks should not leave the control under the cursor after the row moves.
            // Keep keyboard-triggered controls visible and focused.
            if (event.detail > 0) {
                setQuickAccessPinSuppressed(true);
                event.currentTarget.blur();
            }
        },
        [onToggleQuickAccess, quickAccessPinItem],
    );

    const handleOpenChangePopup = React.useCallback<NonNullable<ItemProps['onOpenChangePopup']>>(
        (newOpen, event, reason) => {
            if (
                event instanceof MouseEvent &&
                event.target &&
                ref.current?.contains(event.target as Node)
            ) {
                return;
            }

            if (newOpen) {
                setLabelPopupOpen(false);
                setMenuPopupOpen(false);
            }

            onOpenChangePopup?.(newOpen, event, reason);
        },
        [onOpenChangePopup],
    );

    const isDivider = type === 'divider';
    const showMenuPopup = shouldShowMenuPopup({
        type,
        popupItems: resolvedMenuPopupItems,
        collapsedItem,
        inlineGroupHeader,
        groupHeaderExpanded,
    });

    const compactPopoverDisabled = !enableTooltip || popupVisible || type === 'action';
    const labelPopupAvailable = shouldShowLabelPopup({
        isDivider,
        compact,
        hasPopupItems: Boolean(resolvedMenuPopupItems?.length),
        disabled: compactPopoverDisabled,
    });

    React.useEffect(() => {
        if (!showMenuPopup) setMenuPopupOpen(false);
        if (!labelPopupAvailable) setLabelPopupOpen(false);
    }, [showMenuPopup, labelPopupAvailable]);

    const submenuNest = React.useContext(ItemPopupNestContext);

    React.useEffect(() => {
        if (!submenuNest || !showMenuPopup || !menuPopupOpen) {
            return undefined;
        }

        submenuNest.registerNestedOpen(1);

        return () => {
            submenuNest.registerNestedOpen(-1);
        };
    }, [submenuNest, showMenuPopup, menuPopupOpen]);

    if (isDivider) {
        return (
            <AsideDivider
                as="div"
                className={b('menu-divider')}
                transitionId={`item/${props.id}`}
            />
        );
    }

    const makeIconNode = (iconEl: React.ReactNode): React.ReactNode => {
        if (!compact) {
            return iconEl;
        }

        return (
            <div
                onMouseEnter={() => onMouseEnter?.()}
                onMouseLeave={() => onMouseLeave?.()}
                className={b('btn-icon')}
            >
                {iconEl}
            </div>
        );
    };

    const ariaLabel = typeof title === 'string' ? title : undefined;
    const resolvedAriaLabel = resolveItemAriaLabel(menuItemAriaProps, ariaLabel);
    const showSurface = !menuPopupRow && [ITEM_TYPE_REGULAR, 'action'].includes(type);

    const autoHeight = hasAutomaticHeight(type, compact, menuPopupRow);

    const wrapWithLabelPopup = (row: React.ReactElement): React.ReactElement => {
        if (inlineGroupHeader || resolvedMenuPopupItems?.length) {
            return row;
        }

        // Popover's ARIA attributes belong on the interactive row, not its decorative icon.
        return (
            <ItemPopup
                items={[quickAccessPinItem]}
                variant="label"
                highlightCurrentItem={false}
                open={labelPopupOpen}
                onOpenChange={(nextOpen) => {
                    if (nextOpen && !labelPopupAvailable) return;
                    setLabelPopupOpen(nextOpen);
                }}
                disabled={!labelPopupAvailable}
                hideIcon
                itemClassName={popupItemClassName}
                type={type}
                collapsed={compact}
                // Preserve the row-level callback so the item's action runs only once.
                onItemClick={onItemClick}
                suppressCurrentItemIds={suppressCurrentItemIds}
            >
                {row}
            </ItemPopup>
        );
    };

    const makeNode = ({icon: iconEl, title: titleEl}: MakeItemParams) => {
        const wrappedByItemWrapper = typeof itemWrapper === 'function';
        const showChevron = shouldShowChevron({
            compact,
            inlineGroupHeader,
            hasPopupItems: Boolean(resolvedMenuPopupItems?.length),
        });
        const chevronClick =
            showChevron && inlineGroupHeader ? onGroupHeaderChevronClick : undefined;
        /* With a sibling chevron control, the wrapper becomes the outer box of the row,
           so the external className (outer layout) is applied to it instead of the row. */
        const rowClassName = b(
            {
                type,
                current,
                compact,
                'hide-icon': hideIcon,
                'menu-group-nested': menuGroupNested,
                'menu-popup-row': menuPopupRow,
                'with-quick-access-pin': showQuickAccessPin,
                'auto-height': autoHeight,
                'with-chevron-control': Boolean(chevronClick),
            },
            chevronClick ? undefined : className,
        );

        const handleRowClick = (event: React.MouseEvent<HTMLElement, MouseEvent>) => {
            if (closeMenuPopupOnItemClick) {
                setMenuPopupOpen(false);
            } else if (showMenuPopup && !menuPopupOpen) {
                setMenuPopupOpen(true);
            }
            if (compact && !collapsedItem && !showMenuPopup) {
                setLabelPopupOpen(false);
            }

            if (event.detail > 0) {
                const activeElement = event.currentTarget.ownerDocument.activeElement;

                if (
                    activeElement instanceof HTMLElement &&
                    interactiveRowRef.current?.contains(activeElement)
                ) {
                    activeElement.blur();
                }
            }

            onItemClick?.(props, collapsedItem, event);

            if (stopClickPropagation) {
                event.stopPropagation();
            }
        };

        let chevronNode: React.ReactNode = null;
        let chevronControl: React.ReactNode = null;

        if (chevronClick) {
            chevronControl = (
                <button
                    type="button"
                    className={b('chevron', {interactive: true})}
                    aria-label={[getChevronFallbackLabel(groupHeaderExpanded), resolvedAriaLabel]
                        .filter(Boolean)
                        .join(' ')}
                    aria-expanded={groupHeaderExpanded}
                    onClick={(event) => {
                        event.stopPropagation();
                        chevronClick(event);
                    }}
                >
                    <Icon
                        data={groupHeaderExpanded ? ChevronDown : ChevronRight}
                        size={CHEVRON_SIZE}
                    />
                </button>
            );
        } else if (showChevron) {
            chevronNode = (
                <div className={b('chevron')}>
                    <Icon
                        data={groupHeaderExpanded ? ChevronDown : ChevronRight}
                        size={CHEVRON_SIZE}
                    />
                </div>
            );
        }

        const rowChildren = (
            <>
                {showSurface && (
                    <span className={b('surface')} data-gn-aside-part="surface" aria-hidden />
                )}
                {menuGroupNestedTreeConnector}
                <div className={b('icon-place')} ref={highlightedRef} data-gn-aside-part="icon">
                    {makeIconNode(iconEl)}
                </div>

                <div className={b('title')} data-gn-aside-part="title" title={ariaLabel}>
                    {titleEl}
                </div>

                {chevronNode}
            </>
        );

        const rowEventProps = {
            ...(menuItemAriaProps ?? {}),
            className: rowClassName,
            'data-type': type,
            'data-qa': qa,
            [COMPOSITE_BAR_ITEM_ID_ATTRIBUTE]: props.id,
            [CURRENT_IDS_ATTRIBUTE]: currentIdsMetadata,
            'data-gn-aside-nested': menuGroupNested ? '' : undefined,
            'aria-label': resolvedAriaLabel,
            onClick: handleRowClick,
            onClickCapture: onItemClickCapture,
            onMouseEnter: () => {
                if (!compact) {
                    onMouseEnter?.();
                }
            },
            onMouseLeave: () => {
                if (!compact) {
                    onMouseLeave?.();
                }
            },
        };

        let tagNode: React.ReactElement;

        if (href) {
            tagNode = (
                <a {...rowEventProps} href={href} ref={mergedRowRef}>
                    {rowChildren}
                </a>
            );
        } else if (wrappedByItemWrapper) {
            tagNode = (
                <div
                    {...rowEventProps}
                    role={menuItemAriaProps?.role ?? 'button'}
                    onKeyDown={(event) => {
                        if (event.target !== event.currentTarget) {
                            return;
                        }

                        if (event.key === 'Enter') {
                            event.preventDefault();
                            event.currentTarget.click();
                        } else if (event.key === ' ') {
                            event.preventDefault();
                        }
                    }}
                    onKeyUp={(event) => {
                        if (event.target !== event.currentTarget || event.key !== ' ') {
                            return;
                        }

                        event.preventDefault();
                        event.currentTarget.click();
                    }}
                    ref={mergedRowRef}
                >
                    {rowChildren}
                </div>
            );
        } else {
            tagNode = (
                <button {...rowEventProps} ref={mergedRowRef}>
                    {rowChildren}
                </button>
            );
        }

        tagNode = wrapWithLabelPopup(tagNode);

        if (chevronControl) {
            tagNode = (
                <div className={b('group-header-row', {current}, className)}>
                    {tagNode}
                    {chevronControl}
                </div>
            );
        }

        const expandedMenuRows = resolvedMenuPopupItems;

        const wrappedTagNode =
            showMenuPopup && expandedMenuRows ? (
                <ItemPopup
                    items={expandedMenuRows}
                    title={resolvedMenuPopupTitle}
                    open={menuPopupOpen}
                    itemClassName={popupItemClassName}
                    hideIcon={menuPopupHideIcon}
                    nestedPopupHideIcon={menuPopupNestedHideIcon}
                    onOpenChange={setMenuPopupOpen}
                    onOpenByHover={onPopupOpenByHover}
                    collapsed={collapsedItem ? true : compact}
                    onPopupItemClick={onPopupItemClick}
                    onItemClick={onItemClick}
                    enableQuickAccessPin={enableQuickAccessPin}
                    onToggleQuickAccess={onToggleQuickAccess}
                    suppressCurrentItemIds={suppressCurrentItemIds}
                >
                    {tagNode}
                </ItemPopup>
            ) : (
                tagNode
            );

        const createdNode = (
            <React.Fragment>
                {wrappedTagNode}
                {renderPopupContent && Boolean(anchorRef?.current) && (
                    <Popup
                        strategy="fixed"
                        open={popupVisible}
                        keepMounted={popupKeepMounted}
                        placement={popupPlacement}
                        offset={popupOffset}
                        anchorElement={anchorRef.current}
                        onOpenChange={handleOpenChangePopup}
                    >
                        {renderPopupContent()}
                    </Popup>
                )}
            </React.Fragment>
        );

        return createdNode;
    };

    const wrapWithQuickAccessPin = (rowNode: React.ReactNode) => {
        if (!showQuickAccessPin) {
            return rowNode;
        }

        return (
            <div
                ref={interactiveRowRef}
                className={b('interactive-row', {'menu-popup': menuPopupRow})}
                onMouseLeave={() => setQuickAccessPinSuppressed(false)}
            >
                {rowNode}
                <span
                    className={b('quick-access-pin-slot', {
                        suppressed: quickAccessPinSuppressed,
                    })}
                >
                    <ItemQuickAccessPin
                        quickAccess={quickAccessPinItem.quickAccess}
                        onToggle={handleToggleQuickAccess}
                    />
                </span>
            </div>
        );
    };

    let iconNode: React.ReactNode = null;
    if (!hideIcon) {
        if (props.iconNode === undefined) {
            iconNode = icon && (
                <Icon qa={iconQa} data={icon} size={iconSize} className={b('icon')} />
            );
        } else if (props.iconNode !== null && typeof props.iconNode !== 'boolean') {
            iconNode = (
                <span className={b('icon', {custom: true})} data-qa={iconQa}>
                    {props.iconNode}
                </span>
            );
        }
    }
    const titleNode = renderItemTitle({
        title,
        rightAdornment,
    });
    const params = {icon: iconNode, title: titleNode};
    let highlightedNode = null;
    let node;

    const opts = {compact: Boolean(compact), collapsed: false, item: props, ref};

    if (typeof itemWrapper === 'function') {
        node = wrapWithQuickAccessPin(itemWrapper(params, makeNode, opts) as React.ReactElement);
        highlightedNode =
            bringForward &&
            (itemWrapper(
                params,
                ({icon: iconEl}) => makeIconNode(iconEl),
                opts,
            ) as React.ReactElement);
    } else {
        node = wrapWithQuickAccessPin(makeNode(params));
        highlightedNode = bringForward && makeIconNode(iconNode);
    }

    return (
        <React.Fragment>
            {bringForward && (
                <HighlightedItem
                    iconNode={highlightedNode}
                    iconRef={highlightedRef}
                    onClick={(event: React.MouseEvent<HTMLElement, MouseEvent>) =>
                        onItemClick?.(props, false, event)
                    }
                    onClickCapture={onItemClickCapture}
                />
            )}
            {node}
        </React.Fragment>
    );
};

Item.displayName = 'Item';
