import React from 'react';

import {ArrowUpRightFromSquare} from '@gravity-ui/icons';
import {Flex, Icon, Link} from '@gravity-ui/uikit';

import type {SettingsMenuItem} from './collect-settings';
import type {SettingsLinkProps} from './types';

export function SettingsLink({id, title, icon, anchorRef, ...props}: SettingsLinkProps) {
    return (
        <Link {...props} ref={anchorRef} data-id={id} view="primary">
            <Flex as="span" inline alignItems="center" gap="spacing-1">
                {icon && <Icon color="misc" {...icon} />}
                <span>{title}</span>
                {props.target === '_blank' && (
                    <Icon data={ArrowUpRightFromSquare} color="secondary" />
                )}
            </Flex>
        </Link>
    );
}

export function SettingsLinks({items, mobile}: {items: SettingsMenuItem[]; mobile?: boolean}) {
    const links = items.flatMap(({id, link}) => (link ? [{...link, id}] : []));

    if (!links.length) {
        return null;
    }

    return (
        <Flex
            direction="column"
            alignItems="flex-start"
            gap="spacing-3"
            paddingInline={mobile ? 'spacing-5' : undefined}
            paddingBlock="spacing-3"
        >
            {links.map(({id, anchorRef, ...props}) => (
                <SettingsLink key={id} {...props} anchorRef={mobile ? anchorRef : undefined} />
            ))}
        </Flex>
    );
}
