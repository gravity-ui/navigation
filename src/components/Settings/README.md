<!--GITHUB_BLOCK-->

# Settings

<!--/GITHUB_BLOCK-->

The Settings component provides the layout for a settings panel with the following features.

- single-level and two-level grouping of items
- filtering of the panel's content by headers of items
- links to other destinations alongside settings pages
- displaying of loading status and content

<!--GITHUB_BLOCK-->

## Usage

One-level settings example:

```tsx
<Settings>
  <Settings.Page title="Appearance">...</Settings.Page>
  <Settings.Page title="Notifications">...</Settings.Page>
</Settings>
```

Two-level settings example:
_Note:_ `Settings` with `view=mobile` groups `Settings.Group` are ignored.

```tsx
<Settings>
  <Settings.Group groupTitle="My service">
    <Settings.Page title="Appearance">...</Settings.Page>
    <Settings.Page title="Notifications">...</Settings.Page>
  </Settings.Group>
  <Settings.Group groupTitle="General">
    <Settings.Page title="Appearance">...</Settings.Page>
    <Settings.Page title="Notifications">...</Settings.Page>
    <Settings.Link title="Documentation" href="/docs" target="_blank" />
  </Settings.Group>
</Settings>
```

Pages with sections example:

```tsx
<Settings.Page title="Features" icon={'...'}>
  <Settings.Section title="Common">
    <Settings.Item title="Default VCS">...</Settings.Item>
    <Settings.Item title="Search root">...</Settings.Item>
  </Settings.Section>
  <Settings.Section title="Beta functionality">...</Settings.Section>
</Settings.Page>
```

<!--/GITHUB_BLOCK-->

## Properties

| Name                           | Description                                                   | Type                         | Default            |
| :----------------------------- | :------------------------------------------------------------ | :--------------------------- | :----------------- |
| loading                        | Flag of loading status                                        | `boolean`                    |                    |
| renderLoading                  | content for loading status                                    | `() => React.ReactNode`      |                    |
| renderNotFound                 | Empty panel content                                           | `() => React.ReactNode`      |                    |
| initialPage                    | Inititial page in `/groupId/pageId` format                    | `string`                     |                    |
| view                           | Change view for Mobile                                        | `"normal"`, `"mobile"`       | `"normal"`         |
| onPageChange                   | Page change handler                                           | `(newPage?: string) => void` |                    |
| onClose                        | Settings close handler                                        | `() => void`                 |                    |
| title                          | Page title                                                    | `string`                     | 'Settings'         |
| filterPlaceholder              | Filter placeholder text                                       | `string`                     | 'Search settings'  |
| emptyPlaceholder               | Filter empty text                                             | `string`                     | 'No results found' |
| enableMobileSettingsTabsScroll | In mobile view tabs will overflow with scroll instead of wrap | `boolean`                    |                    |

## Settings.Group

Optional level for organizing related pages, e.g. "General" vs "Application specific".

### Properties

| Name       | Description        | Type     | Default |
| :--------- | :----------------- | :------- | :------ |
| id         | Unique id of group | `string` |         |
| groupTitle | Header of group    | `string` |         |

## Settings.Page

Collection of related settings sections, e.g. "Appearance" in General group.

### Properties

| Name  | Description                  | Type                                                                                        | Default |
| :---- | :--------------------------- | :------------------------------------------------------------------------------------------ | :------ |
| id    | Unique id of page in a group | `string`                                                                                    |         |
| title | Title of page                | `string`                                                                                    |         |
| icon  | Properties of icon of page   | [`IconProps`](https://github.com/gravity-ui/uikit/tree/main/src/components/Icon#properties) |         |

## Settings.Link

In an ungrouped menu, place `Settings.Link` alongside `Settings.Page` at the top level.
If you use `Settings.Group`, put every page and link inside a group.

`Settings.Link` renders a native anchor. Opening it leaves the current page selected and
does not call `onPageChange`. Set `target="_blank"` to show the new-tab icon.

On desktop, use Tab to focus the link or the arrow keys to highlight it from search.
Enter follows the link in both cases. Search matches links by title and includes them in
**All results**. Clearing the search restores the last selected page when the menu
contains links. On mobile, links appear below the page tabs. During a search they
appear inside the **All results** panel.

### Properties

| Name       | Description                                                                          | Type                                         | Default            |
| :--------- | :----------------------------------------------------------------------------------- | :------------------------------------------- | :----------------- |
| id         | Unique identifier within the group                                                   | `string`                                     | `title`            |
| title      | Visible and searchable link text                                                     | `string`                                     |                    |
| href       | Link destination                                                                     | `string`                                     |                    |
| icon       | Leading icon                                                                         | `IconProps`                                  |                    |
| target     | Browsing context for the destination                                                 | `string`                                     |                    |
| rel        | Relationship passed to the anchor                                                    | `string`                                     | UIKit Link default |
| onClick    | Native link click handler. Call `event.preventDefault()` to handle routing yourself. | `React.MouseEventHandler<HTMLAnchorElement>` |                    |
| anchorRef  | Ref to the menu anchor, independent of links in search results                       | `React.Ref<HTMLAnchorElement>`               |                    |
| aria-label | Accessible name for the link                                                         | `string`                                     |                    |
| className  | Additional class for the anchor                                                      | `string`                                     |                    |

## Settings.Section

Category of related settings, e.g. "Theme settings" in Appearance page.

### Properties

| Name      | Description                                                                   | Type              | Default |
| :-------- | :---------------------------------------------------------------------------- | :---------------- | :------ |
| title     | Title of section                                                              | `string`          |         |
| header    | Header of section                                                             | `React.ReactNode` |         |
| withBadge | Show badge on a section and menu                                              | `boolean`         |         |
| hideTitle | Hide section title. Prop is needed to hide title in simple settings on Mobile | `boolean`         |         |

## Settings.Item

Individual setting with a title and control component.
⚠️ In case with only one `Settings.Item` in `Settings.Section` the title is not shown.

### Properties

| Name                 | Description                                                | Type                                                      | Default    |
| :------------------- | :--------------------------------------------------------- | :-------------------------------------------------------- | :--------- |
| title                | Title of item                                              | `string`                                                  |            |
| renderTitleComponent | Cusomt header of                                           | `(highlightedTitle?: React.ReactNode) => React.ReactNode` |
| align                | Item alignment                                             | `"top"`, `"center"`                                       | `"center"` |
| mode                 | Layout for mobile. Title and control will be placed in row | `"row"`                                                   |            |
| description          | Description of item                                        | `React.ReactNode`                                         |            |
