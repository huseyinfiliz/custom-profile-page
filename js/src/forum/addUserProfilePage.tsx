import { extend } from 'flarum/common/extend';
import app from 'flarum/forum/app';
import UserPage from 'flarum/forum/components/UserPage';
import LinkButton from 'flarum/common/components/LinkButton';

export default function addUserProfilePage() {
  // Add the custom page link to the user profile navigation.
  extend(UserPage.prototype, 'navItems', function (items) {
    const user = this.user;
    if (!user) return;

    const canView = app.forum?.attribute<boolean>('canViewCustomPage');
    const canEdit = app.session.user?.id() === user.id() && app.forum?.attribute<boolean>('canEditOwnCustomPage');

    if (!canView && !canEdit && !app.forum?.attribute<boolean>('canModerateCustomPage')) {
      return;
    }

    const tabTitle = app.forum?.attribute<string>('huseyinfiliz-custom-profile-page.tab_title') || 'Custom Page';
    const tabIcon = app.forum?.attribute<string>('huseyinfiliz-custom-profile-page.tab_icon') || 'fas fa-file-alt';

    items.add(
      'customPageLink',
      LinkButton.component(
        {
          href: app.route('user.customPage', { username: user.slug() }),
          name: 'custompage',
          icon: tabIcon,
        },
        tabTitle
      ),
      85
    );
  });
}
