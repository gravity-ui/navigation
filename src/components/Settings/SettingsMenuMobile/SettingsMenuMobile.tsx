import React from 'react';

import {Tab, TabList} from '@gravity-ui/uikit';

import {createBlock} from '../../utils/cn';
import {SettingsLinks} from '../SettingsLink';
import {allSearchResultsId} from '../SettingsSearch/AllResultsPage';
import {flattenMenu} from '../collect-settings';
import {SettingsMenuMobileProps} from '../types';

import styles from './SettingsMenuMobile.module.scss';

const b = createBlock('settings-menu-mobile', styles);

export const SettingsMenuMobile = ({
    items,
    className,
    enableTabsScroll,
}: SettingsMenuMobileProps) => {
    const ref = React.useRef<HTMLDivElement>(null);

    const rows = React.useMemo(() => flattenMenu(items), [items]);
    const tabItems = rows.filter((item) => !item.link);

    const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
        e.stopPropagation();
    };

    return (
        <div ref={ref} onTouchMove={handleTouchMove}>
            {tabItems.length > 0 && (
                <TabList
                    size="l"
                    className={b(null, className)}
                    contentOverflow={enableTabsScroll ? 'scroll' : 'wrap'}
                >
                    {tabItems.map(({id, title, disabled, withBadge}) => (
                        <Tab
                            key={id}
                            value={id}
                            disabled={disabled}
                            className={b('item', {badge: withBadge})}
                        >
                            {title}
                        </Tab>
                    ))}
                </TabList>
            )}
            {!tabItems.some(({id}) => id === allSearchResultsId) && (
                <SettingsLinks items={rows} mobile />
            )}
        </div>
    );
};
