import app from 'flarum/admin/app';
import ExtensionPage, { type ExtensionPageAttrs } from 'flarum/admin/components/ExtensionPage';
import type { TabItem } from 'flarum/common/components/Tabs';
import type ItemList from 'flarum/common/utils/ItemList';
import type Mithril from 'mithril';
import PagesTab from './PagesTab';

export default class CustomProfilePageAdminPage extends ExtensionPage {
  className() {
    return super.className() + ' CustomProfilePageAdminPage';
  }

  pageTabItems(): ItemList<TabItem> {
    const items = super.pageTabItems();

    items.add(
      'pages',
      {
        id: 'pages',
        label: app.translator.trans('huseyinfiliz-custom-profile-page.admin.tabs.pages'),
        icon: 'fas fa-users',
      },
      5
    );

    return items;
  }

  pageTabContent(tab: string, vnode: Mithril.VnodeDOM<ExtensionPageAttrs, this>): Mithril.Children {
    const content = tab === 'pages' ? <PagesTab /> : super.pageTabContent(tab, vnode);

    return (
      <div className="huseyinfiliz-custom-profile-page">
        <div className="CppAdmin-card">{content}</div>
      </div>
    );
  }
}
