import React from 'react';

import {BookOpen, Gear} from '@gravity-ui/icons';
import type {Meta, StoryFn} from '@storybook/react-webpack5';

import {Settings} from '..';

import {SettingsDemo} from './SettingsDemo';
import {SettingsMobileDemo, SettingsMobileWithTabsScrollDemo} from './SettingsMobileDemo';
import {SettingsOverflowDemo} from './SettingsOverflowDemo';

export default {
    title: 'components/Settings',
    component: Settings,
    parameters: {
        a11y: {
            context: '#storybook-root',
            config: {
                rules: [
                    {
                        id: 'color-contrast',
                        enabled: false,
                    },
                    {
                        id: 'heading-order', // not relevant in stories
                        enabled: false,
                    },
                    {
                        id: 'scrollable-region-focusable', // https://github.com/gravity-ui/uikit/issues/1549
                        enabled: false,
                    },
                ],
            },
        },
    },
} as Meta;

const ShowcaseTemplate: StoryFn = () => <SettingsDemo />;
export const Showcase = ShowcaseTemplate.bind({});

const ShowcaseMobileTemplate: StoryFn = () => <SettingsMobileDemo />;
export const ViewMobile = ShowcaseMobileTemplate.bind({});

const ShowcaseMobileWithTabsScrollTemplate: StoryFn = () => <SettingsMobileWithTabsScrollDemo />;
export const ViewMobileWithTabsScroll = ShowcaseMobileWithTabsScrollTemplate.bind({});

const OverflowTemplate: StoryFn = () => <SettingsOverflowDemo />;
export const Overflow = OverflowTemplate.bind({});

export const WithLinks: StoryFn<typeof Settings> = ({view}) => (
    <Settings view={view}>
        <Settings.Group groupTitle="General">
            <Settings.Page title="Preferences" icon={{data: Gear}}>
                <Settings.Section title="Region">
                    <Settings.Item title="Language">English</Settings.Item>
                </Settings.Section>
            </Settings.Page>
            <Settings.Link
                title="Documentation"
                href="https://github.com/gravity-ui/navigation"
                icon={{data: BookOpen}}
                target="_blank"
            />
        </Settings.Group>
    </Settings>
);
