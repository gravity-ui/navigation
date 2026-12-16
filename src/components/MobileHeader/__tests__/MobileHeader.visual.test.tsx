/* Playwright queries are page-scoped, not Testing Library render queries. */
/* eslint-disable testing-library/prefer-screen-queries */
import React from 'react';

import {test} from '~playwright/core';

import {MobileHeaderStories} from './helpersPlaywright';

test.describe('MobileHeader', () => {
    test('render story: <Showcase>', async ({mount, expectScreenshot}) => {
        await mount(<MobileHeaderStories.Showcase />, undefined, {width: 390, height: 844});

        await expectScreenshot();
    });

    test('open menu with custom icon colors', async ({page, mount, expectScreenshot}) => {
        const size = {width: 390, height: 844};

        await page.setViewportSize(size);
        await mount(
            <>
                <style>{`.g-root {
                    --gn-aside-header-item-icon-color: var(--g-color-text-info);
                    --gn-aside-header-general-item-icon-color: var(--g-color-text-danger);
                }`}</style>
                <MobileHeaderStories.Showcase />
            </>,
            undefined,
            size,
        );

        await page.getByRole('button', {name: 'Open menu'}).click();
        await page.getByRole('dialog').waitFor({state: 'visible'});
        await expectScreenshot();
    });
});
